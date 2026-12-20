import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { hashPassword } from './auth.ts';
import {
  DEMO_USERS,
  INITIAL_ANALYSES,
  INITIAL_AUDIT_LOGS,
  INITIAL_CASES,
  INITIAL_DEMO_FACE_ANALYSES,
  INITIAL_DOCUMENTS,
  INITIAL_INQUIRIES,
  INITIAL_INSTITUTIONS,
  INITIAL_OFFICER_DECISIONS,
  INITIAL_OFFICER_PERMITS,
  INITIAL_ROLE_PERMISSIONS,
  INITIAL_SETTINGS,
  INITIAL_STUDENTS,
  INITIAL_VERIFICATIONS,
} from './seedData.ts';
import type {
  AIAnalysisResult,
  AuditLog,
  CaseRecord,
  DemoFaceAnalysisResult,
  DocumentRecord,
  IncidentInquiry,
  Institution,
  OfficerDecisionRecord,
  OfficerPermit,
  RolePermissionMatrix,
  StaffUser,
  StudentProfile,
  SystemSettings,
  UserRole,
  VerificationRequest,
} from '../types.ts';

interface StoredCredential {
  user: StaffUser;
  passwordHash: string;
}

interface PersistedStateV1 {
  version: number;
  credentials: Array<[string, StoredCredential]>;
  institutions: Institution[];
  officerPermits?: OfficerPermit[];
  rolePermissions: RolePermissionMatrix;
  students: StudentProfile[];
  decisions?: OfficerDecisionRecord[];
  inquiries: IncidentInquiry[];
  demoFaceAnalyses: DemoFaceAnalysisResult[];
  verifications: VerificationRequest[];
  documents: DocumentRecord[];
  cases: CaseRecord[];
  analyses: AIAnalysisResult[];
  auditLogs: AuditLog[];
  settings: SystemSettings;
  contactMessages: Array<{
    id: string;
    fullName: string;
    organization: string;
    email: string;
    message: string;
    createdAt: string;
  }>;
}

// Fictional institutional demo credentials (hashed with per-user scrypt salt)
const DEMO_CREDENTIAL_CODE = 'QalqonDemo2026!';
const DB_DIR = path.resolve(process.cwd(), '.demo-db');
const STATE_FILE = path.join(DB_DIR, 'state.json');
const BLOBS_DIR = path.join(DB_DIR, 'blobs');

/**
 * Relational Demo Database Adapter mirroring /src/db/schema.sql.
 * Persists state + uploaded binary image/document payloads to `.demo-db/`
 * so created profiles, photos, documents, inquiries, and audit records survive
 * server restarts and reloads.
 */
class InstitutionalDemoStore {
  private credentials = new Map<string, StoredCredential>();
  public institutions: Institution[] = structuredClone(INITIAL_INSTITUTIONS);
  public officerPermits: OfficerPermit[] = structuredClone(INITIAL_OFFICER_PERMITS);
  public rolePermissions: RolePermissionMatrix = structuredClone(INITIAL_ROLE_PERMISSIONS);
  public students: StudentProfile[] = structuredClone(INITIAL_STUDENTS);
  public decisions: OfficerDecisionRecord[] = structuredClone(INITIAL_OFFICER_DECISIONS);
  public inquiries: IncidentInquiry[] = structuredClone(INITIAL_INQUIRIES);
  public demoFaceAnalyses: DemoFaceAnalysisResult[] = structuredClone(INITIAL_DEMO_FACE_ANALYSES);
  public verifications: VerificationRequest[] = structuredClone(INITIAL_VERIFICATIONS);
  public documents: DocumentRecord[] = structuredClone(INITIAL_DOCUMENTS);
  public documentPayloads = new Map<string, { mimeType: string; buffer: Buffer }>();
  public cases: CaseRecord[] = structuredClone(INITIAL_CASES);
  public analyses: AIAnalysisResult[] = structuredClone(INITIAL_ANALYSES);
  public auditLogs: AuditLog[] = structuredClone(INITIAL_AUDIT_LOGS);
  public settings: SystemSettings = structuredClone(INITIAL_SETTINGS);
  public contactMessages: Array<{
    id: string;
    fullName: string;
    organization: string;
    email: string;
    message: string;
    createdAt: string;
  }> = [];

