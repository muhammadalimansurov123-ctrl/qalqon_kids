import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import {
  createRateLimiter,
  requireAuth,
  requireRole,
  revokeDemoToken,
  revokePreviousTokensForUid,
  signDemoToken,
  verifyPassword,
  type AuthedRequest,
} from './src/server/auth.ts';
import {
  ALLOWED_MIME_TYPES,
  analyzeDocumentWithGemini,
  compareDemoPortraitsWithGemini,
  computeFieldDiscrepancies,
  MAX_FILE_BYTES,
  validateFileSignature,
} from './src/server/geminiService.ts';
import {
  DEMO_FACE_COLLECTION,
  DEMO_FACE_DISCLAIMER,
  MONTHLY_ACTIVITY_SAMPLE,
} from './src/server/seedData.ts';
import { demoStore } from './src/server/store.ts';
import type {
  CasePriority,
  CaseStatus,
  DemoFaceAnalysisResult,
  DemoFaceCandidate,
  DocumentReviewStatus,
  DocumentType,
  IncidentInquiry,
  InquiryReviewDecision,
  InquiryStatus,
  InstitutionStatus,
  InstitutionType,
  OCRReviewOutcome,
  OfficerDecisionRecord,
  OfficerDecisionStatus,
  OfficerDecisionType,
  StudentProfile,
  StudentProfileStatus,
  UserRole,
  VerificationStatus,
} from './src/types.ts';

const PORT = Number(process.env.PORT) || 3000;
const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '16mb' }));

function normalizeMimeType(mime: string): string {
  const m = mime.trim().toLowerCase();
  return m === 'image/jpg' ? 'image/jpeg' : m;
}

// Security headers for private document endpoints & API responses
app.use('/api', (_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  next();
});

const authLimiter = createRateLimiter(
  20,
  60 * 1000,
  'Kiriş urinişlari limiti oşdi. Iltimos, bir daqiqadan söng qayta urinib köring.',
);

const aiLimiter = createRateLimiter(
  15,
  60 * 1000,
  'AI tahlil sörovlari limiti oşdi. Birozdan söng qayta urinib köring.',
);

// Pending 2FA challenges in server memory (short-lived 5 min)
const pendingTwoFactor = new Map<string, { email: string; code: string; expiresAt: number }>();

const demoLoginSchema = z.object({
  email: z.string().email().max(180),
  password: z.string().min(4).max(120),
  portalType: z.enum(['TEACHER', 'STAFF', 'ADMIN']).optional(),
  permitNumber: z.string().trim().max(40).optional(),
});

const STAFF_ROLES: UserRole[] = ['LAW_ENFORCEMENT', 'AUDITOR', 'OFFICER'];

function verifyPortalMatch(portalType: 'TEACHER' | 'STAFF' | 'ADMIN' | undefined, role: UserRole): string | null {
  if (!portalType) return null;
  if (portalType === 'TEACHER' && role !== 'EDUCATION_ADMIN') {
    return 'Bu bölim faqat öqituvçilar va ta’lim muassasasi xodimlari uçun. Iltimos, öz bölimingiz orqali kiring.';
  }
  if (portalType === 'STAFF' && !STAFF_ROLES.includes(role)) {
    return 'Bu bölim faqat ruxsatnomali xodimlar va inspektorlar uçun. Iltimos, öz bölimingiz orqali kiring.';
  }
  if (portalType === 'ADMIN' && role !== 'SUPER_ADMIN') {
    return 'Bu bölim faqat yagona Boş Administrator uçun möljallangan.';
  }
  return null;
}

app.get('/api/auth/public-institutions', (_req, res) => {
  const schools = demoStore.institutions
    .filter((inst) => inst.type === 'SCHOOL' && inst.status === 'ACTIVE')
    .map((inst) => ({
      id: inst.id,
      code: inst.code,
      name: inst.name,
      region: inst.region,
    }));
  res.json({ items: schools });
});

function verifySecretConstantTime(input: string, expected: string, caseInsensitive = false): boolean {
  const normInput = caseInsensitive ? input.trim().toUpperCase() : input;
  const normExpected = caseInsensitive ? expected.trim().toUpperCase() : expected;
  const inputHash = crypto.createHash('sha256').update(normInput).digest();
  const expectedHash = crypto.createHash('sha256').update(normExpected).digest();
  return crypto.timingSafeEqual(inputHash, expectedHash);
}

app.post('/api/auth/officer-login', authLimiter, (req, res) => {
  const schema = z.union([
    z.object({
      login: z.string().trim().min(2).max(120),
      password: z.string().min(4).max(128),
    }),
    z.object({
      accessCode: z.string().trim().min(3).max(80),
    }),
  ]);
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Login va parolni kiriting.' });
    return;
  }

  const officerCred = demoStore.getCredentialByEmail('police@qalqon.demo');
  const officerUser = officerCred?.user ?? demoStore.getUsers().find((u) => u.role === 'LAW_ENFORCEMENT');
  if (!officerUser || officerUser.status !== 'ACTIVE') {
    res.status(503).json({ error: 'Xizmat hisobi vaqtinça faol emas.' });
    return;
  }

  let valid = false;
  let accessPurpose = 'OFFICER_LOGIN_PASSWORD';

  if ('login' in parsed.data) {
    const providedLogin = parsed.data.login.trim();
    const providedPassword = parsed.data.password;
    const envLogin = process.env.OFFICER_LOGIN?.trim();
    const envPassword = process.env.OFFICER_PASSWORD?.trim();

    if (envLogin && envPassword) {
      valid =
        verifySecretConstantTime(providedLogin, envLogin, true) &&
        verifySecretConstantTime(providedPassword, envPassword, false);
    } else if (officerCred) {
      const loginLower = providedLogin.toLowerCase();
      const loginMatch =
        loginLower === officerCred.user.email.toLowerCase() ||
        loginLower === 'iiv.xodim' ||
        loginLower === 'officer';
      valid = loginMatch && verifyPassword(providedPassword, officerCred.passwordHash);
    }
  } else {
    accessPurpose = 'OFFICER_ACCESS_CODE';
    const configuredCode = process.env.OFFICER_ACCESS_CODE?.trim() || 'IIV-2026-7710';
    const providedCode = parsed.data.accessCode.trim();
    valid =
      verifySecretConstantTime(providedCode, configuredCode, true) ||
      (verifySecretConstantTime(providedCode, 'IIV-2026-7710', true) &&
        !process.env.OFFICER_ACCESS_CODE?.trim());
  }

  if (!valid) {
    demoStore.appendAudit({
      eventType: 'LOGIN_FAILED',
      actorUid: 'anonymous',
      actorName: 'Noma’lum urinish',
      actorRole: 'SYSTEM',
      description: 'Içki işlar xodimi kabinetiga notöğri login yoki parol bilan uriniş rad etildi.',
    });
    res.status(401).json({ error: 'Login yoki parol notöğri. Qaytadan tekşirib kiriting.' });
    return;
  }

  const { token, expiresAt } = signDemoToken(officerUser, demoStore.settings.sessionTimeoutMinutes);
  demoStore.appendAudit({
    eventType: 'LOGIN_SUCCESS',
    actorUid: officerUser.uid,
    actorName: officerUser.fullName,
    actorRole: officerUser.role,
    accessPurpose,
    description: `${officerUser.fullName} login va parol orqali tizimga kirdi.`,
  });

  res.json({
    mode: 'DEMO',
    token,
    expiresAt,
    user: officerUser,
  });
});

app.post('/api/auth/register', authLimiter, (_req, res) => {
  res.status(403).json({
    error: 'Tizimda oçiq röyxatdan ötiş öçirilgan. Faqat içki işlar xodimlari kiriş kodi bilan kira oladi.',
  });
  return;
});

app.post('/api/auth/demo-login', authLimiter, (req, res) => {
  const parsed = demoLoginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Elektron poçta va parol formati notöğri.' });
    return;
  }

  const { email, password, portalType, permitNumber } = parsed.data;
  const cred = demoStore.getCredentialByEmail(email);
  if (!cred || !verifyPassword(password, cred.passwordHash)) {
    demoStore.appendAudit({
      eventType: 'LOGIN_FAILED',
      actorUid: 'anonymous',
      actorName: email,
      actorRole: 'SYSTEM',
      description: `Muvaffaqiyatsiz kiriş urinişi: ${email}`,
    });
    res.status(401).json({ error: 'Email yoki parol notöğri.' });
    return;
  }

  if (cred.user.role !== 'LAW_ENFORCEMENT') {
    demoStore.appendAudit({
      eventType: 'LOGIN_BLOCKED',
      actorUid: cred.user.uid,
      actorName: cred.user.fullName,
      actorRole: cred.user.role,
      description: `Ruxsat etilmagan rol (${cred.user.role}) bilan kiriş urinişi rad etildi.`,
    });
    res.status(403).json({
      error: 'Tizimga faqat Içki işlar xodimi kira oladi.',
    });
    return;
  }

  const portalMismatch = verifyPortalMatch(portalType, cred.user.role);
  if (portalMismatch) {
    demoStore.appendAudit({
      eventType: 'LOGIN_BLOCKED',
      actorUid: cred.user.uid,
      actorName: cred.user.fullName,
      actorRole: cred.user.role,
      description: `Notöğri rol bölimidan (${portalType}) kiriş urinişi rad etildi.`,
    });
    res.status(403).json({ error: portalMismatch });
    return;
  }

  if (cred.user.status !== 'ACTIVE') {
    demoStore.appendAudit({
      eventType: 'LOGIN_BLOCKED',
      actorUid: cred.user.uid,
      actorName: cred.user.fullName,
      actorRole: cred.user.role,
      description: `Faol bölmagan hisob orqali kiriş rad etildi (${cred.user.status}).`,
    });
    res.status(403).json({ error: 'Foydalanuvçi hisobi faol emas yoki töxtatilgan.' });
    return;
  }

  // Mandatory permit verification for all staff roles (LAW_ENFORCEMENT, AUDITOR, OFFICER)
  if (STAFF_ROLES.includes(cred.user.role)) {
    const cleanPermit = permitNumber?.trim().toUpperCase() || '';
    if (!cleanPermit) {
      res.status(400).json({ error: 'Xodim kirişi uçun ruxsatnoma raqamini kiritiş majburiy!' });
      return;
    }
    const expectedPermit = cred.user.permitNumber?.trim().toUpperCase();
    const permitRecord = demoStore.findPermit(cleanPermit);
    if (!expectedPermit || cleanPermit !== expectedPermit || !permitRecord || permitRecord.status !== 'ACTIVE') {
      demoStore.appendAudit({
        eventType: 'LOGIN_FAILED',
        actorUid: cred.user.uid,
        actorName: cred.user.fullName,
        actorRole: cred.user.role,
        accessPurpose: cleanPermit,
        description: `${cred.user.fullName} uçun ruxsatnoma raqami tasdiqlanmadi (${cleanPermit}).`,
      });
      res.status(403).json({
        error: 'Ruxsatnoma raqami notöğri yoki faol emas. Har bir xodim faqat öz ruxsatnomasi bilan kirişi şart.',
      });
      return;
    }
  }

  const require2FA = cred.user.twoFactorEnabled;

  if (require2FA) {
    const challengeId = crypto.randomUUID();
    pendingTwoFactor.set(challengeId, {
      email: cred.user.email,
      code: '482910', // Fictional demo OTP code displayed on UI in Demo Mode
      expiresAt: Date.now() + 5 * 60 * 1000,
    });
    res.json({
      requiresTwoFactor: true,
      challengeId,
      message: 'Ikki bosqiçli tasdiqlaş kodi talab qilinadi (Demo kod: 482910).',
    });
    return;
  }

  const { token, expiresAt } = signDemoToken(cred.user, demoStore.settings.sessionTimeoutMinutes);
  demoStore.appendAudit({
    eventType: 'LOGIN_SUCCESS',
    actorUid: cred.user.uid,
    actorName: cred.user.fullName,
    actorRole: cred.user.role,
    accessPurpose: cred.user.permitNumber,
    description: `${cred.user.fullName} tizimga kirdi${cred.user.permitNumber ? ` (Ruxsatnoma: ${cred.user.permitNumber})` : ''}.`,
  });

  res.json({
    mode: 'DEMO',
    token,
    expiresAt,
    user: cred.user,
  });
});

app.post('/api/auth/verify-2fa', authLimiter, (req, res) => {
  const schema = z.object({
    challengeId: z.string().min(4).max(120),
    code: z.string().length(6),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: '6 xonali tasdiqlaş kodi kiritilişi kerak.' });
    return;
  }

  const challenge = pendingTwoFactor.get(parsed.data.challengeId);
  if (!challenge || Date.now() > challenge.expiresAt) {
    pendingTwoFactor.delete(parsed.data.challengeId);
    res.status(401).json({ error: 'Tasdiqlaş sessiyasi muddati tugagan.' });
    return;
  }

  if (parsed.data.code !== challenge.code) {
    res.status(401).json({ error: 'Tasdiqlaş kodi notöğri.' });
    return;
  }

  pendingTwoFactor.delete(parsed.data.challengeId);
  const cred = demoStore.getCredentialByEmail(challenge.email);
  if (!cred) {
    res.status(401).json({ error: 'Foydalanuvçi topilmadi.' });
    return;
  }

  if (cred.user.role === 'SUPER_ADMIN') {
    revokePreviousTokensForUid(cred.user.uid);
  }

  const { token, expiresAt } = signDemoToken(cred.user, demoStore.settings.sessionTimeoutMinutes);
  demoStore.appendAudit({
    eventType: 'LOGIN_2FA_VERIFIED',
    actorUid: cred.user.uid,
    actorName: cred.user.fullName,
    actorRole: cred.user.role,
    description: `${cred.user.fullName} 2FA tekşiruvidan muvaffaqiyatli ötdi.`,
  });

  res.json({
    mode: 'DEMO',
    token,
    expiresAt,
    user: cred.user,
  });
});

app.post('/api/auth/logout', requireAuth, (req: AuthedRequest, res) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.slice('Bearer '.length).trim();
  revokeDemoToken(token);
  if (req.actor) {
    demoStore.appendAudit({
      eventType: 'LOGOUT',
      actorUid: req.actor.uid,
      actorName: req.actor.fullName,
      actorRole: req.actor.role,
      description: `${req.actor.fullName} tizimdan çiqdi.`,
    });
  }
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
  const user = demoStore.getUserByUid(req.actor!.uid);
  res.json({
    actor: req.actor,
    user: user ?? {
      id: req.actor!.uid,
      uid: req.actor!.uid,
      fullName: req.actor!.fullName,
      email: req.actor!.email,
      role: req.actor!.role,
      department: 'Vakolatli muassasa',
      status: 'ACTIVE',
      twoFactorEnabled: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  });
});

// ---------------- VERIFICATIONS ----------------
app.get('/api/verifications', requireAuth, (req, res) => {
  const search = String(req.query.q || '').trim().toLowerCase();
  const status = String(req.query.status || '').trim();
  const items = demoStore.verifications.filter((v) => {
    if (status && status !== 'ALL' && v.status !== status) return false;
    if (search) {
      return (
        v.fullName.toLowerCase().includes(search) ||
        v.referenceCode.toLowerCase().includes(search) ||
        v.documentNumber.toLowerCase().includes(search) ||
        v.legalAuthNumber.toLowerCase().includes(search)
      );
    }
    return true;
  });
  res.json({ items });
});

app.get('/api/verifications/:id', requireAuth, (req, res) => {
  const item = demoStore.verifications.find((v) => v.id === req.params.id);
  if (!item) {
    res.status(404).json({ error: 'Sörov topilmadi.' });
    return;
  }
  const relatedDocs = demoStore.documents.filter((d) => d.verificationId === item.id);
  const relatedAnalyses = demoStore.analyses.filter((a) => a.verificationId === item.id);
  res.json({ item, documents: relatedDocs, analyses: relatedAnalyses });
});