  constructor() {
    for (const u of DEMO_USERS) {
      this.credentials.set(u.email.toLowerCase(), {
        user: structuredClone(u),
        passwordHash: hashPassword(DEMO_CREDENTIAL_CODE),
      });
    }
    for (const doc of this.documents) {
      if (doc.previewText) {
        this.documentPayloads.set(doc.id, {
          mimeType: doc.mimeType,
          buffer: Buffer.from(doc.previewText, 'utf8'),
        });
      }
    }
    this.loadFromDisk();
  }

  private ensureDirs(): void {
    fs.mkdirSync(DB_DIR, { recursive: true });
    fs.mkdirSync(BLOBS_DIR, { recursive: true });
  }

  private loadFromDisk(): void {
    try {
      this.ensureDirs();
      if (fs.existsSync(STATE_FILE)) {
        const raw = fs.readFileSync(STATE_FILE, 'utf8');
        const parsed = JSON.parse(raw) as Partial<PersistedStateV1>;

        if (Array.isArray(parsed.credentials)) {
          for (const [email, cred] of parsed.credentials) {
            if (email && cred?.user && cred?.passwordHash) {
              this.credentials.set(email.toLowerCase(), cred);
            }
          }
          // Ensure built-in demo credentials remain present and retain seeded permit numbers
          for (const u of DEMO_USERS) {
            const key = u.email.toLowerCase();
            const existing = this.credentials.get(key);
            if (!existing) {
              this.credentials.set(key, {
                user: structuredClone(u),
                passwordHash: hashPassword(DEMO_CREDENTIAL_CODE),
              });
            } else if (u.permitNumber && !existing.user.permitNumber) {
              existing.user.permitNumber = u.permitNumber;
            }
          }
        }
        if (Array.isArray(parsed.institutions)) this.institutions = parsed.institutions;
        if (Array.isArray(parsed.officerPermits) && parsed.officerPermits.length > 0) {
          this.officerPermits = parsed.officerPermits;
        }
        if (parsed.rolePermissions) this.rolePermissions = parsed.rolePermissions;
        if (Array.isArray(parsed.students)) {
          this.students = parsed.students;
          // Backfill newly seeded records & enforce strict 1-to-1 portrait uniqueness
          // for seeded demo records (without touching user-uploaded custom photoDocId portraits).
          const existingById = new Map(this.students.map((s) => [s.id, s]));
          const seedById = new Map(INITIAL_STUDENTS.map((s) => [s.id, s]));
          for (const seed of INITIAL_STUDENTS) {
            const match = existingById.get(seed.id);
            if (!match) {
              this.students.push(structuredClone(seed));
            } else {
              if (!match.birthCertificate && seed.birthCertificate) {
                match.birthCertificate = structuredClone(seed.birthCertificate);
              }
              if (!match.homeAddress && seed.homeAddress) {
                match.homeAddress = seed.homeAddress;
              }
              if (
                match.birthCertificate &&
                !match.birthCertificate.homeAddress &&
                (seed.birthCertificate?.homeAddress || seed.homeAddress || match.homeAddress)
              ) {
                match.birthCertificate.homeAddress =
                  seed.birthCertificate?.homeAddress || seed.homeAddress || match.homeAddress;
              }
              if (!match.photoDocId && match.isDemo) {
                match.photoUrl = seed.photoUrl;
                if (seed.id === 'stu-2005' || seed.id === 'stu-2006') {
                  match.dateOfBirth = seed.dateOfBirth;
                  match.className = seed.className;
                }
              }
            }
          }
          // Safety pass: guarantee no two demo records share the exact same bundled photoUrl
          const seenUrls = new Set<string>();
          for (const st of this.students) {
            if (st.photoDocId || !st.photoUrl) continue;
            if (seenUrls.has(st.photoUrl)) {
              const seed = seedById.get(st.id);
              st.photoUrl = seed?.photoUrl && !seenUrls.has(seed.photoUrl) ? seed.photoUrl : undefined;
            }
            if (st.photoUrl) seenUrls.add(st.photoUrl);
          }
        }
        if (Array.isArray(parsed.decisions) && parsed.decisions.length > 0) {
          this.decisions = parsed.decisions;
        }
        if (Array.isArray(parsed.inquiries)) this.inquiries = parsed.inquiries;
        if (Array.isArray(parsed.demoFaceAnalyses)) this.demoFaceAnalyses = parsed.demoFaceAnalyses;
        if (Array.isArray(parsed.verifications)) this.verifications = parsed.verifications;
        if (Array.isArray(parsed.documents)) this.documents = parsed.documents;
        if (Array.isArray(parsed.cases)) this.cases = parsed.cases;
        if (Array.isArray(parsed.analyses)) this.analyses = parsed.analyses;
        if (Array.isArray(parsed.auditLogs)) this.auditLogs = parsed.auditLogs;
        if (parsed.settings) this.settings = parsed.settings;
        if (Array.isArray(parsed.contactMessages)) this.contactMessages = parsed.contactMessages;
      }

      if (fs.existsSync(BLOBS_DIR)) {
        const entries = fs.readdirSync(BLOBS_DIR);
        for (const file of entries) {
          if (!file.endsWith('.json')) continue;
          const id = file.slice(0, -5);
          const metaPath = path.join(BLOBS_DIR, file);
          const binPath = path.join(BLOBS_DIR, `${id}.bin`);
          if (!fs.existsSync(binPath)) continue;
          const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8')) as { mimeType?: string };
          const buffer = fs.readFileSync(binPath);
          this.documentPayloads.set(id, {
            mimeType: meta.mimeType || 'application/octet-stream',
            buffer,
          });
        }
      }
    } catch (err) {
      console.warn('Demo DB load warning:', err instanceof Error ? err.message : String(err));
    }
  }

  public persist(): void {
    try {
      this.ensureDirs();
      const payload: PersistedStateV1 = {
        version: 1,
        credentials: Array.from(this.credentials.entries()),
        institutions: this.institutions,
        officerPermits: this.officerPermits,
        rolePermissions: this.rolePermissions,
        students: this.students,
        decisions: this.decisions,
        inquiries: this.inquiries,
        demoFaceAnalyses: this.demoFaceAnalyses,
        verifications: this.verifications,
        documents: this.documents,
        cases: this.cases,
        analyses: this.analyses,
        auditLogs: this.auditLogs,
        settings: this.settings,
        contactMessages: this.contactMessages,
      };
      const tmpFile = `${STATE_FILE}.tmp`;
      fs.writeFileSync(tmpFile, JSON.stringify(payload), 'utf8');
      fs.renameSync(tmpFile, STATE_FILE);
    } catch (err) {
      console.warn('Demo DB persist warning:', err instanceof Error ? err.message : String(err));
    }
  }

  public saveBlob(id: string, mimeType: string, buffer: Buffer): void {
    this.documentPayloads.set(id, { mimeType, buffer });
    try {
      this.ensureDirs();
      const safeId = path.basename(id).replace(/[^a-zA-Z0-9._-]/g, '_');
      fs.writeFileSync(path.join(BLOBS_DIR, `${safeId}.bin`), buffer);
      fs.writeFileSync(
        path.join(BLOBS_DIR, `${safeId}.json`),
        JSON.stringify({ mimeType }),
        'utf8',
      );
    } catch (err) {
      console.warn('Demo DB blob write warning:', err instanceof Error ? err.message : String(err));
    }
  }

  public getBlob(id: string): { mimeType: string; buffer: Buffer } | undefined {
    const cached = this.documentPayloads.get(id);
    if (cached) return cached;
    try {
      const safeId = path.basename(id).replace(/[^a-zA-Z0-9._-]/g, '_');
      const binPath = path.join(BLOBS_DIR, `${safeId}.bin`);
      const metaPath = path.join(BLOBS_DIR, `${safeId}.json`);
      if (fs.existsSync(binPath)) {
        const buffer = fs.readFileSync(binPath);
        let mimeType = 'application/octet-stream';
        if (fs.existsSync(metaPath)) {
          const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8')) as { mimeType?: string };
          if (meta.mimeType) mimeType = meta.mimeType;
        }
        const entry = { mimeType, buffer };
        this.documentPayloads.set(id, entry);
        return entry;
      }
    } catch {
      // Ignore disk lookup errors
    }
    return undefined;
  }

  public deleteBlob(id: string): void {
    this.documentPayloads.delete(id);
    try {
      const safeId = path.basename(id).replace(/[^a-zA-Z0-9._-]/g, '_');
      const binPath = path.join(BLOBS_DIR, `${safeId}.bin`);
      const metaPath = path.join(BLOBS_DIR, `${safeId}.json`);
      if (fs.existsSync(binPath)) fs.unlinkSync(binPath);
      if (fs.existsSync(metaPath)) fs.unlinkSync(metaPath);
    } catch {
      // Ignore cleanup errors
    }
  }