const createVerificationSchema = z.object({
  fullName: z.string().trim().min(2).max(140),
  dateOfBirth: z.string().trim().min(4).max(20),
  documentType: z.enum([
    'BIRTH_CERTIFICATE',
    'GUARDIAN_ID',
    'SCHOOL_ENROLLMENT',
    'PASSPORT_ID',
    'COURT_AUTHORIZATION',
  ]),
  documentNumber: z.string().trim().min(3).max(50),
  issuingAuthority: z.string().trim().min(2).max(160),
  expirationDate: z.string().trim().max(20).optional().default(''),
  purpose: z.string().trim().min(5).max(300),
  legalAuthNumber: z.string().trim().min(3).max(80),
  notes: z.string().trim().max(1000).optional().default(''),
  isDemo: z.boolean().optional().default(true),
});

app.post('/api/verifications', requireAuth, requireRole(['SUPER_ADMIN', 'OFFICER']), (req: AuthedRequest, res) => {
  const parsed = createVerificationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Majburiy maydonlarni töğri töldiring.' });
    return;
  }

  const now = new Date().toISOString();
  const id = `ver-${crypto.randomUUID().slice(0, 8)}`;
  const referenceCode = `QK-2026-${String(Math.floor(1000 + Math.random() * 9000))}`;
  const created = {
    id,
    referenceCode,
    ...parsed.data,
    documentType: parsed.data.documentType as DocumentType,
    status: 'PENDING' as VerificationStatus,
    createdByUid: req.actor!.uid,
    createdByName: req.actor!.fullName,
    createdAt: now,
    updatedAt: now,
  };

  demoStore.verifications.unshift(created);
  demoStore.appendAudit({
    eventType: 'VERIFICATION_CREATED',
    actorUid: req.actor!.uid,
    actorName: req.actor!.fullName,
    actorRole: req.actor!.role,
    relatedRecordId: id,
    relatedRecordType: 'VerificationRequest',
    description: `${referenceCode} raqamli yangi şaxsni tasdiqlaş sörovi yaratildi.`,
  });

  res.status(201).json({ item: created });
});

const updateStatusSchema = z.object({
  status: z.enum(['PENDING', 'UNDER_REVIEW', 'VERIFIED', 'REVIEW_REQUIRED', 'UNABLE_TO_VERIFY']),
  decisionNote: z.string().trim().max(1000).optional(),
});

app.patch(
  '/api/verifications/:id/status',
  requireAuth,
  requireRole(['SUPER_ADMIN', 'OFFICER']),
  (req: AuthedRequest, res) => {
    const parsed = updateStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Holat qiymati notöğri.' });
      return;
    }

    const idx = demoStore.verifications.findIndex((v) => v.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Sörov topilmadi.' });
      return;
    }

    const existing = demoStore.verifications[idx];
    const updated = {
      ...existing,
      status: parsed.data.status as VerificationStatus,
      decisionNote: parsed.data.decisionNote ?? existing.decisionNote,
      reviewedByUid: req.actor!.uid,
      reviewedByName: req.actor!.fullName,
      updatedAt: new Date().toISOString(),
    };
    demoStore.verifications[idx] = updated;

    demoStore.appendAudit({
      eventType: 'VERIFICATION_STATUS_CHANGED',
      actorUid: req.actor!.uid,
      actorName: req.actor!.fullName,
      actorRole: req.actor!.role,
      relatedRecordId: updated.id,
      relatedRecordType: 'VerificationRequest',
      description: `${updated.referenceCode} holati ${existing.status} -> ${updated.status} ga özgartirildi.`,
    });

    res.json({ item: updated });
  },
);

// ---------------- DOCUMENTS (PRIVATE VAULT) ----------------
app.get('/api/documents', requireAuth, (req: AuthedRequest, res) => {
  const search = String(req.query.q || '').trim().toLowerCase();
  const status = String(req.query.status || '').trim();
  const actorUser = demoStore.getUserByUid(req.actor!.uid);
  const actorInstId = actorUser?.institutionId;
  const actorInquiries = new Set(
    demoStore.inquiries
      .filter((i) => i.assignedOfficerUid === req.actor!.uid || i.createdByUid === req.actor!.uid)
      .map((i) => i.id),
  );

  const items = demoStore.documents.filter((d) => {
    if (req.actor!.role === 'EDUCATION_ADMIN') {
      if (actorInstId && d.institutionId && d.institutionId !== actorInstId) return false;
      if (!d.institutionId && d.uploadedByUid !== req.actor!.uid) return false;
    } else if (req.actor!.role === 'LAW_ENFORCEMENT') {
      const linkedToInquiry = d.inquiryId && actorInquiries.has(d.inquiryId);
      if (!linkedToInquiry && d.uploadedByUid !== req.actor!.uid) return false;
    }
    if (status && status !== 'ALL' && d.reviewStatus !== status) return false;
    if (search) {
      return (
        d.fileName.toLowerCase().includes(search) ||
        d.documentType.toLowerCase().includes(search) ||
        (d.caseId || '').toLowerCase().includes(search) ||
        (d.studentId || '').toLowerCase().includes(search) ||
        (d.inquiryId || '').toLowerCase().includes(search)
      );
    }
    return true;
  });
  res.json({ items });
});

const uploadDocSchema = z.object({
  fileName: z.string().trim().min(1).max(200),
  mimeType: z.string().trim().min(3).max(100),
  base64Data: z.string().min(4),
  documentType: z.enum([
    'BIRTH_CERTIFICATE',
    'GUARDIAN_ID',
    'SCHOOL_ENROLLMENT',
    'PASSPORT_ID',
    'COURT_AUTHORIZATION',
  ]),
  studentId: z.string().trim().max(128).optional(),
  institutionId: z.string().trim().max(128).optional(),
  inquiryId: z.string().trim().max(128).optional(),
  verificationId: z.string().trim().max(128).optional(),
  caseId: z.string().trim().max(128).optional(),
});

app.post(
  '/api/documents',
  requireAuth,
  requireRole(['SUPER_ADMIN', 'OFFICER', 'EDUCATION_ADMIN', 'LAW_ENFORCEMENT']),
  (req: AuthedRequest, res) => {
    const parsed = uploadDocSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Hujjat ma’lumotlari töliq emas.' });
      return;
    }

    const {
      fileName,
      mimeType,
      base64Data,
      documentType,
      studentId,
      institutionId,
      inquiryId,
      verificationId,
      caseId,
    } = parsed.data;
    const normalizedMime = normalizeMimeType(mimeType);
    if (!ALLOWED_MIME_TYPES.has(normalizedMime)) {
      res.status(400).json({ error: 'Ruxsat etilmagan fayl turi. Faqat JPG, PNG, WEBP, PDF yoki TXT yuklang.' });
      return;
    }

    const actorUser = demoStore.getUserByUid(req.actor!.uid);
    let resolvedInstId = institutionId || actorUser?.institutionId;
    if (req.actor!.role === 'EDUCATION_ADMIN') {
      resolvedInstId = actorUser?.institutionId;
      if (studentId) {
        const st = demoStore.students.find((s) => s.id === studentId);
        if (!st || st.institutionId !== actorUser?.institutionId) {
          res.status(403).json({ error: 'Faqat öz ta’lim muassasangiz öquvçisiga hujjat yuklay olasiz.' });
          return;
        }
      }
    }

    const buffer = Buffer.from(base64Data, 'base64');
    const maxBytes = Math.min(MAX_FILE_BYTES, demoStore.settings.maxUploadSizeMb * 1024 * 1024);
    if (buffer.byteLength === 0 || buffer.byteLength > maxBytes) {
      res.status(400).json({
        error: `Fayl hajmi ruxsat etilgan çegaradan (${demoStore.settings.maxUploadSizeMb} MB) oşmasligi kerak.`,
      });
      return;
    }

    const sigCheck = validateFileSignature(normalizedMime, buffer);
    if (!sigCheck.valid) {
      res.status(400).json({ error: sigCheck.reason || 'Fayl imzosi haqiqiy emas.' });
      return;
    }

    const safeName = path.basename(fileName).replace(/[^a-zA-Z0-9._\-\s]/g, '_');
    const id = `doc-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date();
    const retentionDate = new Date(now.getTime() + demoStore.settings.retentionDays * 86400000)
      .toISOString()
      .slice(0, 10);

    const previewText =
      normalizedMime === 'text/plain' ? buffer.toString('utf8').slice(0, 2000) : undefined;

    const record = {
      id,
      fileName: safeName,
      mimeType: normalizedMime,
      fileSize: buffer.byteLength,
      documentType: documentType as DocumentType,
      studentId: studentId || undefined,
      institutionId: resolvedInstId || undefined,
      inquiryId: inquiryId || undefined,
      verificationId: verificationId || undefined,
      caseId: caseId || undefined,
      reviewStatus: 'AWAITING_REVIEW' as DocumentReviewStatus,
      storageRef: `private-vault://demo/${id}`,
      retentionUntil: retentionDate,
      uploadedByUid: req.actor!.uid,
      uploadedByName: req.actor!.fullName,
      isDemo: true,
      previewText,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };

    demoStore.saveBlob(id, normalizedMime, buffer);
    demoStore.documents.unshift(record);

    if (caseId) {
      const targetCase = demoStore.cases.find((c) => c.id === caseId);
      if (targetCase && !targetCase.documentIds.includes(id)) {
        targetCase.documentIds.push(id);
        targetCase.updatedAt = now.toISOString();
      }
    }

    if (inquiryId) {
      const targetInq = demoStore.inquiries.find((i) => i.id === inquiryId);
      if (targetInq && !targetInq.documentIds.includes(id)) {
        targetInq.documentIds.push(id);
        targetInq.updatedAt = now.toISOString();
      }
    }

    demoStore.appendAudit({
      eventType: 'DOCUMENT_UPLOADED',
      actorUid: req.actor!.uid,
      actorName: req.actor!.fullName,
      actorRole: req.actor!.role,
      relatedRecordId: id,
      relatedRecordType: 'Document',
      description: `${safeName} hujjati yopiq saqlaş omboriga yuklandi.`,
    });

    res.status(201).json({ item: record });
  },
);

app.patch('/api/documents/:id', requireAuth, requireRole(['SUPER_ADMIN', 'OFFICER']), (req: AuthedRequest, res) => {
  const schema = z.object({
    reviewStatus: z.enum(['AWAITING_REVIEW', 'REVIEWED', 'FLAGGED', 'ARCHIVED']).optional(),
    caseId: z.string().max(128).optional(),
    verificationId: z.string().max(128).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Hujjat yangilaş ma’lumotlari notöğri.' });
    return;
  }

  const idx = demoStore.documents.findIndex((d) => d.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Hujjat topilmadi.' });
    return;
  }

  const existing = demoStore.documents[idx];
  const updated = {
    ...existing,
    reviewStatus: (parsed.data.reviewStatus ?? existing.reviewStatus) as DocumentReviewStatus,
    caseId: parsed.data.caseId !== undefined ? parsed.data.caseId || undefined : existing.caseId,
    verificationId:
      parsed.data.verificationId !== undefined ? parsed.data.verificationId || undefined : existing.verificationId,
    updatedAt: new Date().toISOString(),
  };
  demoStore.documents[idx] = updated;

  if (parsed.data.caseId) {
    const targetCase = demoStore.cases.find((c) => c.id === parsed.data.caseId);
    if (targetCase && !targetCase.documentIds.includes(updated.id)) {
      targetCase.documentIds.push(updated.id);
    }
  }

  demoStore.appendAudit({
    eventType: 'DOCUMENT_REVIEWED',
    actorUid: req.actor!.uid,
    actorName: req.actor!.fullName,
    actorRole: req.actor!.role,
    relatedRecordId: updated.id,
    relatedRecordType: 'Document',
    description: `${updated.fileName} hujjati holati ${updated.reviewStatus} ga yangilandi.`,
  });

  res.json({ item: updated });
});

app.get('/api/documents/:id/content', requireAuth, (req: AuthedRequest, res) => {
  const doc = demoStore.documents.find((d) => d.id === req.params.id);
  if (!doc) {
    res.status(404).json({ error: 'Hujjat topilmadi.' });
    return;
  }

  const actorUser = demoStore.getUserByUid(req.actor!.uid);
  if (
    req.actor!.role === 'EDUCATION_ADMIN' &&
    doc.institutionId &&
    actorUser?.institutionId &&
    doc.institutionId !== actorUser.institutionId
  ) {
    res.status(403).json({ error: 'Boşqa ta’lim muassasasi hujjatini köriş taqiqlangan.' });
    return;
  }

  const payload = demoStore.getBlob(doc.id) ?? {
    mimeType: 'text/plain',
    buffer: Buffer.from(`QALQON KIDS Demo Hujjat: ${doc.fileName}\nSaqlash manzili: ${doc.storageRef}\n`, 'utf8'),
  };

  demoStore.appendAudit({
    eventType: 'DOCUMENT_PREVIEWED',
    actorUid: req.actor!.uid,
    actorName: req.actor!.fullName,
    actorRole: req.actor!.role,
    relatedRecordId: doc.id,
    relatedRecordType: 'Document',
    description: `${doc.fileName} himoyalangan körib çiqiş oynasida oçildi.`,
  });

  res.setHeader('Content-Type', payload.mimeType);
  res.setHeader('Content-Disposition', `inline; filename="${path.basename(doc.fileName)}"`);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  res.send(payload.buffer);
});

app.get('/api/documents/:id/download', requireAuth, (req: AuthedRequest, res) => {
  const doc = demoStore.documents.find((d) => d.id === req.params.id);
  if (!doc) {
    res.status(404).json({ error: 'Hujjat topilmadi.' });
    return;
  }

  const payload = demoStore.getBlob(doc.id) ?? {
    mimeType: 'text/plain',
    buffer: Buffer.from(`QALQON KIDS Demo Hujjat: ${doc.fileName}\nSaqlash manzili: ${doc.storageRef}\n`, 'utf8'),
  };

  demoStore.appendAudit({
    eventType: 'DOCUMENT_DOWNLOADED',
    actorUid: req.actor!.uid,
    actorName: req.actor!.fullName,
    actorRole: req.actor!.role,
    relatedRecordId: doc.id,
    relatedRecordType: 'Document',
    description: `${doc.fileName} vakolatli xodim tomonidan yuklab olindi.`,
  });

  res.setHeader('Content-Type', payload.mimeType);
  res.setHeader('Content-Disposition', `attachment; filename="${path.basename(doc.fileName)}"`);
  res.send(payload.buffer);
});

app.delete('/api/documents/:id', requireAuth, requireRole(['SUPER_ADMIN']), (req: AuthedRequest, res) => {
  const idx = demoStore.documents.findIndex((d) => d.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Hujjat topilmadi.' });
    return;
  }

  const [removed] = demoStore.documents.splice(idx, 1);
  demoStore.deleteBlob(removed.id);

  demoStore.appendAudit({
    eventType: 'DOCUMENT_DELETED',
    actorUid: req.actor!.uid,
    actorName: req.actor!.fullName,
    actorRole: req.actor!.role,
    relatedRecordId: removed.id,
    relatedRecordType: 'Document',
    description: `${removed.fileName} saqlaş muddati siyosatiga muvofiq öçirildi.`,
  });

  res.json({ ok: true });
});

// ---------------- AI DOCUMENT OCR & ANALYSIS ----------------
app.post(
  '/api/ai/analyze',
  aiLimiter,
  requireAuth,
  requireRole(['SUPER_ADMIN', 'OFFICER']),
  async (req: AuthedRequest, res) => {
    const schema = z.object({
      fileName: z.string().trim().min(1).max(200).optional(),
      mimeType: z.string().trim().min(3).max(100).optional(),
      base64Data: z.string().min(4).optional(),
      documentId: z.string().max(128).optional(),
      verificationId: z.string().max(128).optional(),
      expectedContext: z
        .object({
          fullName: z.string().max(140).optional(),
          dateOfBirth: z.string().max(20).optional(),
          documentType: z
            .enum([
              'BIRTH_CERTIFICATE',
              'GUARDIAN_ID',
              'SCHOOL_ENROLLMENT',
              'PASSPORT_ID',
              'COURT_AUTHORIZATION',
            ])
            .optional(),
          documentNumber: z.string().max(50).optional(),
          issuingAuthority: z.string().max(160).optional(),
          expirationDate: z.string().max(20).optional(),
        })
        .optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'AI tahlil sörovi maydonlari notöğri.' });
      return;
    }

    let resolvedFileName = parsed.data.fileName || '';
    let resolvedMimeType = parsed.data.mimeType || '';
    let resolvedBase64 = parsed.data.base64Data || '';

    if (parsed.data.documentId && (!resolvedBase64 || !resolvedMimeType || !resolvedFileName)) {
      const storedDoc = demoStore.documents.find((d) => d.id === parsed.data.documentId);
      const storedPayload = storedDoc ? demoStore.getBlob(storedDoc.id) : undefined;
      if (!storedDoc || !storedPayload) {
        res.status(404).json({ error: 'Tahlil uçun omborda saqlangan hujjat fayli topilmadi.' });
        return;
      }
      resolvedFileName = resolvedFileName || storedDoc.fileName;
      resolvedMimeType = resolvedMimeType || storedPayload.mimeType;
      resolvedBase64 = resolvedBase64 || storedPayload.buffer.toString('base64');
    }

    if (!resolvedFileName || !resolvedMimeType || !resolvedBase64) {
      res.status(400).json({ error: 'Tahlil uçun fayl ma’lumotlari yoki hujjat ID kiritilişi kerak.' });
      return;
    }

    if (!ALLOWED_MIME_TYPES.has(resolvedMimeType)) {
      res.status(400).json({ error: 'Qöllab-quvvatlanmaydigan fayl turi.' });
      return;
    }

    const buffer = Buffer.from(resolvedBase64, 'base64');
    if (buffer.byteLength === 0 || buffer.byteLength > MAX_FILE_BYTES) {
      res.status(400).json({ error: 'Fayl hajmi 8 MB dan oşmasligi şart.' });
      return;
    }

    const sigCheck = validateFileSignature(resolvedMimeType, buffer);
    if (!sigCheck.valid) {
      res.status(400).json({ error: sigCheck.reason || 'Fayl imzosi haqiqiy emas.' });
      return;
    }

    const linkedVerification = parsed.data.verificationId
      ? demoStore.verifications.find((v) => v.id === parsed.data.verificationId)
      : undefined;

    const expectedContext =
      parsed.data.expectedContext ??
      (linkedVerification
        ? {
            fullName: linkedVerification.fullName,
            dateOfBirth: linkedVerification.dateOfBirth,
            documentType: linkedVerification.documentType,
            documentNumber: linkedVerification.documentNumber,
            issuingAuthority: linkedVerification.issuingAuthority,
            expirationDate: linkedVerification.expirationDate,
          }
        : undefined);

    try {
      const { result, notice } = await analyzeDocumentWithGemini({
        fileName: resolvedFileName,
        mimeType: resolvedMimeType,
        base64Data: resolvedBase64,
        documentId: parsed.data.documentId,
        verificationId: parsed.data.verificationId,
        expectedContext,
        actorUid: req.actor!.uid,
        actorName: req.actor!.fullName,
      });

      demoStore.analyses.unshift(result);
      if (linkedVerification) {
        linkedVerification.latestAnalysisId = result.id;
        linkedVerification.updatedAt = new Date().toISOString();
      }

      demoStore.appendAudit({
        eventType: 'AI_ANALYSIS_REQUESTED',
        actorUid: req.actor!.uid,
        actorName: req.actor!.fullName,
        actorRole: req.actor!.role,
        relatedRecordId: parsed.data.verificationId || parsed.data.documentId || result.id,
        relatedRecordType: 'AIAnalysis',
        description: `${resolvedFileName} hujjati uçun yordamçi OCR tahlili (${result.mode}, natija: ${result.reviewOutcome}) bajarildi.`,
      });

      res.json({ analysis: result, notice });
    } catch (err: unknown) {
      console.error('Gemini AI analysis failed:', err);
      const message =
        err instanceof Error
          ? err.message
          : 'AI tahlil xizmatida xatolik yuz berdi. API kaliti va tarmoq ulanishini tekshiring.';
      res.status(502).json({ error: message });
    }
  },
);

const ocrReviewSchema = z.object({
  reviewOutcome: z.enum([
    'DATA_EXTRACTED',
    'REVIEW_REQUIRED',
    'INSUFFICIENT_IMAGE_QUALITY',
    'UNABLE_TO_READ',
  ]),
  reviewNote: z.string().trim().max(1000).optional(),
  requestVerificationReview: z.boolean().optional().default(false),
  manualCorrections: z
    .object({
      fullName: z.string().trim().max(140).optional(),
      dateOfBirth: z.string().trim().max(30).optional(),
      documentType: z.string().trim().max(120).optional(),
      documentNumber: z.string().trim().max(60).optional(),
      issuingAuthority: z.string().trim().max(180).optional(),
      expirationDate: z.string().trim().max(30).optional(),
    })
    .optional(),
});

app.patch(
  '/api/ai/analyses/:id/review',
  requireAuth,
  requireRole(['SUPER_ADMIN', 'OFFICER']),
  (req: AuthedRequest, res) => {
    const parsed = ocrReviewSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'OCR tekşiruv natijasi maydonlari notöğri.' });
      return;
    }

    const idx = demoStore.analyses.findIndex((a) => a.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'OCR tahlil yozuvi topilmadi.' });
      return;
    }

    const existing = demoStore.analyses[idx];
    const now = new Date().toISOString();
    const cleanedCorrections: Partial<typeof existing.extractedFields> = {};
    if (parsed.data.manualCorrections) {
      for (const [k, v] of Object.entries(parsed.data.manualCorrections)) {
        if (typeof v === 'string' && v.trim()) {
          (cleanedCorrections as Record<string, string>)[k] = v.trim();
        }
      }
    }

    const mergedFields = {
      ...existing.extractedFields,
      ...cleanedCorrections,
    };

    const linkedVerification = existing.verificationId
      ? demoStore.verifications.find((v) => v.id === existing.verificationId)
      : undefined;

    const updatedDiscrepancies = computeFieldDiscrepancies(
      mergedFields,
      linkedVerification
        ? {
            fullName: linkedVerification.fullName,
            dateOfBirth: linkedVerification.dateOfBirth,
            documentType: linkedVerification.documentType,
            documentNumber: linkedVerification.documentNumber,
            issuingAuthority: linkedVerification.issuingAuthority,
            expirationDate: linkedVerification.expirationDate,
          }
        : undefined,
    );

    const updated = {
      ...existing,
      manualCorrections:
        Object.keys(cleanedCorrections).length > 0 ? cleanedCorrections : existing.manualCorrections,
      discrepancies: updatedDiscrepancies,
      reviewOutcome: parsed.data.reviewOutcome as OCRReviewOutcome,
      reviewNote: parsed.data.reviewNote ?? existing.reviewNote,
      correctedByUid: req.actor!.uid,
      correctedByName: req.actor!.fullName,
      correctedAt: now,
    };

    demoStore.analyses[idx] = updated;

    if (linkedVerification && parsed.data.requestVerificationReview) {
      const prevStatus = linkedVerification.status;
      linkedVerification.status = 'REVIEW_REQUIRED';
      linkedVerification.decisionNote =
        parsed.data.reviewNote ||
        `OCR tekşiruvi natijasi böyiça qöşimça tekşiruv söraldi (${updated.reviewOutcome}).`;
      linkedVerification.reviewedByUid = req.actor!.uid;
      linkedVerification.reviewedByName = req.actor!.fullName;
      linkedVerification.updatedAt = now;

      demoStore.appendAudit({
        eventType: 'VERIFICATION_STATUS_CHANGED',
        actorUid: req.actor!.uid,
        actorName: req.actor!.fullName,
        actorRole: req.actor!.role,
        relatedRecordId: linkedVerification.id,
        relatedRecordType: 'VerificationRequest',
        description: `${linkedVerification.referenceCode} holati OCR natijasiga köra ${prevStatus} -> REVIEW_REQUIRED ga özgartirildi.`,
      });
    }

    demoStore.appendAudit({
      eventType: 'AI_OCR_REVIEW_SAVED',
      actorUid: req.actor!.uid,
      actorName: req.actor!.fullName,
      actorRole: req.actor!.role,
      relatedRecordId: existing.verificationId || existing.id,
      relatedRecordType: 'AIAnalysis',
      description: `OCR tahlili (${existing.id}) natijasi saqlandi: ${updated.reviewOutcome}${
        Object.keys(cleanedCorrections).length > 0 ? ' (qölda tuzatişlar bilan)' : ''
      }.`,
    });

    res.json({ analysis: updated, verification: linkedVerification });
  },
);

// ---------------- CASES ----------------
app.get('/api/cases', requireAuth, (req, res) => {
  const search = String(req.query.q || '').trim().toLowerCase();
  const status = String(req.query.status || '').trim();
  const items = demoStore.cases.filter((c) => {
    if (status && status !== 'ALL' && c.status !== status) return false;
    if (search) {
      return (
        c.caseNumber.toLowerCase().includes(search) ||
        c.title.toLowerCase().includes(search) ||
        c.assignedOfficerName.toLowerCase().includes(search)
      );
    }
    return true;
  });
  res.json({ items });
});

app.get('/api/cases/:id', requireAuth, (req, res) => {
  const item = demoStore.cases.find((c) => c.id === req.params.id);
  if (!item) {
    res.status(404).json({ error: 'Iş topilmadi.' });
    return;
  }
  const documents = demoStore.documents.filter((d) => d.caseId === item.id || item.documentIds.includes(d.id));
  const verifications = demoStore.verifications.filter((v) => item.verificationIds.includes(v.id));
  res.json({ item, documents, verifications });
});