  public getInstitutionById(id?: string): Institution | undefined {
    if (!id) return undefined;
    return this.institutions.find((inst) => inst.id === id);
  }

  public getUsers(): StaffUser[] {
    return Array.from(this.credentials.values()).map((c) => structuredClone(c.user));
  }

  public getCredentialByEmail(email: string): StoredCredential | undefined {
    return this.credentials.get(email.trim().toLowerCase());
  }

  public getUserByUid(uid: string): StaffUser | undefined {
    for (const cred of this.credentials.values()) {
      if (cred.user.uid === uid) return structuredClone(cred.user);
    }
    return undefined;
  }

  public findPermit(permitNumber: string): OfficerPermit | undefined {
    const target = permitNumber.trim().toUpperCase();
    if (!target) return undefined;
    return this.officerPermits.find((p) => p.permitNumber.trim().toUpperCase() === target);
  }

  public hasSuperAdmin(excludeUid?: string): boolean {
    for (const cred of this.credentials.values()) {
      if (cred.user.role === 'SUPER_ADMIN' && cred.user.uid !== excludeUid) {
        return true;
      }
    }
    return false;
  }

  public createUser(data: {
    fullName: string;
    email: string;
    password?: string;
    role: UserRole;
    institutionId?: string;
    department: string;
    permitNumber?: string;
    twoFactorEnabled: boolean;
  }): StaffUser {
    const normalized = data.email.trim().toLowerCase();
    if (this.credentials.has(normalized)) {
      throw new Error('Bu elektron pochta manzili bilan foydalanuvchi allaqachon mavjud.');
    }
    if (data.role === 'SUPER_ADMIN' && this.hasSuperAdmin()) {
      throw new Error('Tizimda faqat 1 nafar Bosh Administrator (SUPER_ADMIN) bo‘lishi mumkin.');
    }
    const inst = this.getInstitutionById(data.institutionId);
    const now = new Date().toISOString();
    const uid = `user-${crypto.randomUUID().slice(0, 8)}`;
    const user: StaffUser = {
      id: uid,
      uid,
      fullName: data.fullName.trim(),
      email: normalized,
      role: data.role,
      institutionId: inst?.id,
      institutionName: inst?.name,
      department: data.department.trim(),
      permitNumber: data.permitNumber?.trim().toUpperCase() || undefined,
      status: 'ACTIVE',
      twoFactorEnabled: data.twoFactorEnabled,
      createdAt: now,
      updatedAt: now,
    };
    this.credentials.set(normalized, {
      user,
      passwordHash: hashPassword(data.password?.trim() || DEMO_CREDENTIAL_CODE),
    });
    this.persist();
    return structuredClone(user);
  }

  public updateUser(
    id: string,
    patch: Partial<
      Pick<
        StaffUser,
        'fullName' | 'role' | 'institutionId' | 'department' | 'permitNumber' | 'status' | 'twoFactorEnabled'
      >
    >,
  ): StaffUser | null {
    for (const [email, cred] of this.credentials.entries()) {
      if (cred.user.id === id || cred.user.uid === id) {
        if (patch.role === 'SUPER_ADMIN' && this.hasSuperAdmin(cred.user.uid)) {
          throw new Error('Ikkinchi Super Administrator tayinlab bo‘lmaydi. Admin faqat 1 kishi bo‘lishi shart.');
        }
        const nextInstId = patch.institutionId !== undefined ? patch.institutionId : cred.user.institutionId;
        const inst = this.getInstitutionById(nextInstId);
        const updated: StaffUser = {
          ...cred.user,
          ...patch,
          institutionId: nextInstId || undefined,
          institutionName: inst?.name,
          updatedAt: new Date().toISOString(),
        };
        this.credentials.set(email, { ...cred, user: updated });
        this.persist();
        return structuredClone(updated);
      }
    }
    return null;
  }

  public appendAudit(
    entry: Omit<AuditLog, 'id' | 'createdAt' | 'isDemo'> & { isDemo?: boolean },
  ): AuditLog {
    const log: AuditLog = {
      id: `log-${crypto.randomUUID().slice(0, 8)}`,
      ...entry,
      isDemo: entry.isDemo ?? true,
      createdAt: new Date().toISOString(),
    };
    this.auditLogs.unshift(log);
    if (this.auditLogs.length > 800) {
      this.auditLogs.length = 800;
    }
    this.persist();
    return log;
  }
}

export const demoStore = new InstitutionalDemoStore();