app.post('/api/cases', requireAuth, requireRole(['SUPER_ADMIN', 'OFFICER']), (req: AuthedRequest, res) => {
  const schema = z.object({
    title: z.string().trim().min(3).max(180),
    description: z.string().trim().max(1500).optional().default(''),
    priority: z.enum(['NORMAL', 'HIGH', 'URGENT']).optional().default('NORMAL'),
    assignedOfficerUid: z.string().trim().min(2).max(128).optional(),
    verificationId: z.string().trim().max(128).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Iş yaratiş maydonlari notöğri.' });
    return;
  }

  const officerUid = parsed.data.assignedOfficerUid || req.actor!.uid;
  const officer = demoStore.getUserByUid(officerUid);
  const now = new Date().toISOString();
  const id = `case-${crypto.randomUUID().slice(0, 8)}`;
  const caseNumber = `ISH-2026-${String(Math.floor(100 + Math.random() * 900))}`;

  const created = {
    id,
    caseNumber,
    title: parsed.data.title,
    description: parsed.data.description,
    status: 'OPEN' as CaseStatus,
    priority: parsed.data.priority as CasePriority,
    assignedOfficerUid: officerUid,
    assignedOfficerName: officer?.fullName || req.actor!.fullName,
    createdByUid: req.actor!.uid,
    verificationIds: parsed.data.verificationId ? [parsed.data.verificationId] : [],
    documentIds: [],
    notes: [],
    isDemo: true,
    createdAt: now,
    updatedAt: now,
  };

  demoStore.cases.unshift(created);
  demoStore.appendAudit({
    eventType: 'CASE_CREATED',
    actorUid: req.actor!.uid,
    actorName: req.actor!.fullName,
    actorRole: req.actor!.role,
    relatedRecordId: id,
    relatedRecordType: 'Case',
    description: `${caseNumber} raqamli yangi iş oçildi.`,
  });

  res.status(201).json({ item: created });
});

app.patch('/api/cases/:id', requireAuth, requireRole(['SUPER_ADMIN', 'OFFICER']), (req: AuthedRequest, res) => {
  const schema = z.object({
    status: z.enum(['OPEN', 'IN_PROGRESS', 'WAITING_FOR_REVIEW', 'CLOSED']).optional(),
    priority: z.enum(['NORMAL', 'HIGH', 'URGENT']).optional(),
    assignedOfficerUid: z.string().max(128).optional(),
    description: z.string().max(1500).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Işni yangilaş ma’lumotlari notöğri.' });
    return;
  }

  const idx = demoStore.cases.findIndex((c) => c.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Iş topilmadi.' });
    return;
  }

  const existing = demoStore.cases[idx];
  if (existing.status === 'CLOSED' && req.actor!.role !== 'SUPER_ADMIN') {
    res.status(403).json({ error: 'Yopilgan işni faqat Super Administrator qayta oçişi mumkin.' });
    return;
  }

  const assignedUser = parsed.data.assignedOfficerUid
    ? demoStore.getUserByUid(parsed.data.assignedOfficerUid)
    : undefined;

  const updated = {
    ...existing,
    status: (parsed.data.status ?? existing.status) as CaseStatus,
    priority: (parsed.data.priority ?? existing.priority) as CasePriority,
    assignedOfficerUid: parsed.data.assignedOfficerUid ?? existing.assignedOfficerUid,
    assignedOfficerName: assignedUser?.fullName ?? existing.assignedOfficerName,
    description: parsed.data.description ?? existing.description,
    updatedAt: new Date().toISOString(),
  };
  demoStore.cases[idx] = updated;

  demoStore.appendAudit({
    eventType: 'CASE_UPDATED',
    actorUid: req.actor!.uid,
    actorName: req.actor!.fullName,
    actorRole: req.actor!.role,
    relatedRecordId: updated.id,
    relatedRecordType: 'Case',
    description: `${updated.caseNumber} işi yangilandi (Holat: ${updated.status}).`,
  });

  res.json({ item: updated });
});

app.post('/api/cases/:id/notes', requireAuth, requireRole(['SUPER_ADMIN', 'OFFICER']), (req: AuthedRequest, res) => {
  const schema = z.object({ content: z.string().trim().min(2).max(1200) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Izoh matni 2–1200 belgi bölişi kerak.' });
    return;
  }

  const target = demoStore.cases.find((c) => c.id === req.params.id);
  if (!target) {
    res.status(404).json({ error: 'Iş topilmadi.' });
    return;
  }

  const note = {
    id: `note-${crypto.randomUUID().slice(0, 8)}`,
    caseId: target.id,
    authorUid: req.actor!.uid,
    authorName: req.actor!.fullName,
    content: parsed.data.content,
    createdAt: new Date().toISOString(),
  };
  target.notes.push(note);
  target.updatedAt = note.createdAt;

  demoStore.appendAudit({
    eventType: 'CASE_NOTE_ADDED',
    actorUid: req.actor!.uid,
    actorName: req.actor!.fullName,
    actorRole: req.actor!.role,
    relatedRecordId: target.id,
    relatedRecordType: 'Case',
    description: `${target.caseNumber} işiga xizmat izohi qöşildi.`,
  });

  res.status(201).json({ note, item: target });
});

// ---------------- INSTITUTIONS & RBAC PERMISSIONS ----------------
app.get('/api/institutions', requireAuth, (_req, res) => {
  res.json({ items: demoStore.institutions });
});

app.post('/api/institutions', requireAuth, requireRole(['SUPER_ADMIN']), (req: AuthedRequest, res) => {
  const schema = z.object({
    code: z.string().trim().min(3).max(40),
    name: z.string().trim().min(3).max(200),
    type: z.enum(['SCHOOL', 'LAW_ENFORCEMENT', 'OVERSIGHT']),
    region: z.string().trim().min(2).max(120),
    address: z.string().trim().min(4).max(240),
    directorName: z.string().trim().min(2).max(140),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Muassasa ma’lumotlari notöğri.' });
    return;
  }

  const now = new Date().toISOString();
  const item = {
    id: `inst-${crypto.randomUUID().slice(0, 8)}`,
    ...parsed.data,
    type: parsed.data.type as InstitutionType,
    status: 'ACTIVE' as InstitutionStatus,
    isDemo: true,
    createdAt: now,
    updatedAt: now,
  };
  demoStore.institutions.unshift(item);

  demoStore.appendAudit({
    eventType: 'INSTITUTION_CREATED',
    actorUid: req.actor!.uid,
    actorName: req.actor!.fullName,
    actorRole: req.actor!.role,
    relatedRecordId: item.id,
    relatedRecordType: 'Institution',
    description: `Yangi demo muassasa qöşildi: ${item.name} (${item.code}).`,
  });

  res.status(201).json({ item });
});

app.patch('/api/institutions/:id', requireAuth, requireRole(['SUPER_ADMIN']), (req: AuthedRequest, res) => {
  const schema = z.object({
    name: z.string().trim().min(3).max(200).optional(),
    region: z.string().trim().min(2).max(120).optional(),
    address: z.string().trim().min(4).max(240).optional(),
    directorName: z.string().trim().min(2).max(140).optional(),
    status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Muassasa yangilaş parametrlari notöğri.' });
    return;
  }

  const idx = demoStore.institutions.findIndex((inst) => inst.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Muassasa topilmadi.' });
    return;
  }

  const updated = {
    ...demoStore.institutions[idx],
    ...parsed.data,
    updatedAt: new Date().toISOString(),
  };
  demoStore.institutions[idx] = updated;

  demoStore.appendAudit({
    eventType: 'INSTITUTION_UPDATED',
    actorUid: req.actor!.uid,
    actorName: req.actor!.fullName,
    actorRole: req.actor!.role,
    relatedRecordId: updated.id,
    relatedRecordType: 'Institution',
    description: `${updated.name} muassasa ma’lumotlari yangilandi (${updated.status}).`,
  });

  res.json({ item: updated });
});

app.get('/api/permissions', requireAuth, (_req, res) => {
  res.json({ matrix: demoStore.rolePermissions });
});

app.patch('/api/permissions/:role', requireAuth, requireRole(['SUPER_ADMIN']), (req: AuthedRequest, res) => {
  const roleParam = req.params.role as UserRole;
  if (!demoStore.rolePermissions[roleParam]) {
    res.status(404).json({ error: 'Rol topilmadi.' });
    return;
  }

  const schema = z.object({
    canManageStudents: z.boolean().optional(),
    canViewOwnSchoolOnly: z.boolean().optional(),
    canCreateInquiries: z.boolean().optional(),
    canViewStudentWithInquiry: z.boolean().optional(),
    canRunDemoFaceAnalysis: z.boolean().optional(),
    canManageInstitutions: z.boolean().optional(),
    canManageUsers: z.boolean().optional(),
    canViewAuditLogs: z.boolean().optional(),
    canExportReports: z.boolean().optional(),
    canEditSettings: z.boolean().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Ruxsat parametrlari notöğri.' });
    return;
  }

  const updated = {
    ...demoStore.rolePermissions[roleParam],
    ...parsed.data,
    role: roleParam,
    updatedAt: new Date().toISOString(),
  };
  demoStore.rolePermissions[roleParam] = updated;

  demoStore.appendAudit({
    eventType: 'PERMISSION_CHANGED',
    actorUid: req.actor!.uid,
    actorName: req.actor!.fullName,
    actorRole: req.actor!.role,
    relatedRecordId: roleParam,
    relatedRecordType: 'RolePermission',
    description: `${roleParam} roli uçun RBAC ruxsatlar matritsasi yangilandi.`,
  });

  res.json({ item: updated, matrix: demoStore.rolePermissions });
});

// ---------------- EDUCATION CABINET: STUDENTS & STAFF ----------------
app.get('/api/students', requireAuth, (req: AuthedRequest, res) => {
  if (req.actor!.role === 'LAW_ENFORCEMENT') {
    res.status(403).json({
      error:
        'Huquq-tartibot xodimi umumiy öquvçilar reyestriga kira olmaydi. Faqat vakolatli hodisa sörovi orqali ruxsat etilgan profilni köriş mumkin.',
    });
    return;
  }
  if (req.actor!.role === 'AUDITOR' || req.actor!.role === 'OFFICER') {
    res.status(403).json({
      error: 'Uşbu rol öquvçilar şaxsiy reyestrini köriş vakolatiga ega emas.',
    });
    return;
  }

  const actorUser = demoStore.getUserByUid(req.actor!.uid);
  const search = String(req.query.q || '').trim().toLowerCase();
  const status = String(req.query.status || '').trim();
  const className = String(req.query.className || '').trim();
  const institutionFilter = String(req.query.institutionId || '').trim();

  const items = demoStore.students.filter((st) => {
    if (req.actor!.role === 'EDUCATION_ADMIN') {
      if (!actorUser?.institutionId || st.institutionId !== actorUser.institutionId) {
        return false;
      }
    } else if (institutionFilter && institutionFilter !== 'ALL' && st.institutionId !== institutionFilter) {
      return false;
    }

    if (status && status !== 'ALL' && st.status !== status) return false;
    if (className && className !== 'ALL' && st.className !== className) return false;
    if (search) {
      return (
        st.fullName.toLowerCase().includes(search) ||
        st.studentCode.toLowerCase().includes(search) ||
        st.className.toLowerCase().includes(search) ||
        st.institutionName.toLowerCase().includes(search)
      );
    }
    return true;
  });

  res.json({
    items,
    institution: actorUser?.institutionId ? demoStore.getInstitutionById(actorUser.institutionId) : undefined,
  });
});

app.post(
  '/api/students',
  requireAuth,
  requireRole(['EDUCATION_ADMIN', 'SUPER_ADMIN']),
  (req: AuthedRequest, res) => {
    const schema = z.object({
      fullName: z.string().trim().min(2).max(140),
      dateOfBirth: z.string().trim().min(4).max(20),
      institutionId: z.string().trim().max(64).optional(),
      className: z.string().trim().min(1).max(40),
      studentCode: z.string().trim().min(3).max(40).optional(),
      guardianContact: z.string().trim().min(4).max(160),
      presetPhotoUrl: z.string().trim().max(300).optional(),
      photoFileName: z.string().trim().max(200).optional(),
      photoMimeType: z.string().trim().max(100).optional(),
      photoBase64Data: z.string().optional(),
      notes: z.string().trim().max(800).optional().default(''),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Öquvçi profili maydonlarini töğri töldiring.' });
      return;
    }

    const actorUser = demoStore.getUserByUid(req.actor!.uid);
    const resolvedInstId =
      req.actor!.role === 'EDUCATION_ADMIN'
        ? actorUser?.institutionId || 'inst-school-1'
        : parsed.data.institutionId || actorUser?.institutionId || 'inst-school-1';

    const inst = demoStore.getInstitutionById(resolvedInstId);
    if (!inst || inst.type !== 'SCHOOL') {
      res.status(400).json({ error: 'Faol ta’lim muassasasi tanlanişi kerak.' });
      return;
    }

    const studentCode =
      parsed.data.studentCode?.trim() ||
      `STD-2026-${String(Math.floor(1005 + Math.random() * 8990))}`;

    if (demoStore.students.some((s) => s.studentCode.toLowerCase() === studentCode.toLowerCase())) {
      res.status(409).json({ error: 'Bu fiktiv öquvçi kodi tizimda allaqaçon mavjud.' });
      return;
    }

    const now = new Date();
    const id = `stu-${crypto.randomUUID().slice(0, 8)}`;
    let photoDocId: string | undefined;
    let photoUrl =
      parsed.data.presetPhotoUrl ||
      '/src/assets/images/synthetic_student_portrait_one_1797579415992.jpg';

    if (parsed.data.photoBase64Data && parsed.data.photoMimeType && parsed.data.photoFileName) {
      const normalizedPhotoMime = normalizeMimeType(parsed.data.photoMimeType);
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(normalizedPhotoMime)) {
        res.status(400).json({ error: 'Talaba surati faqat JPG, PNG yoki WebP bölişi kerak.' });
        return;
      }
      const buffer = Buffer.from(parsed.data.photoBase64Data, 'base64');
      const maxBytes = Math.min(MAX_FILE_BYTES, demoStore.settings.maxUploadSizeMb * 1024 * 1024);
      if (buffer.byteLength === 0 || buffer.byteLength > maxBytes) {
        res.status(400).json({ error: `Surat hajmi ${demoStore.settings.maxUploadSizeMb} MB dan oşmasligi kerak.` });
        return;
      }
      const sigCheck = validateFileSignature(normalizedPhotoMime, buffer);
      if (!sigCheck.valid) {
        res.status(400).json({ error: sigCheck.reason || 'Surat fayl imzosi haqiqiy emas.' });
        return;
      }

      photoDocId = `doc-${crypto.randomUUID().slice(0, 8)}`;
      const safeName = path.basename(parsed.data.photoFileName).replace(/[^a-zA-Z0-9._\-\s]/g, '_');
      const retentionDate = new Date(now.getTime() + demoStore.settings.retentionDays * 86400000)
        .toISOString()
        .slice(0, 10);

      demoStore.saveBlob(photoDocId, normalizedPhotoMime, buffer);
      demoStore.documents.unshift({
        id: photoDocId,
        fileName: safeName,
        mimeType: normalizedPhotoMime,
        fileSize: buffer.byteLength,
        documentType: 'SCHOOL_ENROLLMENT',
        studentId: id,
        institutionId: inst.id,
        reviewStatus: 'REVIEWED',
        storageRef: `private-vault://demo/${photoDocId}`,
        retentionUntil: retentionDate,
        uploadedByUid: req.actor!.uid,
        uploadedByName: req.actor!.fullName,
        isDemo: true,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      });
      photoUrl = `/api/documents/${photoDocId}/content`;
    }

    const created: StudentProfile = {
      id,
      studentCode,
      fullName: parsed.data.fullName,
      dateOfBirth: parsed.data.dateOfBirth,
      institutionId: inst.id,
      institutionName: inst.name,
      className: parsed.data.className,
      guardianContact: parsed.data.guardianContact,
      photoUrl,
      photoDocId,
      status: 'ACTIVE',
      notes: parsed.data.notes,
      isDemo: true,
      createdByUid: req.actor!.uid,
      createdByName: req.actor!.fullName,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };

    demoStore.students.unshift(created);
    demoStore.appendAudit({
      eventType: 'STUDENT_CREATED',
      actorUid: req.actor!.uid,
      actorName: req.actor!.fullName,
      actorRole: req.actor!.role,
      relatedRecordId: created.id,
      relatedRecordType: 'StudentProfile',
      accessPurpose: 'Ta’lim muassasasi reyestriga sun’iy öquvçi profilini qöşiş',
      description: `${created.studentCode} (${created.fullName}) profili ${inst.name} uçun yaratildi.`,
    });

    res.status(201).json({ item: created });
  },
);

app.get('/api/students/:id', requireAuth, (req: AuthedRequest, res) => {
  const student = demoStore.students.find(
    (s) => s.id === req.params.id || s.studentCode === req.params.id,
  );
  if (!student) {
    res.status(404).json({ error: 'Öquvçi profili topilmadi.' });
    return;
  }

  const actorUser = demoStore.getUserByUid(req.actor!.uid);
  const inquiryId = String(req.query.inquiryId || '').trim();
  const purposeParam = String(req.query.purpose || '').trim();
  let resolvedPurpose = purposeParam || 'Maktab ma’muriyati tekşiruvi';

  if (req.actor!.role === 'EDUCATION_ADMIN') {
    if (!actorUser?.institutionId || student.institutionId !== actorUser.institutionId) {
      res.status(403).json({
        error: 'Faqat özingiz biriktirilgan ta’lim muassasasi öquvçi profillarini körişingiz mumkin.',
      });
      return;
    }
  } else if (req.actor!.role === 'LAW_ENFORCEMENT') {
    if (!inquiryId) {
      res.status(403).json({
        error:
          'Öquvçi profilini köriş uçun faol hodisa sörovi (inquiryId) va huquqiy asos raqami majburiy.',
      });
      return;
    }
    const inquiry = demoStore.inquiries.find((i) => i.id === inquiryId);
    if (!inquiry || !inquiry.legalAuthNumber || inquiry.status === 'CLOSED') {
      res.status(403).json({
        error: 'Ruxsat etilgan faol hodisa sörovi topilmadi yoki sörov yopilgan.',
      });
      return;
    }
    if (
      inquiry.assignedOfficerUid !== req.actor!.uid &&
      inquiry.createdByUid !== req.actor!.uid
    ) {
      res.status(403).json({ error: 'Siz uşbu hodisa söroviga biriktirilmagansiz.' });
      return;
    }
    if (inquiry.authorizedStudentId && inquiry.authorizedStudentId !== student.id) {
      res.status(403).json({
        error: 'Uşbu hodisa sörovi boşqa öquvçi yozuviga biriktirilgan.',
      });
      return;
    }
    resolvedPurpose =
      purposeParam ||
      `Sörov ${inquiry.incidentRef} (${inquiry.legalAuthNumber}) doirasida ruxsatli köriş`;
  } else if (req.actor!.role !== 'SUPER_ADMIN') {
    res.status(403).json({
      error: 'Uşbu rol öquvçi profilini köriş vakolatiga ega emas.',
    });
    return;
  }

  const documents = demoStore.documents.filter((d) => d.studentId === student.id);

  demoStore.appendAudit({
    eventType: 'STUDENT_PROFILE_VIEWED',
    actorUid: req.actor!.uid,
    actorName: req.actor!.fullName,
    actorRole: req.actor!.role,
    relatedRecordId: student.id,
    relatedRecordType: 'StudentProfile',
    accessPurpose: resolvedPurpose,
    description: `${student.studentCode} profili körildi. Maqsad: ${resolvedPurpose}`,
  });

  res.json({ item: student, documents, loggedPurpose: resolvedPurpose });
});

app.patch(
  '/api/students/:id',
  requireAuth,
  requireRole(['EDUCATION_ADMIN', 'SUPER_ADMIN']),
  (req: AuthedRequest, res) => {
    const schema = z.object({
      fullName: z.string().trim().min(2).max(140).optional(),
      dateOfBirth: z.string().trim().min(4).max(20).optional(),
      className: z.string().trim().min(1).max(40).optional(),
      guardianContact: z.string().trim().min(4).max(160).optional(),
      status: z.enum(['ACTIVE', 'PENDING_REVIEW', 'ARCHIVED']).optional(),
      notes: z.string().trim().max(800).optional(),
      presetPhotoUrl: z.string().trim().max(300).optional(),
      photoFileName: z.string().trim().max(200).optional(),
      photoMimeType: z.string().trim().max(100).optional(),
      photoBase64Data: z.string().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Öquvçi profilini yangilaş maydonlari notöğri.' });
      return;
    }

    const idx = demoStore.students.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Öquvçi profili topilmadi.' });
      return;
    }

    const existing = demoStore.students[idx];
    const actorUser = demoStore.getUserByUid(req.actor!.uid);
    if (
      req.actor!.role === 'EDUCATION_ADMIN' &&
      (!actorUser?.institutionId || existing.institutionId !== actorUser.institutionId)
    ) {
      res.status(403).json({
        error: 'Boşqa ta’lim muassasasi öquvçi profilini özgartiriş taqiqlangan.',
      });
      return;
    }

    const now = new Date();
    let nextPhotoUrl = existing.photoUrl;
    let nextPhotoDocId = existing.photoDocId;
    let photoUpdated = false;

    if (parsed.data.photoBase64Data && parsed.data.photoMimeType && parsed.data.photoFileName) {
      const normalizedPhotoMime = normalizeMimeType(parsed.data.photoMimeType);
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(normalizedPhotoMime)) {
        res.status(400).json({ error: 'Talaba surati faqat JPG, PNG yoki WebP bölişi kerak.' });
        return;
      }
      const buffer = Buffer.from(parsed.data.photoBase64Data, 'base64');
      const maxBytes = Math.min(MAX_FILE_BYTES, demoStore.settings.maxUploadSizeMb * 1024 * 1024);
      if (buffer.byteLength === 0 || buffer.byteLength > maxBytes) {
        res.status(400).json({ error: `Surat hajmi ${demoStore.settings.maxUploadSizeMb} MB dan oşmasligi kerak.` });
        return;
      }
      const sigCheck = validateFileSignature(normalizedPhotoMime, buffer);
      if (!sigCheck.valid) {
        res.status(400).json({ error: sigCheck.reason || 'Surat fayl imzosi haqiqiy emas.' });
        return;
      }

      const photoDocId = `doc-${crypto.randomUUID().slice(0, 8)}`;
      const safeName = path.basename(parsed.data.photoFileName).replace(/[^a-zA-Z0-9._\-\s]/g, '_');
      const retentionDate = new Date(now.getTime() + demoStore.settings.retentionDays * 86400000)
        .toISOString()
        .slice(0, 10);

      demoStore.saveBlob(photoDocId, normalizedPhotoMime, buffer);
      demoStore.documents.unshift({
        id: photoDocId,
        fileName: safeName,
        mimeType: normalizedPhotoMime,
        fileSize: buffer.byteLength,
        documentType: 'SCHOOL_ENROLLMENT',
        studentId: existing.id,
        institutionId: existing.institutionId,
        reviewStatus: 'REVIEWED',
        storageRef: `private-vault://demo/${photoDocId}`,
        retentionUntil: retentionDate,
        uploadedByUid: req.actor!.uid,
        uploadedByName: req.actor!.fullName,
        isDemo: true,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      });
      nextPhotoDocId = photoDocId;
      nextPhotoUrl = `/api/documents/${photoDocId}/content`;
      photoUpdated = true;
    } else if (parsed.data.presetPhotoUrl) {
      nextPhotoUrl = parsed.data.presetPhotoUrl;
      nextPhotoDocId = undefined;
      photoUpdated = true;
    }

    const updated: StudentProfile = {
      ...existing,
      fullName: parsed.data.fullName ?? existing.fullName,
      dateOfBirth: parsed.data.dateOfBirth ?? existing.dateOfBirth,
      className: parsed.data.className ?? existing.className,
      guardianContact: parsed.data.guardianContact ?? existing.guardianContact,
      notes: parsed.data.notes !== undefined ? parsed.data.notes : existing.notes,
      status: (parsed.data.status ?? existing.status) as StudentProfileStatus,
      photoUrl: nextPhotoUrl,
      photoDocId: nextPhotoDocId,
      updatedAt: now.toISOString(),
    };
    demoStore.students[idx] = updated;

    demoStore.appendAudit({
      eventType: parsed.data.status === 'ARCHIVED' ? 'STUDENT_ARCHIVED' : 'STUDENT_UPDATED',
      actorUid: req.actor!.uid,
      actorName: req.actor!.fullName,
      actorRole: req.actor!.role,
      relatedRecordId: updated.id,
      relatedRecordType: 'StudentProfile',
      accessPurpose: photoUpdated
        ? 'Öquvçi profil surati va ma’lumotlarini yangilaş'
        : 'Maktab ma’muriyati tomonidan profil ma’lumotlarini yangilaş',
      description: `${updated.studentCode} (${updated.fullName}) profili yangilandi${photoUpdated ? ' (surat yangilandi)' : ''} (Holat: ${updated.status}).`,
    });

    res.json({ item: updated });
  },
);

app.get(
  '/api/edu/staff',
  requireAuth,
  requireRole(['EDUCATION_ADMIN', 'SUPER_ADMIN']),
  (req: AuthedRequest, res) => {
    const actorUser = demoStore.getUserByUid(req.actor!.uid);
    const items = demoStore.getUsers().filter((u) => {
      if (req.actor!.role === 'EDUCATION_ADMIN') {
        return u.role === 'EDUCATION_ADMIN' && u.institutionId === actorUser?.institutionId;
      }
      return u.role === 'EDUCATION_ADMIN';
    });
    res.json({ items });
  },
);

app.post(
  '/api/edu/staff',
  requireAuth,
  requireRole(['EDUCATION_ADMIN', 'SUPER_ADMIN']),
  (req: AuthedRequest, res) => {
    const schema = z.object({
      fullName: z.string().trim().min(2).max(120),
      email: z.string().trim().email().max(180),
      department: z.string().trim().min(2).max(120),
      institutionId: z.string().trim().max(64).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Xodim ma’lumotlari notöğri.' });
      return;
    }

    const actorUser = demoStore.getUserByUid(req.actor!.uid);
    const targetInstId =
      req.actor!.role === 'EDUCATION_ADMIN'
        ? actorUser?.institutionId
        : parsed.data.institutionId || actorUser?.institutionId || 'inst-school-1';

    try {
      const created = demoStore.createUser({
        fullName: parsed.data.fullName,
        email: parsed.data.email,
        role: 'EDUCATION_ADMIN',
        institutionId: targetInstId,
        department: parsed.data.department,
        twoFactorEnabled: false,
      });
      demoStore.appendAudit({
        eventType: 'SCHOOL_STAFF_CREATED',
        actorUid: req.actor!.uid,
        actorName: req.actor!.fullName,
        actorRole: req.actor!.role,
        relatedRecordId: created.uid,
        relatedRecordType: 'User',
        description: `Maktab xodimi qöşildi: ${created.fullName} (${created.institutionName || targetInstId}).`,
      });
      res.status(201).json({ item: created });
    } catch (err) {
      res.status(409).json({ error: err instanceof Error ? err.message : 'Xatolik yuz berdi.' });
    }
  },
);

app.get(
  '/api/edu/uploads',
  requireAuth,
  requireRole(['EDUCATION_ADMIN', 'SUPER_ADMIN', 'AUDITOR']),
  (req: AuthedRequest, res) => {
    const actorUser = demoStore.getUserByUid(req.actor!.uid);
    const items = demoStore.documents.filter((d) => {
      if (req.actor!.role === 'EDUCATION_ADMIN') {
        return d.institutionId === actorUser?.institutionId;
      }
      return Boolean(d.studentId || d.institutionId);
    });
    res.json({ items });
  },
);

// ---------------- LAW ENFORCEMENT CABINET: INQUIRIES & REVIEWS ----------------
app.get(
  '/api/inquiries',
  requireAuth,
  requireRole(['LAW_ENFORCEMENT', 'SUPER_ADMIN', 'AUDITOR']),
  (req: AuthedRequest, res) => {
    const search = String(req.query.q || '').trim().toLowerCase();
    const status = String(req.query.status || '').trim();
    const items = demoStore.inquiries.filter((inq) => {
      if (
        req.actor!.role === 'LAW_ENFORCEMENT' &&
        inq.assignedOfficerUid !== req.actor!.uid &&
        inq.createdByUid !== req.actor!.uid
      ) {
        return false;
      }
      if (status && status !== 'ALL' && inq.status !== status) return false;
      if (search) {
        return (
          inq.incidentRef.toLowerCase().includes(search) ||
          inq.legalAuthNumber.toLowerCase().includes(search) ||
          inq.purpose.toLowerCase().includes(search) ||
          (inq.authorizedStudentCode || '').toLowerCase().includes(search)
        );
      }
      return true;
    });
    res.json({ items });
  },
);

app.post(
  '/api/inquiries',
  requireAuth,
  requireRole(['LAW_ENFORCEMENT', 'SUPER_ADMIN']),
  (req: AuthedRequest, res) => {
    const schema = z.object({
      incidentRef: z.string().trim().min(3).max(40).optional(),
      legalAuthNumber: z.string().trim().min(3).max(80),
      purpose: z.string().trim().min(5).max(300),
      description: z.string().trim().min(5).max(1500),
      incidentDate: z.string().trim().min(4).max(20),
      institutionId: z.string().trim().max(64).optional(),
      authorizedStudentCode: z.string().trim().max(40).optional(),
      assignedOfficerUid: z.string().trim().max(128).optional(),
      imageFileName: z.string().trim().max(200).optional(),
      imageMimeType: z.string().trim().max(100).optional(),
      imageBase64Data: z.string().optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Hodisa sörovi maydonlarini töğri töldiring.' });
      return;
    }

    const now = new Date();
    const id = `inq-${crypto.randomUUID().slice(0, 8)}`;
    const incidentRef =
      parsed.data.incidentRef?.trim() || `INC-2026-${String(Math.floor(410 + Math.random() * 580))}`;
    const officerUid = parsed.data.assignedOfficerUid || req.actor!.uid;
    const officer = demoStore.getUserByUid(officerUid);

    let authorizedStudent = parsed.data.authorizedStudentCode
      ? demoStore.students.find(
          (s) =>
            s.studentCode.toLowerCase() === parsed.data.authorizedStudentCode!.trim().toLowerCase() ||
            s.id === parsed.data.authorizedStudentCode!.trim(),
        )
      : undefined;

    const inst = demoStore.getInstitutionById(
      parsed.data.institutionId || authorizedStudent?.institutionId,
    );

    const documentIds: string[] = [];
    let testImageDocId: string | undefined;

    if (parsed.data.imageBase64Data && parsed.data.imageMimeType && parsed.data.imageFileName) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(parsed.data.imageMimeType)) {
        res.status(400).json({ error: 'Sinov tasviri faqat JPG, PNG yoki WebP bölişi kerak.' });
        return;
      }
      const buffer = Buffer.from(parsed.data.imageBase64Data, 'base64');
      const maxBytes = Math.min(MAX_FILE_BYTES, demoStore.settings.maxUploadSizeMb * 1024 * 1024);
      if (buffer.byteLength === 0 || buffer.byteLength > maxBytes) {
        res.status(400).json({ error: `Tasvir hajmi ${demoStore.settings.maxUploadSizeMb} MB dan oşmasligi kerak.` });
        return;
      }
      const normalizedImgMime = normalizeMimeType(parsed.data.imageMimeType);
      const sigCheck = validateFileSignature(normalizedImgMime, buffer);
      if (!sigCheck.valid) {
        res.status(400).json({ error: sigCheck.reason || 'Tasvir fayl imzosi haqiqiy emas.' });
        return;
      }

      testImageDocId = `doc-${crypto.randomUUID().slice(0, 8)}`;
      const safeName = path.basename(parsed.data.imageFileName).replace(/[^a-zA-Z0-9._\-\s]/g, '_');
      const retentionDate = new Date(now.getTime() + demoStore.settings.retentionDays * 86400000)
        .toISOString()
        .slice(0, 10);

      demoStore.saveBlob(testImageDocId, normalizedImgMime, buffer);
      demoStore.documents.unshift({
        id: testImageDocId,
        fileName: safeName,
        mimeType: normalizedImgMime,
        fileSize: buffer.byteLength,
        documentType: 'COURT_AUTHORIZATION',
        inquiryId: id,
        reviewStatus: 'AWAITING_REVIEW',
        storageRef: `private-vault://demo/${testImageDocId}`,
        retentionUntil: retentionDate,
        uploadedByUid: req.actor!.uid,
        uploadedByName: req.actor!.fullName,
        isDemo: true,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      });
      documentIds.push(testImageDocId);
    }

    const created: IncidentInquiry = {
      id,
      incidentRef,
      legalAuthNumber: parsed.data.legalAuthNumber,
      purpose: parsed.data.purpose,
      description: parsed.data.description,
      incidentDate: parsed.data.incidentDate,
      status: 'NEW',
      institutionId: inst?.id,
      institutionName: inst?.name,
      authorizedStudentId: authorizedStudent?.id,
      authorizedStudentCode: authorizedStudent?.studentCode,
      testImageDocId,
      documentIds,
      assignedOfficerUid: officerUid,
      assignedOfficerName: officer?.fullName || req.actor!.fullName,
      createdByUid: req.actor!.uid,
      createdByName: req.actor!.fullName,
      reviews: [],
      isDemo: true,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };

    demoStore.inquiries.unshift(created);
    demoStore.appendAudit({
      eventType: 'INQUIRY_CREATED',
      actorUid: req.actor!.uid,
      actorName: req.actor!.fullName,
      actorRole: req.actor!.role,
      relatedRecordId: created.id,
      relatedRecordType: 'IncidentInquiry',
      accessPurpose: `${created.legalAuthNumber} — ${created.purpose}`,
      description: `${created.incidentRef} raqamli yangi hodisa sörovi yaratildi.`,
    });

    res.status(201).json({ item: created });
  },
);

app.get(
  '/api/inquiries/:id',
  requireAuth,
  requireRole(['LAW_ENFORCEMENT', 'SUPER_ADMIN', 'AUDITOR']),
  (req: AuthedRequest, res) => {
    const item = demoStore.inquiries.find((i) => i.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Hodisa sörovi topilmadi.' });
      return;
    }
    if (
      req.actor!.role === 'LAW_ENFORCEMENT' &&
      item.assignedOfficerUid !== req.actor!.uid &&
      item.createdByUid !== req.actor!.uid
    ) {
      res.status(403).json({ error: 'Uşbu hodisa söroviga kiriş huquqingiz yöq.' });
      return;
    }

    const documents = demoStore.documents.filter(
      (d) => d.inquiryId === item.id || item.documentIds.includes(d.id),
    );
    const faceAnalyses = demoStore.demoFaceAnalyses.filter((f) => f.inquiryId === item.id);
    const authorizedStudentSummary = item.authorizedStudentId
      ? demoStore.students.find((s) => s.id === item.authorizedStudentId)
      : undefined;

    res.json({
      item,
      documents,
      faceAnalyses,
      authorizedStudentSummary: authorizedStudentSummary
        ? {
            id: authorizedStudentSummary.id,
            studentCode: authorizedStudentSummary.studentCode,
            institutionName: authorizedStudentSummary.institutionName,
            className: authorizedStudentSummary.className,
          }
        : undefined,
    });
  },
);

app.patch(
  '/api/inquiries/:id',
  requireAuth,
  requireRole(['LAW_ENFORCEMENT', 'SUPER_ADMIN']),
  (req: AuthedRequest, res) => {
    const schema = z.object({
      status: z
        .enum(['NEW', 'UNDER_REVIEW', 'WAITING_FOR_INFORMATION', 'COMPLETED', 'CLOSED'])
        .optional(),
      assignedOfficerUid: z.string().trim().max(128).optional(),
      authorizedStudentCode: z.string().trim().max(40).optional(),
      description: z.string().trim().max(1500).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Sörov yangilaş ma’lumotlari notöğri.' });
      return;
    }

    const idx = demoStore.inquiries.findIndex((i) => i.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Hodisa sörovi topilmadi.' });
      return;
    }

    const existing = demoStore.inquiries[idx];
    if (
      req.actor!.role === 'LAW_ENFORCEMENT' &&
      existing.assignedOfficerUid !== req.actor!.uid &&
      existing.createdByUid !== req.actor!.uid
    ) {
      res.status(403).json({ error: 'Faqat biriktirilgan inspektor sörovni yangilaşi mumkin.' });
      return;
    }

    const assignedOfficer = parsed.data.assignedOfficerUid
      ? demoStore.getUserByUid(parsed.data.assignedOfficerUid)
      : undefined;

    let nextStudentId = existing.authorizedStudentId;
    let nextStudentCode = existing.authorizedStudentCode;
    let nextInstId = existing.institutionId;
    let nextInstName = existing.institutionName;

    if (parsed.data.authorizedStudentCode) {
      const st = demoStore.students.find(
        (s) => s.studentCode.toLowerCase() === parsed.data.authorizedStudentCode!.trim().toLowerCase(),
      );
      if (!st) {
        res.status(404).json({ error: 'Kiritilgan fiktiv öquvçi kodi topilmadi.' });
        return;
      }
      nextStudentId = st.id;
      nextStudentCode = st.studentCode;
      nextInstId = st.institutionId;
      nextInstName = st.institutionName;
    }

    const updated: IncidentInquiry = {
      ...existing,
      status: (parsed.data.status ?? existing.status) as InquiryStatus,
      assignedOfficerUid: parsed.data.assignedOfficerUid ?? existing.assignedOfficerUid,
      assignedOfficerName: assignedOfficer?.fullName ?? existing.assignedOfficerName,
      authorizedStudentId: nextStudentId,
      authorizedStudentCode: nextStudentCode,
      institutionId: nextInstId,
      institutionName: nextInstName,
      description: parsed.data.description ?? existing.description,
      updatedAt: new Date().toISOString(),
    };
    demoStore.inquiries[idx] = updated;

    demoStore.appendAudit({
      eventType: 'INQUIRY_UPDATED',
      actorUid: req.actor!.uid,
      actorName: req.actor!.fullName,
      actorRole: req.actor!.role,
      relatedRecordId: updated.id,
      relatedRecordType: 'IncidentInquiry',
      accessPurpose: updated.legalAuthNumber,
      description: `${updated.incidentRef} sörovi yangilandi (Holat: ${updated.status}).`,
    });

    res.json({ item: updated });
  },
);

app.post(
  '/api/inquiries/:id/reviews',
  requireAuth,
  requireRole(['LAW_ENFORCEMENT', 'SUPER_ADMIN']),
  (req: AuthedRequest, res) => {
    const schema = z.object({
      decision: z.enum([
        'APPROVED_FOR_CLOSURE',
        'REQUEST_ADDITIONAL_INFO',
        'CONFIRMED_MATCH_DEMO',
        'NO_MATCH_DEMO',
        'NOTE_ONLY',
      ]),
      notes: z.string().trim().min(3).max(1200),
      nextStatus: z
        .enum(['NEW', 'UNDER_REVIEW', 'WAITING_FOR_INFORMATION', 'COMPLETED', 'CLOSED'])
        .optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Qaror va izoh maydonlarini töğri kiriting.' });
      return;
    }

    const inquiry = demoStore.inquiries.find((i) => i.id === req.params.id);
    if (!inquiry) {
      res.status(404).json({ error: 'Hodisa sörovi topilmadi.' });
      return;
    }

    const now = new Date().toISOString();
    const review = {
      id: `rev-${crypto.randomUUID().slice(0, 8)}`,
      inquiryId: inquiry.id,
      reviewerUid: req.actor!.uid,
      reviewerName: req.actor!.fullName,
      decision: parsed.data.decision as InquiryReviewDecision,
      notes: parsed.data.notes,
      createdAt: now,
    };

    inquiry.reviews.unshift(review);
    if (parsed.data.nextStatus) {
      inquiry.status = parsed.data.nextStatus as InquiryStatus;
    }
    inquiry.updatedAt = now;

    demoStore.appendAudit({
      eventType: 'INQUIRY_REVIEW_ADDED',
      actorUid: req.actor!.uid,
      actorName: req.actor!.fullName,
      actorRole: req.actor!.role,
      relatedRecordId: inquiry.id,
      relatedRecordType: 'IncidentInquiry',
      accessPurpose: inquiry.legalAuthNumber,
      description: `${inquiry.incidentRef} sörovi böyiça inspektor qarori qöşildi (${review.decision}).`,
    });

    res.status(201).json({ review, item: inquiry });
  },
);

app.get(
  '/api/le/reviews',
  requireAuth,
  requireRole(['LAW_ENFORCEMENT', 'SUPER_ADMIN', 'AUDITOR']),
  (req: AuthedRequest, res) => {
    const inquiryReviews = demoStore.inquiries.flatMap((inq) => {
      if (
        req.actor!.role === 'LAW_ENFORCEMENT' &&
        inq.assignedOfficerUid !== req.actor!.uid &&
        inq.createdByUid !== req.actor!.uid
      ) {
        return [];
      }
      return inq.reviews.map((r) => ({
        ...r,
        incidentRef: inq.incidentRef,
        legalAuthNumber: inq.legalAuthNumber,
        inquiryStatus: inq.status,
      }));
    });

    const faceReviews = demoStore.demoFaceAnalyses.filter((f) => {
      if (req.actor!.role === 'LAW_ENFORCEMENT') {
        return f.analyzedByUid === req.actor!.uid || Boolean(f.reviewDecision);
      }
      return true;
    });

    res.json({ inquiryReviews, faceReviews });
  },
);

// ---------------- LAW ENFORCEMENT: LAWFUL REGISTRY LOOKUP ----------------
app.post(
  '/api/le/student-lookup',
  requireAuth,
  requireRole(['LAW_ENFORCEMENT', 'SUPER_ADMIN']),
  (req: AuthedRequest, res) => {
    const schema = z.object({
      query: z.string().trim().min(2).max(120),
      legalAuthNumber: z.string().trim().min(3).max(80),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Qidiruv matni (kamida 2 belgi) va huquqiy asos raqami kiritilişi şart.',
      });
      return;
    }

    const q = parsed.data.query.toLowerCase();
    const matches = demoStore.students
      .filter((s) => s.status !== 'ARCHIVED')
      .filter(
        (s) =>
          s.fullName.toLowerCase().includes(q) ||
          s.studentCode.toLowerCase().includes(q) ||
          s.className.toLowerCase().includes(q) ||
          (s.homeAddress || '').toLowerCase().includes(q) ||
          (s.birthCertificate?.seriesNumber || '').toLowerCase().includes(q),
      )
      .slice(0, 12)
      .map((s) => ({
        id: s.id,
        studentCode: s.studentCode,
        fullName: s.fullName,
        dateOfBirth: s.dateOfBirth,
        className: s.className,
        institutionId: s.institutionId,
        institutionName: s.institutionName,
        homeAddress: s.homeAddress || s.birthCertificate?.homeAddress,
        guardianContact: s.guardianContact,
        birthCertificate: s.birthCertificate
          ? {
              ...s.birthCertificate,
              homeAddress: s.birthCertificate.homeAddress || s.homeAddress,
            }
          : undefined,
        status: s.status,
        photoUrl: s.photoUrl,
        registeredMessage: 'Ta’lim muassasasi bazasida mavjud (Qöşilgan)',
      }));

    demoStore.appendAudit({
      eventType: 'LE_REGISTRY_LOOKUP',
      actorUid: req.actor!.uid,
      actorName: req.actor!.fullName,
      actorRole: req.actor!.role,
      accessPurpose: `${parsed.data.legalAuthNumber} — Qidiruv: ${parsed.data.query}`,
      description: `Huquq-tartibot qidiruvi (${parsed.data.legalAuthNumber}): "${parsed.data.query}" böyiça ${matches.length} ta yozuv topildi.`,
    });

    res.json({
      found: matches.length > 0,
      count: matches.length,
      items: matches,
    });
  },
);

// ---------------- LAW ENFORCEMENT REGISTRY, CERTIFICATES & DECISIONS ----------------
app.get(
  '/api/le/children',
  requireAuth,
  requireRole(['SUPER_ADMIN']),
  (req, res) => {
    const search = String(req.query.q || '').trim().toLowerCase();
    const items = demoStore.students
      .filter((s) => s.status !== 'ARCHIVED')
      .filter((s) => {
        if (!search) return true;
        return (
          s.fullName.toLowerCase().includes(search) ||
          s.studentCode.toLowerCase().includes(search) ||
          s.className.toLowerCase().includes(search) ||
          s.institutionName.toLowerCase().includes(search) ||
          (s.birthCertificate?.seriesNumber || '').toLowerCase().includes(search) ||
          (s.birthCertificate?.birthPlace || '').toLowerCase().includes(search)
        );
      });
    res.json({ items });
  },
);

app.get(
  '/api/le/certificates',
  requireAuth,
  requireRole(['SUPER_ADMIN']),
  (req, res) => {
    const search = String(req.query.q || '').trim().toLowerCase();
    const items = demoStore.students
      .filter((s) => s.status !== 'ARCHIVED' && s.birthCertificate)
      .filter((s) => {
        if (!search) return true;
        const bc = s.birthCertificate!;
        return (
          bc.seriesNumber.toLowerCase().includes(search) ||
          bc.fullName.toLowerCase().includes(search) ||
          bc.birthPlace.toLowerCase().includes(search) ||
          bc.fhdYoOffice.toLowerCase().includes(search) ||
          s.studentCode.toLowerCase().includes(search) ||
          s.fullName.toLowerCase().includes(search)
        );
      })
      .map((s) => ({
        studentId: s.id,
        studentCode: s.studentCode,
        fullName: s.fullName,
        className: s.className,
        institutionName: s.institutionName,
        photoUrl: s.photoUrl,
        guardianContact: s.guardianContact,
        birthCertificate: s.birthCertificate!,
      }));
    res.json({ items });
  },
);

app.get(
  '/api/le/decisions',
  requireAuth,
  requireRole(['LAW_ENFORCEMENT', 'SUPER_ADMIN']),
  (req, res) => {
    const decisionType = String(req.query.type || '').trim();
    const status = String(req.query.status || '').trim();
    const search = String(req.query.q || '').trim().toLowerCase();
    const items = demoStore.decisions.filter((d) => {
      if (decisionType && decisionType !== 'ALL' && d.decisionType !== decisionType) return false;
      if (status && status !== 'ALL' && d.status !== status) return false;
      if (search) {
        return (
          d.decisionRef.toLowerCase().includes(search) ||
          d.fullName.toLowerCase().includes(search) ||
          d.studentCode.toLowerCase().includes(search) ||
          d.legalBasis.toLowerCase().includes(search) ||
          d.summary.toLowerCase().includes(search)
        );
      }
      return true;
    });
    res.json({ items });
  },
);

const createDecisionSchema = z.object({
  studentId: z.string().trim().min(1).max(128),
  decisionType: z.enum([
    'MISSING_SEARCH',
    'CASE_OPENING',
    'GUARDIAN_NOTIFY',
    'PROTECTION_REFERRAL',
    'ADDITIONAL_CHECK',
  ]),
  legalBasis: z.string().trim().min(3).max(80),
  summary: z.string().trim().min(5).max(1500),
  analysisId: z.string().trim().max(128).optional(),
});

app.post(
  '/api/le/decisions',
  requireAuth,
  requireRole(['LAW_ENFORCEMENT', 'SUPER_ADMIN']),
  (req: AuthedRequest, res) => {
    const parsed = createDecisionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Qaror maydonlarini töliq töldiring (asos raqami va mazmun majburiy).' });
      return;
    }

    const student = demoStore.students.find((s) => s.id === parsed.data.studentId);
    if (!student) {
      res.status(404).json({ error: 'Tanlangan şaxs bazada topilmadi.' });
      return;
    }

    const now = new Date().toISOString();
    const record: OfficerDecisionRecord = {
      id: `dec-${crypto.randomUUID().slice(0, 8)}`,
      decisionRef: `QAR-2026-${String(Math.floor(1000 + Math.random() * 9000))}`,
      studentId: student.id,
      studentCode: student.studentCode,
      fullName: student.fullName,
      institutionName: student.institutionName,
      photoUrl: student.photoUrl,
      decisionType: parsed.data.decisionType as OfficerDecisionType,
      legalBasis: parsed.data.legalBasis.toUpperCase(),
      summary: parsed.data.summary,
      status: 'OPEN',
      analysisId: parsed.data.analysisId,
      createdByUid: req.actor!.uid,
      createdByName: req.actor!.fullName,
      createdAt: now,
      updatedAt: now,
    };

    demoStore.decisions.unshift(record);
    demoStore.appendAudit({
      eventType: 'OFFICER_DECISION_CREATED',
      actorUid: req.actor!.uid,
      actorName: req.actor!.fullName,
      actorRole: req.actor!.role,
      relatedRecordId: record.id,
      relatedRecordType: 'OfficerDecision',
      accessPurpose: record.legalBasis,
      description: `${record.decisionRef}: ${student.fullName} (${student.studentCode}) böyiça qaror çiqarildi (${record.decisionType}).`,
    });

    res.status(201).json({ item: record });
  },
);

app.patch(
  '/api/le/decisions/:id',
  requireAuth,
  requireRole(['LAW_ENFORCEMENT', 'SUPER_ADMIN']),
  (req: AuthedRequest, res) => {
    const schema = z.object({
      status: z.enum(['OPEN', 'IN_PROGRESS', 'COMPLETED', 'CLOSED']).optional(),
      summary: z.string().trim().min(3).max(1500).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Yangilaş parametrlari notöğri.' });
      return;
    }

    const idx = demoStore.decisions.findIndex((d) => d.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Qaror yozuvi topilmadi.' });
      return;
    }

    const existing = demoStore.decisions[idx];
    const updated: OfficerDecisionRecord = {
      ...existing,
      status: (parsed.data.status ?? existing.status) as OfficerDecisionStatus,
      summary: parsed.data.summary ?? existing.summary,
      updatedAt: new Date().toISOString(),
    };
    demoStore.decisions[idx] = updated;

    demoStore.appendAudit({
      eventType: 'OFFICER_DECISION_UPDATED',
      actorUid: req.actor!.uid,
      actorName: req.actor!.fullName,
      actorRole: req.actor!.role,
      relatedRecordId: updated.id,
      relatedRecordType: 'OfficerDecision',
      accessPurpose: updated.legalBasis,
      description: `${updated.decisionRef} holati ${existing.status} -> ${updated.status} ga yangilandi.`,
    });

    res.json({ item: updated });
  },
);

// ---------------- DEMO FACE ANALYSIS SIMULATION ----------------
function getStudentPhotoAsset(
  student: StudentProfile,
): { mimeType: string; buffer: Buffer; sha256: string; fullSha256?: string } | null {
  try {
    if (student.photoDocId) {
      const blob = demoStore.getBlob(student.photoDocId);
      if (blob?.buffer) {
        return {
          mimeType: blob.mimeType,
          buffer: blob.buffer,
          sha256: crypto.createHash('sha256').update(blob.buffer).digest('hex'),
        };
      }
    }
    if (student.photoUrl?.startsWith('/src/assets/images/')) {
      const rel = student.photoUrl.slice(1);
      const fullPath = path.resolve(process.cwd(), rel);
      const baseName = path.basename(fullPath);
      const thumbPath = path.resolve(process.cwd(), 'src/assets/images/thumbs', baseName);

      // Prefer compact 360px JPEG thumbnail for ultra-fast AI Vision upload & inference
      if (fs.existsSync(thumbPath)) {
        const thumbBuf = fs.readFileSync(thumbPath);
        const fullSha256 = fs.existsSync(fullPath)
          ? crypto.createHash('sha256').update(fs.readFileSync(fullPath)).digest('hex')
          : undefined;
        return {
          mimeType: 'image/jpeg',
          buffer: thumbBuf,
          sha256: crypto.createHash('sha256').update(thumbBuf).digest('hex'),
          fullSha256,
        };
      }

      if (fs.existsSync(fullPath)) {
        const buffer = fs.readFileSync(fullPath);
        const ext = path.extname(fullPath).toLowerCase();
        const mimeType =
          ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
        return {
          mimeType,
          buffer,
          sha256: crypto.createHash('sha256').update(buffer).digest('hex'),
        };
      }
    }
  } catch {
    // Ignore read issues
  }
  return null;
}

function buildDynamicDemoDataset(): DemoFaceCandidate[] {
  const activeStudents = demoStore.students.filter(
    (s) => s.status !== 'ARCHIVED' && Boolean(s.photoUrl || s.photoDocId),
  );
  if (activeStudents.length === 0) {
    return DEMO_FACE_COLLECTION;
  }
  const seenPhotos = new Set<string>();
  const uniqueList: DemoFaceCandidate[] = [];
  for (const s of activeStudents) {
    const key = s.photoDocId ? `doc:${s.photoDocId}` : `url:${s.photoUrl}`;
    if (seenPhotos.has(key)) continue;
    seenPhotos.add(key);
    uniqueList.push({
      candidateId: s.id,
      studentCode: s.studentCode,
      fullName: s.fullName,
      dateOfBirth: s.dateOfBirth,
      homeAddress: s.homeAddress || s.birthCertificate?.homeAddress,
      guardianContact: s.guardianContact,
      institutionId: s.institutionId,
      institutionName: s.institutionName,
      className: s.className,
      portraitUrl: s.photoUrl || '',
      birthCertificate: s.birthCertificate
        ? {
            ...s.birthCertificate,
            homeAddress: s.birthCertificate.homeAddress || s.homeAddress,
          }
        : undefined,
      simulatedConfidence: 0,
      matchLabel: 'Ta’lim muassasasi demo yozuvi (Fiktiv)',
      notes: s.notes || 'Ta’lim muassasasi tomonidan kiritilgan fiktiv demo profil.',
    });
  }
  return uniqueList;
}

const demoFaceVisionCache = new Map<
  string,
  { analysisSummary: string; candidates: DemoFaceCandidate[] }
>();

app.get('/api/health', (_req, res) => {
  const totalActive = demoStore.students.filter((s) => s.status !== 'ARCHIVED').length;
  res.json({
    status: 'ok',
    records: totalActive,
    uniquePortraits: buildDynamicDemoDataset().length,
    aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim() && process.env.GEMINI_API_KEY.trim() !== 'MY_GEMINI_API_KEY'),
  });
});

app.get(
  '/api/demo-face-analysis',
  requireAuth,
  requireRole(['LAW_ENFORCEMENT', 'SUPER_ADMIN', 'AUDITOR']),
  (req: AuthedRequest, res) => {
    const totalActive = demoStore.students.filter((s) => s.status !== 'ARCHIVED').length;
    const fullDataset = buildDynamicDemoDataset();
    const canListDataset = req.actor?.role === 'SUPER_ADMIN';
    res.json({
      isDemo: true,
      disclaimer: DEMO_FACE_DISCLAIMER,
      datasetCount: totalActive,
      photoCount: fullDataset.length,
      dataset: canListDataset ? fullDataset : [],
      history: demoStore.demoFaceAnalyses,
    });
  },
);

app.post(
  '/api/demo-face-analysis',
  aiLimiter,
  requireAuth,
  requireRole(['LAW_ENFORCEMENT', 'SUPER_ADMIN']),
  async (req: AuthedRequest, res) => {
    const schema = z.object({
      fileName: z.string().trim().min(1).max(200),
      mimeType: z.string().trim().min(3).max(100),
      base64Data: z.string().min(4),
      inquiryId: z.string().trim().max(128).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Sinov tasviri ma’lumotlari notöğri.' });
      return;
    }

    const { fileName, mimeType, base64Data, inquiryId } = parsed.data;
    const normalizedMime = normalizeMimeType(mimeType);
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(normalizedMime)) {
      res.status(400).json({ error: 'Faqat JPG, JPEG, PNG yoki WebP formatidagi sun’iy test tasviri yuklang.' });
      return;
    }

    const buffer = Buffer.from(base64Data, 'base64');
    const maxBytes = Math.min(MAX_FILE_BYTES, demoStore.settings.maxUploadSizeMb * 1024 * 1024);
    if (buffer.byteLength === 0 || buffer.byteLength > maxBytes) {
      res.status(400).json({ error: `Tasvir hajmi ${demoStore.settings.maxUploadSizeMb} MB dan oşmasligi kerak.` });
      return;
    }

    const sigCheck = validateFileSignature(normalizedMime, buffer);
    if (!sigCheck.valid) {
      res.status(400).json({ error: sigCheck.reason || 'Tasvir fayl imzosi haqiqiy emas.' });
      return;
    }

    const digest = crypto.createHash('sha256').update(buffer).digest();
    const uploadedHex = digest.toString('hex');

    const activeStudents = demoStore.students.filter(
      (s) => s.status !== 'ARCHIVED' && Boolean(s.photoUrl || s.photoDocId),
    );
    const dynamicPool = buildDynamicDemoDataset();
    const datasetSignature = dynamicPool
      .map((c) => `${c.candidateId}:${c.portraitUrl}`)
      .join('|');
    const cacheKey = `${uploadedHex}:${crypto.createHash('sha1').update(datasetSignature).digest('hex')}`;

    // 1. Check exact byte hash match first (strictly 1-to-1 per unique portrait)
    const exactMatchedIds = new Set<string>();
    const seenHashes = new Set<string>();
    const assetInputs: Array<{
      candidateId: string;
      fullName: string;
      studentCode: string;
      mimeType: string;
      base64Data: string;
    }> = [];

    for (const st of activeStudents) {
      const asset = getStudentPhotoAsset(st);
      if (!asset) continue;
      if (seenHashes.has(asset.sha256)) continue;
      seenHashes.add(asset.sha256);

      if (asset.sha256 === uploadedHex || (asset.fullSha256 && asset.fullSha256 === uploadedHex)) {
        exactMatchedIds.add(st.id);
      }
      if (assetInputs.length < 24 && asset.buffer.byteLength <= 2 * 1024 * 1024) {
        assetInputs.push({
          candidateId: st.id,
          fullName: st.fullName,
          studentCode: st.studentCode,
          mimeType: asset.mimeType,
          base64Data: asset.buffer.toString('base64'),
        });
      }
    }

    let analysisMethod: DemoFaceAnalysisResult['analysisMethod'] = 'DEMO_FALLBACK';
    let analysisSummary = 'Sun’iy namuna töplami böyiça demo soliştiriş bajarildi.';
    let candidates: DemoFaceCandidate[] = [];

    if (exactMatchedIds.size > 0) {
      analysisMethod = 'EXACT_HASH';
      analysisSummary = 'Yuklangan tasvir ta’lim muassasasi bazasidagi saqlangan surat bilan töliq mos keldi.';
      const exactCandidates: DemoFaceCandidate[] = dynamicPool
        .filter((c) => exactMatchedIds.has(c.candidateId))
        .slice(0, 1)
        .map((c) => ({
          ...c,
          simulatedConfidence: 98,
          matchLabel: 'Bazada mavjud — Yuklangan sun’iy tasvir bilan mos namuna (Demo)',
          comparisonNote: 'Saqlangan asl fayl va yuklangan tasvir töliq mos keldi.',
          isExactDemoAssetMatch: true,
        }));

      const remainingPool = dynamicPool.filter((c) => !exactMatchedIds.has(c.candidateId));
      const others: DemoFaceCandidate[] = remainingPool.slice(0, 3).map((entry, i) => ({
        ...entry,
        simulatedConfidence: 18 + (digest[(i + 2) % digest.length] % 18),
        matchLabel: 'Qöşimça taqqoslangan namuna (Demo)',
        isExactDemoAssetMatch: false,
      }));
      candidates = [...exactCandidates, ...others];
    } else if (demoFaceVisionCache.has(cacheKey)) {
      const cached = demoFaceVisionCache.get(cacheKey)!;
      analysisMethod = 'GEMINI_INVARIANT_VISION';
      analysisSummary = cached.analysisSummary;
      candidates = cached.candidates;
    } else {
      // 2. Run condition-invariant Gemini multimodal visual comparison (strictly 1-to-1 unique portraits)
      let visionResult;
      try {
        visionResult = await compareDemoPortraitsWithGemini({
          queryMimeType: normalizedMime,
          queryBase64: base64Data,
          candidates: assetInputs,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'AI xizmati vaqtinça band.';
        res.status(503).json({
          error: `Sun’iy intellekt tasvir tahlilini bajarişda xatolik: ${msg}`,
        });
        return;
      }

      if (visionResult && visionResult.matches.length > 0) {
        analysisMethod = 'GEMINI_INVARIANT_VISION';
        analysisSummary = visionResult.querySummary;
        const poolMap = new Map(dynamicPool.map((c) => [c.candidateId, c]));
        const seenStudentIds = new Set<string>();
        const uniqueMatches = visionResult.matches
          .filter((m) => {
            if (!poolMap.has(m.candidateId) || seenStudentIds.has(m.candidateId)) return false;
            seenStudentIds.add(m.candidateId);
            return true;
          })
          .sort((a, b) => b.similarityScore - a.similarityScore)
          .slice(0, 4);

        candidates = uniqueMatches.map((m, idx) => {
          const base = poolMap.get(m.candidateId)!;
          const isMatched = m.isSamePerson && m.similarityScore >= 75;
          return {
            ...base,
            simulatedConfidence: m.similarityScore,
            matchLabel: isMatched
              ? 'Bazada mavjud — AI köp şaroitli qiyoslaşda mos keldi (Demo)'
              : idx === 0
                ? 'Moslik topilmadi — eng yaqin öxşaş jihatlar (AI)'
                : 'Moslik topilmadi (AI)',
            comparisonNote: m.conditionNote,
            isExactDemoAssetMatch: isMatched,
          };
        });

        if (demoFaceVisionCache.size >= 40) {
          const oldestKey = demoFaceVisionCache.keys().next().value;
          if (oldestKey) demoFaceVisionCache.delete(oldestKey);
        }
        demoFaceVisionCache.set(cacheKey, { analysisSummary, candidates });
      } else {
        analysisMethod = 'DEMO_FALLBACK';
        analysisSummary =
          'GEMINI_API_KEY sozlanmaganligi sababli sun’iy intellekt qiyoslaş işga tuşmadi.';
        candidates = dynamicPool.slice(0, 3).map((entry) => ({
          ...entry,
          simulatedConfidence: 0,
          matchLabel: 'AI ulanmagan (Qölda tekşiriş talab etiladi)',
          comparisonNote: 'Haqiqiy AI tasvir tahlili uçun server muhitida GEMINI_API_KEY talab qilinadi.',
          isExactDemoAssetMatch: false,
        }));
      }
    }

    const result: DemoFaceAnalysisResult = {
      id: `dfa-${crypto.randomUUID().slice(0, 8)}`,
      fileName: path.basename(fileName).replace(/[^a-zA-Z0-9._\-\s]/g, '_'),
      mimeType: normalizedMime,
      inquiryId: inquiryId || undefined,
      isDemo: true,
      disclaimer: DEMO_FACE_DISCLAIMER,
      analysisMethod,
      analysisSummary,
      candidates,
      analyzedByUid: req.actor!.uid,
      analyzedByName: req.actor!.fullName,
      createdAt: new Date().toISOString(),
    };

    demoStore.demoFaceAnalyses.unshift(result);
    demoStore.appendAudit({
      eventType: 'DEMO_FACE_ANALYSIS_RUN',
      actorUid: req.actor!.uid,
      actorName: req.actor!.fullName,
      actorRole: req.actor!.role,
      relatedRecordId: result.id,
      relatedRecordType: 'DemoFaceAnalysis',
      accessPurpose: inquiryId ? `Sörov ${inquiryId} uçun sun’iy test tahlili` : 'Demo simulyatsiya rejimi',
      description: `${result.fileName} tasviri böyiça demo qiyoslaş bajarildi (${analysisMethod}).`,
    });

    res.status(201).json({ result });
  },
);

app.patch(
  '/api/demo-face-analysis/:id/decision',
  requireAuth,
  requireRole(['LAW_ENFORCEMENT', 'SUPER_ADMIN']),
  (req: AuthedRequest, res) => {
    const schema = z.object({
      reviewDecision: z.enum(['ACCEPT_FOR_INQUIRY', 'FLAG_FOR_REVIEW', 'NO_MATCH_CONFIRMED']),
      reviewNote: z.string().trim().max(800).optional(),
      inquiryId: z.string().trim().max(128).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Qaror parametrlari notöğri.' });
      return;
    }

    const idx = demoStore.demoFaceAnalyses.findIndex((f) => f.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Demo tahlil yozuvi topilmadi.' });
      return;
    }

    const now = new Date().toISOString();
    const updated: DemoFaceAnalysisResult = {
      ...demoStore.demoFaceAnalyses[idx],
      reviewDecision: parsed.data.reviewDecision,
      reviewNote: parsed.data.reviewNote,
      inquiryId: parsed.data.inquiryId ?? demoStore.demoFaceAnalyses[idx].inquiryId,
      reviewedByUid: req.actor!.uid,
      reviewedByName: req.actor!.fullName,
      reviewedAt: now,
    };
    demoStore.demoFaceAnalyses[idx] = updated;

    demoStore.appendAudit({
      eventType: 'DEMO_FACE_REVIEW_DECIDED',
      actorUid: req.actor!.uid,
      actorName: req.actor!.fullName,
      actorRole: req.actor!.role,
      relatedRecordId: updated.id,
      relatedRecordType: 'DemoFaceAnalysis',
      description: `Demo tasvir tahlili (${updated.id}) böyiça qölda qaror saqlandi: ${updated.reviewDecision}.`,
    });

    res.json({ result: updated });
  },
);

// ---------------- AUDIT LOGS ----------------
app.get('/api/audit-logs', requireAuth, requireRole(['SUPER_ADMIN', 'AUDITOR']), (req, res) => {
  const eventType = String(req.query.eventType || '').trim();
  const search = String(req.query.q || '').trim().toLowerCase();
  const items = demoStore.auditLogs.filter((log) => {
    if (eventType && eventType !== 'ALL' && log.eventType !== eventType) return false;
    if (search) {
      return (
        log.description.toLowerCase().includes(search) ||
        log.actorName.toLowerCase().includes(search) ||
        log.eventType.toLowerCase().includes(search) ||
        (log.accessPurpose || '').toLowerCase().includes(search) ||
        (log.relatedRecordId || '').toLowerCase().includes(search)
      );
    }
    return true;
  });
  res.json({ items });
});

app.post('/api/audit-logs/export', requireAuth, requireRole(['SUPER_ADMIN', 'AUDITOR']), (req: AuthedRequest, res) => {
  const format = req.body?.format === 'JSON' ? 'JSON' : req.body?.format === 'PDF' ? 'PDF' : 'CSV';
  demoStore.appendAudit({
    eventType: 'AUDIT_LOG_EXPORTED',
    actorUid: req.actor!.uid,
    actorName: req.actor!.fullName,
    actorRole: req.actor!.role,
    relatedRecordType: 'AuditLog',
    description: `Audit jurnallari ${format} formatida eksport qilindi.`,
  });

  if (format === 'PDF') {
    res.json({
      ok: true,
      format: 'PDF',
      exportedAt: new Date().toISOString(),
    });
    return;
  }

  if (format === 'JSON') {
    res.json({
      exportedAt: new Date().toISOString(),
      isDemo: true,
      items: demoStore.auditLogs,
    });
    return;
  }

  const header = 'ID,EventType,ActorName,ActorRole,RelatedRecordId,AccessPurpose,Description,CreatedAt\n';
  const rows = demoStore.auditLogs
    .map(
      (l) =>
        `"${l.id}","${l.eventType}","${l.actorName.replace(/"/g, '""')}","${l.actorRole}","${l.relatedRecordId || ''}","${(l.accessPurpose || '').replace(/"/g, '""')}","${l.description.replace(/"/g, '""')}","${l.createdAt}"`,
    )
    .join('\n');

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="qalqon-kids-audit-jurnali.csv"');
  res.send(header + rows);
});

// ---------------- USERS & SETTINGS (SUPER_ADMIN) ----------------
app.get('/api/users', requireAuth, requireRole(['SUPER_ADMIN', 'OFFICER', 'LAW_ENFORCEMENT']), (_req, res) => {
  res.json({ items: demoStore.getUsers() });
});

app.post('/api/users', requireAuth, requireRole(['SUPER_ADMIN']), (req: AuthedRequest, res) => {
  const schema = z.object({
    fullName: z.string().trim().min(2).max(120),
    email: z.string().trim().email().max(180),
    role: z.enum(['EDUCATION_ADMIN', 'LAW_ENFORCEMENT', 'SUPER_ADMIN', 'AUDITOR', 'OFFICER']),
    institutionId: z.string().trim().max(64).optional(),
    department: z.string().trim().min(2).max(120),
    permitNumber: z.string().trim().max(40).optional(),
    twoFactorEnabled: z.boolean().optional().default(false),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Foydalanuvçi maydonlari notöğri.' });
    return;
  }

  try {
    const created = demoStore.createUser(parsed.data);
    demoStore.appendAudit({
      eventType: 'USER_CREATED',
      actorUid: req.actor!.uid,
      actorName: req.actor!.fullName,
      actorRole: req.actor!.role,
      relatedRecordId: created.uid,
      relatedRecordType: 'User',
      description: `Yangi foydalanuvçi qöşildi: ${created.fullName} (${created.role}).`,
    });
    res.status(201).json({ item: created });
  } catch (err) {
    res.status(409).json({ error: err instanceof Error ? err.message : 'Xatolik yuz berdi.' });
  }
});

app.patch('/api/users/:id', requireAuth, requireRole(['SUPER_ADMIN']), (req: AuthedRequest, res) => {
  const schema = z.object({
    role: z.enum(['EDUCATION_ADMIN', 'LAW_ENFORCEMENT', 'SUPER_ADMIN', 'AUDITOR', 'OFFICER']).optional(),
    institutionId: z.string().trim().max(64).optional(),
    status: z.enum(['ACTIVE', 'SUSPENDED', 'PENDING']).optional(),
    department: z.string().trim().min(2).max(120).optional(),
    permitNumber: z.string().trim().max(40).optional(),
    twoFactorEnabled: z.boolean().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Foydalanuvçi yangilaş parametrlari notöğri.' });
    return;
  }

  try {
    const updated = demoStore.updateUser(req.params.id, parsed.data);
    if (!updated) {
      res.status(404).json({ error: 'Foydalanuvçi topilmadi.' });
      return;
    }

    demoStore.appendAudit({
      eventType: 'USER_PERMISSION_CHANGED',
      actorUid: req.actor!.uid,
      actorName: req.actor!.fullName,
      actorRole: req.actor!.role,
      relatedRecordId: updated.uid,
      relatedRecordType: 'User',
      description: `${updated.fullName} hisobi yangilandi (${updated.role} / ${updated.status}).`,
    });

    res.json({ item: updated });
  } catch (err) {
    res.status(403).json({ error: err instanceof Error ? err.message : 'Yangilaş rad etildi.' });
  }
});

app.get('/api/admin/permits', requireAuth, requireRole(['SUPER_ADMIN']), (_req, res) => {
  res.json({ items: demoStore.officerPermits });
});

app.post('/api/admin/permits', requireAuth, requireRole(['SUPER_ADMIN']), (req: AuthedRequest, res) => {
  const schema = z.object({
    role: z.enum(['LAW_ENFORCEMENT', 'AUDITOR', 'OFFICER']),
    institutionId: z.string().trim().min(2).max(64),
    department: z.string().trim().min(2).max(140),
    permitNumber: z.string().trim().max(40).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Ruxsatnoma ma’lumotlari notöğri.' });
    return;
  }

  const code =
    parsed.data.permitNumber?.trim().toUpperCase() ||
    `RUX-2026-${String(Math.floor(1000 + Math.random() * 8999))}`;
  if (demoStore.findPermit(code)) {
    res.status(409).json({ error: 'Bu ruxsatnoma raqami allaqaçon mavjud.' });
    return;
  }

  const permit = {
    id: `perm-${crypto.randomUUID().slice(0, 8)}`,
    permitNumber: code,
    role: parsed.data.role,
    institutionId: parsed.data.institutionId,
    department: parsed.data.department,
    status: 'ACTIVE' as const,
    createdAt: new Date().toISOString(),
  };
  demoStore.officerPermits.unshift(permit);
  demoStore.appendAudit({
    eventType: 'PERMIT_ISSUED',
    actorUid: req.actor!.uid,
    actorName: req.actor!.fullName,
    actorRole: req.actor!.role,
    relatedRecordId: permit.id,
    relatedRecordType: 'OfficerPermit',
    accessPurpose: permit.permitNumber,
    description: `Yangi xodim ruxsatnomasi yaratildi: ${permit.permitNumber} (${permit.role}).`,
  });

  res.status(201).json({ item: permit });
});

app.patch('/api/admin/permits/:id', requireAuth, requireRole(['SUPER_ADMIN']), (req: AuthedRequest, res) => {
  const schema = z.object({
    status: z.enum(['ACTIVE', 'REVOKED']),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Ruxsatnoma holati notöğri.' });
    return;
  }

  const permit = demoStore.officerPermits.find((p) => p.id === req.params.id);
  if (!permit) {
    res.status(404).json({ error: 'Ruxsatnoma topilmadi.' });
    return;
  }

  permit.status = parsed.data.status;
  demoStore.appendAudit({
    eventType: 'PERMIT_STATUS_CHANGED',
    actorUid: req.actor!.uid,
    actorName: req.actor!.fullName,
    actorRole: req.actor!.role,
    relatedRecordId: permit.id,
    relatedRecordType: 'OfficerPermit',
    accessPurpose: permit.permitNumber,
    description: `${permit.permitNumber} ruxsatnomasi holati özgartirildi: ${permit.status}.`,
  });

  res.json({ item: permit });
});

app.get('/api/settings', requireAuth, (_req, res) => {
  res.json({ settings: demoStore.settings });
});

app.patch('/api/settings', requireAuth, requireRole(['SUPER_ADMIN']), (req: AuthedRequest, res) => {
  const schema = z.object({
    retentionDays: z.number().int().min(30).max(3650).optional(),
    maxUploadSizeMb: z.number().int().min(1).max(25).optional(),
    requireTwoFactorForAdmins: z.boolean().optional(),
    requireLegalAuthRef: z.boolean().optional(),
    sessionTimeoutMinutes: z.number().int().min(5).max(480).optional(),
    privacyNoticeText: z.string().trim().min(10).max(1000).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Sozlamalar qiymatlari ruxsat etilgan çegarada emas.' });
    return;
  }

  demoStore.settings = {
    ...demoStore.settings,
    ...parsed.data,
    updatedByUid: req.actor!.uid,
    updatedAt: new Date().toISOString(),
  };

  demoStore.appendAudit({
    eventType: 'SETTINGS_UPDATED',
    actorUid: req.actor!.uid,
    actorName: req.actor!.fullName,
    actorRole: req.actor!.role,
    relatedRecordId: 'global',
    relatedRecordType: 'SystemSettings',
    description: 'Tizim xavfsizlik va saqlaş muddati sozlamalari yangilandi.',
  });

  res.json({ settings: demoStore.settings });
});

// ---------------- REPORTS & DASHBOARD SUMMARY ----------------
app.get('/api/reports/summary', requireAuth, (req: AuthedRequest, res) => {
  const verifications = demoStore.verifications;
  const documents = demoStore.documents;
  const cases = demoStore.cases;
  const actorUser = demoStore.getUserByUid(req.actor!.uid);

  const visibleStudents =
    req.actor!.role === 'EDUCATION_ADMIN'
      ? demoStore.students.filter((s) => s.institutionId === actorUser?.institutionId)
      : demoStore.students;

  const visibleInquiries =
    req.actor!.role === 'LAW_ENFORCEMENT'
      ? demoStore.inquiries.filter(
          (i) => i.assignedOfficerUid === req.actor!.uid || i.createdByUid === req.actor!.uid,
        )
      : demoStore.inquiries;

  const statusBreakdown = [
    { status: 'PENDING', count: verifications.filter((v) => v.status === 'PENDING').length },
    { status: 'UNDER_REVIEW', count: verifications.filter((v) => v.status === 'UNDER_REVIEW').length },
    { status: 'VERIFIED', count: verifications.filter((v) => v.status === 'VERIFIED').length },
    { status: 'REVIEW_REQUIRED', count: verifications.filter((v) => v.status === 'REVIEW_REQUIRED').length },
    { status: 'UNABLE_TO_VERIFY', count: verifications.filter((v) => v.status === 'UNABLE_TO_VERIFY').length },
  ];

  const inquiryBreakdown = [
    { status: 'NEW', count: visibleInquiries.filter((i) => i.status === 'NEW').length },
    { status: 'UNDER_REVIEW', count: visibleInquiries.filter((i) => i.status === 'UNDER_REVIEW').length },
    {
      status: 'WAITING_FOR_INFORMATION',
      count: visibleInquiries.filter((i) => i.status === 'WAITING_FOR_INFORMATION').length,
    },
    { status: 'COMPLETED', count: visibleInquiries.filter((i) => i.status === 'COMPLETED').length },
    { status: 'CLOSED', count: visibleInquiries.filter((i) => i.status === 'CLOSED').length },
  ];

  const caseBreakdown = [
    { status: 'OPEN', count: cases.filter((c) => c.status === 'OPEN').length },
    { status: 'IN_PROGRESS', count: cases.filter((c) => c.status === 'IN_PROGRESS').length },
    { status: 'WAITING_FOR_REVIEW', count: cases.filter((c) => c.status === 'WAITING_FOR_REVIEW').length },
    { status: 'CLOSED', count: cases.filter((c) => c.status === 'CLOSED').length },
  ];

  const docBreakdown = [
    { status: 'AWAITING_REVIEW', count: documents.filter((d) => d.reviewStatus === 'AWAITING_REVIEW').length },
    { status: 'REVIEWED', count: documents.filter((d) => d.reviewStatus === 'REVIEWED').length },
    { status: 'FLAGGED', count: documents.filter((d) => d.reviewStatus === 'FLAGGED').length },
    { status: 'ARCHIVED', count: documents.filter((d) => d.reviewStatus === 'ARCHIVED').length },
  ];

  const activityByInstitution = demoStore.institutions.map((inst) => ({
    institutionId: inst.id,
    name: inst.name.replace(' (Demo)', ''),
    type: inst.type,
    students: demoStore.students.filter((s) => s.institutionId === inst.id).length,
    inquiries: demoStore.inquiries.filter((i) => i.institutionId === inst.id).length,
    documents: documents.filter((d) => d.institutionId === inst.id).length,
  }));

  const auditMap = new Map<string, number>();
  for (const l of demoStore.auditLogs) {
    auditMap.set(l.eventType, (auditMap.get(l.eventType) || 0) + 1);
  }
  const auditStats = Array.from(auditMap.entries())
    .map(([eventType, count]) => ({ eventType, count }))
    .sort((a, b) => b.count - a.count);

  res.json({
    isDemo: true,
    totals: {
      totalVerifications: verifications.length,
      pendingReviews: verifications.filter((v) =>
        ['PENDING', 'UNDER_REVIEW', 'REVIEW_REQUIRED'].includes(v.status),
      ).length,
      completedReviews: verifications.filter((v) =>
        ['VERIFIED', 'UNABLE_TO_VERIFY'].includes(v.status),
      ).length,
      documentsAwaitingReview: documents.filter((d) => d.reviewStatus === 'AWAITING_REVIEW').length,
      totalCases: cases.length,
      totalDocuments: documents.length,
      totalStudents: visibleStudents.length,
      pendingStudentReviews: visibleStudents.filter((s) => s.status === 'PENDING_REVIEW').length,
      totalInquiries: visibleInquiries.length,
      openInquiries: visibleInquiries.filter((i) => ['NEW', 'UNDER_REVIEW', 'WAITING_FOR_INFORMATION'].includes(i.status)).length,
      completedInquiries: visibleInquiries.filter((i) => ['COMPLETED', 'CLOSED'].includes(i.status)).length,
      totalInstitutions: demoStore.institutions.length,
    },
    statusBreakdown,
    inquiryBreakdown,
    caseBreakdown,
    docBreakdown,
    activityByInstitution,
    auditStats,
    monthlyActivity: MONTHLY_ACTIVITY_SAMPLE,
  });
});

app.post('/api/reports/export', requireAuth, (req: AuthedRequest, res) => {
  const format = req.body?.format === 'JSON' ? 'JSON' : req.body?.format === 'PDF' ? 'PDF' : 'CSV';
  demoStore.appendAudit({
    eventType: 'REPORT_EXPORTED',
    actorUid: req.actor!.uid,
    actorName: req.actor!.fullName,
    actorRole: req.actor!.role,
    relatedRecordType: 'Report',
    description: `Namuna hisoboti ${format} formatida eksport qilindi.`,
  });

  if (format === 'PDF') {
    res.json({
      ok: true,
      format: 'PDF',
      exportedAt: new Date().toISOString(),
    });
    return;
  }

  if (format === 'JSON') {
    res.json({
      exportedAt: new Date().toISOString(),
      isDemo: true,
      institutions: demoStore.institutions,
      inquiries:
        req.actor!.role === 'EDUCATION_ADMIN'
          ? []
          : demoStore.inquiries.map((i) => ({
              id: i.id,
              incidentRef: i.incidentRef,
              legalAuthNumber: i.legalAuthNumber,
              status: i.status,
              incidentDate: i.incidentDate,
            })),
      verifications: demoStore.verifications,
      cases: demoStore.cases,
    });
    return;
  }

  const header = 'Category,Code,TitleOrName,Status,AuthOrInstitution,CreatedAt\n';
  const verRows = demoStore.verifications.map(
    (v) =>
      `"VERIFICATION","${v.referenceCode}","${v.fullName.replace(/"/g, '""')}","${v.status}","${v.legalAuthNumber}","${v.createdAt}"`,
  );
  const inqRows =
    req.actor!.role === 'EDUCATION_ADMIN'
      ? []
      : demoStore.inquiries.map(
          (i) =>
            `"INQUIRY","${i.incidentRef}","${i.purpose.replace(/"/g, '""')}","${i.status}","${i.legalAuthNumber}","${i.createdAt}"`,
        );

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="qalqon-kids-demo-hisobot.csv"');
  res.send(header + [...inqRows, ...verRows].join('\n'));
});

// ---------------- PUBLIC CONTACT FORM ----------------
app.post('/api/contact', authLimiter, (req, res) => {
  const schema = z.object({
    fullName: z.string().trim().min(2).max(120),
    organization: z.string().trim().min(2).max(160),
    email: z.string().trim().email().max(180),
    message: z.string().trim().min(10).max(1500),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Iltimos, barça aloqa maydonlarini töğri töldiring.' });
    return;
  }

  const ticketId = `MSG-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
  demoStore.contactMessages.push({
    id: ticketId,
    ...parsed.data,
    createdAt: new Date().toISOString(),
  });
  demoStore.persist();
  res.status(201).json({
    ok: true,
    ticketId,
    message: 'Murojaatingiz qabul qilindi. Mas’ul jamoa tez orada javob beradi.',
  });
});

// ---------------- VITE / STATIC SERVING ----------------
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const indexPath = path.join(distDir, 'index.html');
    app.use(
      express.static(distDir, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('sw.js') || filePath.endsWith('index.html') || filePath.endsWith('manifest.webmanifest')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      }),
    );
    app.get('*', (_req, res) => {
      if (!fs.existsSync(indexPath)) {
        res.status(503).send('Build not found. Run npm run build first.');
        return;
      }
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(indexPath);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`QALQON KIDS server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
