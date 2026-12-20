import { GoogleGenAI } from '@google/genai';
import crypto from 'node:crypto';
import {
  DOC_TYPE_LABELS_UZ,
  type AIAnalysisResult,
  type DocumentType,
  type OCRFieldDiscrepancy,
  type OCRReviewOutcome,
} from '../types.ts';

export const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
  'text/plain',
]);

export const MAX_FILE_BYTES = 8 * 1024 * 1024; // 8 MB
export const UNREADABLE_LABEL = 'Aniqlanmadi';

export interface ExpectedVerificationContext {
  fullName?: string;
  dateOfBirth?: string;
  documentType?: DocumentType;
  documentNumber?: string;
  issuingAuthority?: string;
  expirationDate?: string;
}

export interface AnalyzeDocumentInput {
  fileName: string;
  mimeType: string;
  base64Data: string;
  expectedContext?: ExpectedVerificationContext;
  documentId?: string;
  verificationId?: string;
  actorUid: string;
  actorName: string;
}

export function validateFileSignature(
  mimeType: string,
  buffer: Buffer,
): { valid: boolean; reason?: string } {
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    return {
      valid: false,
      reason: 'Ruxsat etilmagan fayl turi. Faqat JPG, JPEG, PNG, WebP, PDF (yoki TXT) yuklang.',
    };
  }
  if (buffer.byteLength === 0) {
    return { valid: false, reason: 'Yuklangan fayl böş.' };
  }

  switch (mimeType) {
    case 'image/jpeg': {
      if (buffer.byteLength < 3 || buffer[0] !== 0xff || buffer[1] !== 0xd8 || buffer[2] !== 0xff) {
        return { valid: false, reason: 'JPG/JPEG fayl imzosi haqiqiy emas yoki buzilgan.' };
      }
      return { valid: true };
    }
    case 'image/png': {
      const pngSig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
      const matches = pngSig.every((b, idx) => buffer[idx] === b);
      if (buffer.byteLength < 8 || !matches) {
        return { valid: false, reason: 'PNG fayl imzosi haqiqiy emas yoki buzilgan.' };
      }
      return { valid: true };
    }
    case 'image/webp': {
      const riff = buffer.subarray(0, 4).toString('ascii');
      const webp = buffer.subarray(8, 12).toString('ascii');
      if (buffer.byteLength < 12 || riff !== 'RIFF' || webp !== 'WEBP') {
        return { valid: false, reason: 'WebP fayl imzosi haqiqiy emas yoki buzilgan.' };
      }
      return { valid: true };
    }
    case 'application/pdf': {
      const head = buffer.subarray(0, 1024).toString('latin1');
      if (!head.includes('%PDF-')) {
        return { valid: false, reason: 'PDF fayl sarlavhasi (%PDF-) topilmadi.' };
      }
      return { valid: true };
    }
    case 'text/plain': {
      if (buffer.includes(0x00)) {
        return { valid: false, reason: 'Matn faylida ruxsat etilmagan ikkilik baytlar mavjud.' };
      }
      return { valid: true };
    }
    default:
      return { valid: false, reason: 'Qöllab-quvvatlanmaydigan fayl formati.' };
  }
}

function normalizeText(value?: string): string {
  return (value || '')
    .trim()
    .toLowerCase()
    .replace(/[\u2018\u2019\u02bb\u02bc'`]/g, "'")
    .replace(/\s+/g, ' ');
}

function normalizeDocNumber(value?: string): string {
  return (value || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function normalizeDocumentTypeForCompare(value?: string): string {
  const v = normalizeText(value);
  if (!v || v === 'aniqlanmadi') return '';
  if (v === 'birth_certificate' || v.includes('tug') || v.includes('birth')) {
    return 'BIRTH_CERTIFICATE';
  }
  if (v === 'guardian_id' || v.includes('vasiy') || v.includes('guardian')) {
    return 'GUARDIAN_ID';
  }
  if (v === 'school_enrollment' || v.includes('maktab') || v.includes('ta\'lim') || v.includes('school')) {
    return 'SCHOOL_ENROLLMENT';
  }
  if (v === 'passport_id' || v.includes('passport') || v.includes('pasport') || v.includes('id karta') || v.includes('id card')) {
    return 'PASSPORT_ID';
  }
  if (v === 'court_authorization' || v.includes('sud') || v.includes('ruxsatnoma') || v.includes('court')) {
    return 'COURT_AUTHORIZATION';
  }
  return v.toUpperCase();
}

export function computeFieldDiscrepancies(
  fields: AIAnalysisResult['extractedFields'],
  expected?: ExpectedVerificationContext,
): OCRFieldDiscrepancy[] {
  const fieldDefs: Array<{
    field: OCRFieldDiscrepancy['field'];
    label: string;
    submitted: string;
    extracted: string;
    compareFn: (a: string, b: string) => boolean;
  }> = [
    {
      field: 'fullName',
      label: 'Töliq ismi (F.I.Ş.)',
      submitted: expected?.fullName?.trim() || '',
      extracted: fields.fullName?.trim() || UNREADABLE_LABEL,
      compareFn: (a, b) => normalizeText(a) === normalizeText(b),
    },
    {
      field: 'dateOfBirth',
      label: 'Tuğilgan sanasi',
      submitted: expected?.dateOfBirth?.trim() || '',
      extracted: fields.dateOfBirth?.trim() || UNREADABLE_LABEL,
      compareFn: (a, b) => normalizeText(a) === normalizeText(b),
    },
    {
      field: 'documentType',
      label: 'Hujjat turi',
      submitted: expected?.documentType ? DOC_TYPE_LABELS_UZ[expected.documentType] : '',
      extracted: fields.documentType?.trim() || UNREADABLE_LABEL,
      compareFn: (a, b) => {
        const na = normalizeDocumentTypeForCompare(expected?.documentType || a);
        const nb = normalizeDocumentTypeForCompare(b);
        return Boolean(na && nb && na === nb);
      },
    },
    {
      field: 'documentNumber',
      label: 'Hujjat seriyasi va raqami',
      submitted: expected?.documentNumber?.trim() || '',
      extracted: fields.documentNumber?.trim() || UNREADABLE_LABEL,
      compareFn: (a, b) => {
        const na = normalizeDocNumber(a);
        const nb = normalizeDocNumber(b);
        return Boolean(na && nb && na === nb);
      },
    },
    {
      field: 'issuingAuthority',
      label: 'Bergan organ',
      submitted: expected?.issuingAuthority?.trim() || '',
      extracted: fields.issuingAuthority?.trim() || UNREADABLE_LABEL,
      compareFn: (a, b) => {
        const na = normalizeText(a);
        const nb = normalizeText(b);
        return Boolean(na && nb && (na === nb || na.includes(nb) || nb.includes(na)));
      },
    },
    {
      field: 'expirationDate',
      label: 'Amal qiliş muddati',
      submitted: expected?.expirationDate?.trim() || '',
      extracted: fields.expirationDate?.trim() || UNREADABLE_LABEL,
      compareFn: (a, b) => normalizeText(a) === normalizeText(b),
    },
  ];

  return fieldDefs.map((def) => {
    const isUnreadable =
      !def.extracted || normalizeText(def.extracted) === normalizeText(UNREADABLE_LABEL);

    if (isUnreadable) {
      return {
        field: def.field,
        label: def.label,
        submittedValue: def.submitted || 'Körsatilmagan',
        extractedValue: UNREADABLE_LABEL,
        matches: false,
        status: 'UNREADABLE',
      };
    }

    if (!def.submitted) {
      return {
        field: def.field,
        label: def.label,
        submittedValue: 'Körsatilmagan',
        extractedValue: def.extracted,
        matches: true,
        status: 'NOT_SUBMITTED',
      };
    }

    const matches = def.compareFn(def.submitted, def.extracted);
    return {
      field: def.field,
      label: def.label,
      submittedValue: def.submitted,
      extractedValue: def.extracted,
      matches,
      status: matches ? 'MATCH' : 'MISMATCH',
    };
  });
}

function normalizeExtractedValue(val?: string): string {
  const trimmed = (val || '').trim();
  if (
    !trimmed ||
    trimmed === '—' ||
    trimmed.toLowerCase() === 'unknown' ||
    trimmed.toLowerCase() === 'n/a' ||
    trimmed.toLowerCase() === 'not found'
  ) {
    return UNREADABLE_LABEL;
  }
  return trimmed;
}

const ANALYSIS_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    extractedFields: {
      type: 'object',
      properties: {
        fullName: { type: 'string' },
        dateOfBirth: { type: 'string' },
        documentType: { type: 'string' },
        documentNumber: { type: 'string' },
        issuingAuthority: { type: 'string' },
        expirationDate: { type: 'string' },
        rawTextPreview: { type: 'string' },
      },
      required: [
        'fullName',
        'dateOfBirth',
        'documentType',
        'documentNumber',
        'issuingAuthority',
        'expirationDate',
      ],
    },
    fullExtractedText: { type: 'string' },
    missingFields: {
      type: 'array',
      items: { type: 'string' },
    },
    qualityScore: { type: 'number' },
    qualityAssessment: { type: 'string' },
    expirationCheck: { type: 'string' },
    imageWarnings: {
      type: 'array',
      items: { type: 'string' },
    },
    confidenceLevel: {
      type: 'string',
      enum: ['HIGH', 'MEDIUM', 'LOW'],
    },
    humanReviewRecommendation: { type: 'string' },
  },
  required: [
    'extractedFields',
    'fullExtractedText',
    'missingFields',
    'qualityScore',
    'qualityAssessment',
    'expirationCheck',
    'imageWarnings',
    'confidenceLevel',
    'humanReviewRecommendation',
  ],
};

function parseTextDocumentFields(text: string): AIAnalysisResult['extractedFields'] {
  const pick = (patterns: RegExp[]): string => {
    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match?.[1]?.trim()) return match[1].trim();
    }
    return UNREADABLE_LABEL;
  };

  return {
    fullName: pick([/F\.I\.S[hH]\.?:\s*(.+)/i, /F\.I\.Ş\.?:\s*(.+)/i, /Full\s*Name:\s*(.+)/i, /Ism(?:\s*sharifi|\s*şarifi)?:\s*(.+)/i]),
    dateOfBirth: pick([/Tu(?:g[‘']|ğ)ilgan\s*sana:\s*(.+)/i, /Date\s*of\s*birth:\s*(.+)/i]),
    documentType: pick([/Hujjat\s*turi:\s*(.+)/i, /Document\s*type:\s*(.+)/i]),
    documentNumber: pick([/(?:Seriya\s*va\s*)?Raqam(?:i)?:\s*(.+)/i, /Document\s*number:\s*(.+)/i]),
    issuingAuthority: pick([/(?:Berilgan|Bergan)\s*organ:\s*(.+)/i, /Muassasa:\s*(.+)/i, /Issuing\s*authority:\s*(.+)/i]),
    expirationDate: pick([/Amal\s*qili[şs](?:h)?\s*muddati:\s*([0-9\-./]+)/i, /Expiration\s*date:\s*([0-9\-./]+)/i]),
    rawTextPreview: text.trim().slice(0, 260) || UNREADABLE_LABEL,
  };
}

function buildDemoFallbackAnalysis(input: AnalyzeDocumentInput): AIAnalysisResult {
  if (input.mimeType === 'text/plain') {
    const rawText = Buffer.from(input.base64Data, 'base64').toString('utf8');
    const extractedFields = parseTextDocumentFields(rawText);
    const missingFields: string[] = [];
    if (extractedFields.fullName === UNREADABLE_LABEL) missingFields.push('Töliq ismi');
    if (extractedFields.dateOfBirth === UNREADABLE_LABEL) missingFields.push('Tuğilgan sanasi');
    if (extractedFields.documentNumber === UNREADABLE_LABEL) missingFields.push('Hujjat raqami');
    if (extractedFields.issuingAuthority === UNREADABLE_LABEL) missingFields.push('Bergan organ');
    if (extractedFields.expirationDate === UNREADABLE_LABEL) missingFields.push('Amal qiliş muddati');

    const discrepancies = computeFieldDiscrepancies(extractedFields, input.expectedContext);
    const mismatchWarnings = discrepancies
      .filter((d) => d.status === 'MISMATCH')
      .map((d) => `${d.label} mos kelmadi (Ariza: "${d.submittedValue}", Hujjat: "${d.extractedValue}").`);

    return {
      id: `ai-${crypto.randomUUID().slice(0, 8)}`,
      documentId: input.documentId,
      verificationId: input.verificationId,
      fileName: input.fileName,
      mimeType: input.mimeType,
      mode: 'DEMO_FALLBACK',
      extractedFields,
      fullExtractedText: rawText.trim() || UNREADABLE_LABEL,
      missingFields,
      discrepancies,
      qualityScore: rawText.trim().length > 20 ? 85 : 35,
      qualityAssessment:
        'DEMO REJIM: Matnli fayl içidan kalit sözlar asosida ma’lumot öqildi (Gemini AI ulanmagan).',
      expirationCheck:
        extractedFields.expirationDate &&
        extractedFields.expirationDate !== UNREADABLE_LABEL &&
        /^\d{4}-\d{2}-\d{2}$/.test(extractedFields.expirationDate) &&
        extractedFields.expirationDate < new Date().toISOString().slice(0, 10)
          ? `Muddati ötgan (${extractedFields.expirationDate})`
          : 'Amal qiliş muddati tekşiruv uçun ajratildi.',
      consistencyWarnings: [
        'DEMO REJIM: GEMINI_API_KEY sozlanmaganligi sababli faqat oddiy matn tahlili bajarildi.',
        ...mismatchWarnings,
      ],
      confidenceLevel: missingFields.length > 2 || mismatchWarnings.length > 0 ? 'MEDIUM' : 'HIGH',
      reviewOutcome:
        mismatchWarnings.length > 0 || missingFields.length > 0 ? 'REVIEW_REQUIRED' : 'DATA_EXTRACTED',
      humanReviewRecommendation:
        'Vakolatli xodim matn natijasini tekşirişi va zarur maydonlarni qölda tasdiqlaşi şart.',
      advisoryNotice:
        'OCR va AI tahlili şaxsni tasdiqlovçi yakuniy dalil emas. Yakuniy qaror vakolatli xodim tomonidan qabul qilinadi.',
      analyzedByUid: input.actorUid,
      analyzedByName: input.actorName,
      createdAt: new Date().toISOString(),
    };
  }

  // Binary image or PDF without GEMINI_API_KEY: NEVER fabricate or copy form values!
  const emptyFields: AIAnalysisResult['extractedFields'] = {
    fullName: UNREADABLE_LABEL,
    dateOfBirth: UNREADABLE_LABEL,
    documentType: UNREADABLE_LABEL,
    documentNumber: UNREADABLE_LABEL,
    issuingAuthority: UNREADABLE_LABEL,
    expirationDate: UNREADABLE_LABEL,
    rawTextPreview: UNREADABLE_LABEL,
  };
  const discrepancies = computeFieldDiscrepancies(emptyFields, input.expectedContext);

  return {
    id: `ai-${crypto.randomUUID().slice(0, 8)}`,
    documentId: input.documentId,
    verificationId: input.verificationId,
    fileName: input.fileName,
    mimeType: input.mimeType,
    mode: 'DEMO_FALLBACK',
    extractedFields: emptyFields,
    fullExtractedText:
      'GEMINI_API_KEY sozlanmaganligi sababli rasm/PDF tasviridan avtomatik OCR matn öqiş işga tuşirilmadi.',
    missingFields: [
      'Töliq ismi',
      'Tuğilgan sanasi',
      'Hujjat turi',
      'Hujjat raqami',
      'Bergan organ',
      'Amal qiliş muddati',
    ],
    discrepancies,
    qualityScore: 0,
    qualityAssessment:
      'DEMO REJIM: Haqiqiy tasvir OCR xizmati uçun server muhitida GEMINI_API_KEY talab qilinadi. Soxta natija yaratilmadi.',
    expirationCheck: UNREADABLE_LABEL,
    consistencyWarnings: [
      'AI OCR API sozlanmagan (DEMO REJIM). Tasvir maydonlarini qölda kiritib saqlaşingiz yoki GEMINI_API_KEY qöşişingiz mumkin.',
    ],
    confidenceLevel: 'LOW',
    reviewOutcome: 'UNABLE_TO_READ',
    humanReviewRecommendation:
      'Hujjat tasvirini öng tomondagi körib çiqiş oynasida közdan keçiring va maydonlarni qölda kiriting.',
    advisoryNotice:
      'OCR va AI tahlili şaxsni tasdiqlovçi yakuniy dalil emas. Yakuniy qaror vakolatli xodim tomonidan qabul qilinadi.',
    analyzedByUid: input.actorUid,
    analyzedByName: input.actorName,
    createdAt: new Date().toISOString(),
  };
}

export async function analyzeDocumentWithGemini(
  input: AnalyzeDocumentInput,
): Promise<{ result: AIAnalysisResult; notice?: string }> {
  const buffer = Buffer.from(input.base64Data, 'base64');
  const sig = validateFileSignature(input.mimeType, buffer);
  if (!sig.valid) {
    throw new Error(sig.reason || 'Yuklangan fayl formati yaroqsiz.');
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return {
      result: buildDemoFallbackAnalysis(input),
      notice:
        'DEMO REJIM: GEMINI_API_KEY sozlanmagan — haqiqiy rasm OCR tahlili işga tuşirilmadi va soxta ma’lumot yaratilmadi. Haqiqiy OCR uçun Settings > Secrets bölimidan GEMINI_API_KEY kiriting.',
    };
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const systemInstruction = `Siz QALQON KIDS institutsional hujjat tekşiriş platformasining yordamçi OCR (Optical Character Recognition) va hujjat sifati tahlilçisisiz.
QAT'IY QOIDALAR:
1. Faqat yuklangan hujjat tasviri yoki PDF içida aniq körinib turgan bosma matnni öqing va ajrating.
2. Heç qaçon körinmayotgan, xira yoki mavjud bölmagan ma'lumotni öylab topmang (taxmin qilmang). Agar maydon öqilmasa yoki hujjatda bölmasa, aynan "Aniqlanmadi" deb yozing.
3. fullName, dateOfBirth (iloj bölsa YYYY-MM-DD), documentType (BIRTH_CERTIFICATE, GUARDIAN_ID, SCHOOL_ENROLLMENT, PASSPORT_ID, COURT_AUTHORIZATION yoki özbekça nomi), documentNumber, issuingAuthority, expirationDate (iloj bölsa YYYY-MM-DD) maydonlarini ajrating.
4. fullExtractedText maydoniga hujjatda köringan barça öqiladigan matnni töliq köçirib yozing (agar umuman öqilmasa "Aniqlanmadi").
5. Tasvir sifatini (xiralik, yoruğlik çaqnaşi, qirqilgan çetlar, past aniqlik) qualityScore (0-100) va qualityAssessment (yangi rasmiy özbek lotin alifbosida) orqali baholang.
6. BIOMETRIK VA AXLOQIY TAQIQ: Hujjatdagi şaxs yuzini tahlil qilmang, yuz böyiça şaxsni aniqlamang, yoş/xarakter/xulq-atvor/jinoyat ehtimoli haqida heç qanday xulosa çiqarmang. Faqat hujjatdagi matn va tasvir öqiliş sifatini tahlil qiling.
7. Heç qaçon şaxsni avtomatik "tasdiqlandi" deb e'lon qilmang.
8. Barcha özbek tilidagi javob matnlarini (qualityAssessment, expirationCheck, imageWarnings, humanReviewRecommendation) faqat YANGI RASMIY ÖZBEK LOTIN ALIFBOSIDA (ÖRQ-1184: Ö ö, Ğ ğ, Ş ş, Ç ç; "ng" özgarmasin; standart ASCII "I i", turkça "İ/ı" emas) yozing.`;

  const promptText = `Uşbu hujjat tasviridan yoki PDF faylidan körinib turgan barça bosma ma'lumotlarni OCR yordamida öqing.
Fayl nomi: ${input.fileName}
Körinmaydigan yoki öqib bölmaydigan har bir maydon uçun aynan "Aniqlanmadi" qiymatini qaytaring.
Javobni faqat körsatilgan JSON sxemasi böyiça va özbekça tavsif maydonlarini yangi rasmiy özbek lotin alifbosida (Ö ö, Ğ ğ, Ş ş, Ç ç) qaytaring.`;

  const contentBlocks: Array<Record<string, unknown>> = [];

  if (input.mimeType === 'text/plain') {
    const textContent = buffer.toString('utf8').slice(0, 12000);
    contentBlocks.push({
      type: 'text',
      text: `${promptText}\n\nHujjat matni:\n${textContent}`,
    });
  } else if (input.mimeType === 'application/pdf') {
    contentBlocks.push({
      type: 'document',
      mime_type: 'application/pdf',
      data: input.base64Data,
    });
    contentBlocks.push({ type: 'text', text: promptText });
  } else {
    contentBlocks.push({
      type: 'image',
      mime_type: input.mimeType,
      data: input.base64Data,
    });
    contentBlocks.push({ type: 'text', text: promptText });
  }

  const runInteraction = async (modelName: string) =>
    ai.interactions.create({
      model: modelName,
      system_instruction: systemInstruction,
      input: contentBlocks as never,
      ...(modelName === 'gemini-4-hydrogen'
        ? { generation_config: { thinking_level: 'low' as const } }
        : {}),
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: ANALYSIS_RESPONSE_SCHEMA,
      },
      store: false,
    });

  const retryPlan = [
    { model: 'gemini-4-hydrogen', delayMs: 1200 },
    { model: 'gemini-4-hydrogen', delayMs: 2500 },
    { model: 'gemini-3.5-flash-lite', delayMs: 0 },
  ];

  let interaction: Awaited<ReturnType<typeof runInteraction>> | null = null;
  let lastError: unknown;

  for (const step of retryPlan) {
    try {
      interaction = await runInteraction(step.model);
      break;
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient =
        msg.includes('503') ||
        msg.includes('429') ||
        msg.includes('high demand') ||
        msg.includes('UNAVAILABLE');
      if (!isTransient || step.delayMs === 0) {
        if (!isTransient) throw err;
        continue;
      }
      await new Promise((resolve) => setTimeout(resolve, step.delayMs));
    }
  }

  if (!interaction) {
    throw lastError instanceof Error
      ? lastError
      : new Error('Gemini AI OCR xizmati vaqtinça band. Birozdan söng qayta urinib köring.');
  }

  const rawJson = interaction.output_text?.trim();
  if (!rawJson) {
    throw new Error('Gemini AI OCR xizmati böş javob qaytardi.');
  }

  const parsed = JSON.parse(rawJson) as {
    extractedFields?: AIAnalysisResult['extractedFields'];
    fullExtractedText?: string;
    missingFields?: string[];
    qualityScore?: number;
    qualityAssessment?: string;
    expirationCheck?: string;
    imageWarnings?: string[];
    confidenceLevel?: 'HIGH' | 'MEDIUM' | 'LOW';
    humanReviewRecommendation?: string;
  };

  const rawFields = parsed.extractedFields || {};
  const extractedFields: AIAnalysisResult['extractedFields'] = {
    fullName: normalizeExtractedValue(rawFields.fullName),
    dateOfBirth: normalizeExtractedValue(rawFields.dateOfBirth),
    documentType: normalizeExtractedValue(rawFields.documentType),
    documentNumber: normalizeExtractedValue(rawFields.documentNumber),
    issuingAuthority: normalizeExtractedValue(rawFields.issuingAuthority),
    expirationDate: normalizeExtractedValue(rawFields.expirationDate),
    rawTextPreview:
      normalizeExtractedValue(rawFields.rawTextPreview) !== UNREADABLE_LABEL
        ? normalizeExtractedValue(rawFields.rawTextPreview)
        : normalizeExtractedValue(parsed.fullExtractedText).slice(0, 240),
  };

  const fullExtractedText = normalizeExtractedValue(parsed.fullExtractedText);
  const qualityScore = Math.max(0, Math.min(100, Math.round(Number(parsed.qualityScore) || 0)));
  const confidenceLevel: 'HIGH' | 'MEDIUM' | 'LOW' = parsed.confidenceLevel || 'MEDIUM';

  const discrepancies = computeFieldDiscrepancies(extractedFields, input.expectedContext);
  const mismatchWarnings = discrepancies
    .filter((d) => d.status === 'MISMATCH')
    .map((d) => `${d.label}: kiritilgan ("${d.submittedValue}") va hujjatdagi ("${d.extractedValue}") farq qiladi.`);

  const unreadableCoreFields = [
    extractedFields.fullName,
    extractedFields.dateOfBirth,
    extractedFields.documentNumber,
    extractedFields.issuingAuthority,
  ].filter((v) => v === UNREADABLE_LABEL).length;

  const missingSet = new Set<string>(
    Array.isArray(parsed.missingFields) ? parsed.missingFields.map((s) => String(s).trim()).filter(Boolean) : [],
  );
  if (extractedFields.fullName === UNREADABLE_LABEL) missingSet.add('F.I.Ş.');
  if (extractedFields.dateOfBirth === UNREADABLE_LABEL) missingSet.add('Tuğilgan sana');
  if (extractedFields.documentNumber === UNREADABLE_LABEL) missingSet.add('Hujjat raqami');
  if (extractedFields.issuingAuthority === UNREADABLE_LABEL) missingSet.add('Bergan organ');
  if (extractedFields.expirationDate === UNREADABLE_LABEL) missingSet.add('Amal qiliş muddati');

  const todayIso = new Date().toISOString().slice(0, 10);
  const expirationWarnings: string[] = [];
  const expVal = extractedFields.expirationDate || UNREADABLE_LABEL;
  if (
    expVal !== UNREADABLE_LABEL &&
    /^\d{4}-\d{2}-\d{2}$/.test(expVal) &&
    expVal < todayIso
  ) {
    expirationWarnings.push(
      `Hujjatdagi amal qiliş muddati (${expVal}) ötgan.`,
    );
  }

  const imageWarnings = Array.isArray(parsed.imageWarnings)
    ? parsed.imageWarnings.map((w) => String(w).trim()).filter(Boolean)
    : [];

  const consistencyWarnings = Array.from(
    new Set([...mismatchWarnings, ...expirationWarnings, ...imageWarnings]),
  ).slice(0, 12);

  let reviewOutcome: OCRReviewOutcome = 'DATA_EXTRACTED';
  if (qualityScore < 45) {
    reviewOutcome = 'INSUFFICIENT_IMAGE_QUALITY';
  } else if (unreadableCoreFields >= 4 && fullExtractedText === UNREADABLE_LABEL) {
    reviewOutcome = 'UNABLE_TO_READ';
  } else if (
    mismatchWarnings.length > 0 ||
    expirationWarnings.length > 0 ||
    confidenceLevel === 'LOW' ||
    missingSet.size > 0
  ) {
    reviewOutcome = 'REVIEW_REQUIRED';
  }

  return {
    result: {
      id: `ai-${crypto.randomUUID().slice(0, 8)}`,
      documentId: input.documentId,
      verificationId: input.verificationId,
      fileName: input.fileName,
      mimeType: input.mimeType,
      mode: 'GEMINI_LIVE',
      extractedFields,
      fullExtractedText,
      missingFields: Array.from(missingSet).slice(0, 12),
      discrepancies,
      qualityScore,
      qualityAssessment: parsed.qualityAssessment || 'Tasvir sifati baholandi.',
      expirationCheck: parsed.expirationCheck || 'Amal qiliş muddati tekşirildi.',
      consistencyWarnings,
      confidenceLevel,
      reviewOutcome,
      humanReviewRecommendation:
        parsed.humanReviewRecommendation ||
        'Ajratilgan ma’lumotlarni asl hujjat tasviri bilan soliştirib tasdiqlang.',
      advisoryNotice:
        'OCR va AI tahlili şaxsni tasdiqlovçi yakuniy dalil emas. Yakuniy qaror vakolatli xodim tomonidan qabul qilinadi.',
      analyzedByUid: input.actorUid,
      analyzedByName: input.actorName,
      createdAt: new Date().toISOString(),
    },
  };
}

export interface DemoPortraitCompareCandidateInput {
  candidateId: string;
  fullName: string;
  studentCode: string;
  mimeType: string;
  base64Data: string;
}

export interface DemoPortraitCompareResult {
  querySummary: string;
  matches: Array<{
    candidateId: string;
    similarityScore: number;
    isSamePerson: boolean;
    conditionNote: string;
  }>;
}

const DEMO_PORTRAIT_COMPARE_SCHEMA = {
  type: 'object',
  properties: {
    querySummary: {
      type: 'string',
      description: 'Short Uzbek summary describing the query subject and whether a real match exists in the candidates.',
    },
    matches: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          candidateId: { type: 'string' },
          similarityScore: {
            type: 'integer',
            description: 'Integer percentage from 0 to 100 (e.g. 92, NOT 0.92). Use 75-99 ONLY if same person; <= 60 if clearly different person.',
          },
          isSamePerson: { type: 'boolean' },
          conditionNote: {
            type: 'string',
            description: 'Concrete matching and differing visual traits in Uzbek (eyes, eyebrows, hair, face contour, occlusion/lighting tolerance).',
          },
        },
        required: ['candidateId', 'similarityScore', 'isSamePerson', 'conditionNote'],
      },
    },
  },
  required: ['querySummary', 'matches'],
};

export async function compareDemoPortraitsWithGemini(input: {
  queryMimeType: string;
  queryBase64: string;
  candidates: DemoPortraitCompareCandidateInput[];
}): Promise<DemoPortraitCompareResult | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || input.candidates.length === 0) {
    return null;
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const systemInstruction = `Compare QUERY_IMAGE against every numbered CANDIDATE block independently.
Check visible facial features (gender, age group, eyebrows, eyes, nose bridge, hairline, hair color/style, face contour) across crops, zoom, angles, lighting, glasses, or partial hand occlusion.
Scoring (similarityScore = integer 0-100):
- 85-99: Genuinely same person (even under different angle, lighting, crop, screen photo, or partial hand occlusion). isSamePerson = true.
- 75-84: Strongly same person under heavy blur or partial occlusion. isSamePerson = true.
- 35-64: Different person sharing only general traits (do NOT mark different people of same age/gender as same person). isSamePerson = false.
- 5-34: Completely different person or different gender (never >40 if gender differs). isSamePerson = false.
IMPORTANT ALPHABET RULE: Write all Uzbek text (querySummary and conditionNote) STRICTLY in the NEW official Uzbek Latin alphabet (law ÖRQ-1184): use Ö ö, Ğ ğ, Ş ş, Ç ç (keep "ng" unchanged; use standard ASCII "I i", NOT Turkish "İ/ı"). Examples: "qoşlar", "soç turmagi", "heç qanday", "töliq mos keladi", "közlar", "öxşaş", "böyiça". Never write "sh", "ch", "o'", or "g'" in Uzbek words.
If no candidate matches, write in querySummary in Uzbek: "Qidiruv tasviridagi şaxs bazadagi profillar bilan töliq mos kelmadi; eng yaqin öxşaş jihatlarga köra tartiblandi".
Keep conditionNote to 1 concise Uzbek sentence (12-18 words) stating matching and differing visual features in the new Uzbek alphabet.`;

  const contentBlocks: Array<Record<string, unknown>> = [
    {
      type: 'text',
      text: '=== QUERY_IMAGE START ===',
    },
    {
      type: 'image',
      mime_type: input.queryMimeType,
      data: input.queryBase64,
    },
    {
      type: 'text',
      text: '=== QUERY_IMAGE END ===',
    },
  ];

  input.candidates.forEach((cand, idx) => {
    contentBlocks.push({
      type: 'text',
      text: `=== CANDIDATE #${idx + 1} candidateId="${cand.candidateId}" kod="${cand.studentCode}" START ===`,
    });
    contentBlocks.push({
      type: 'image',
      mime_type: cand.mimeType,
      data: cand.base64Data,
    });
    contentBlocks.push({
      type: 'text',
      text: `=== CANDIDATE #${idx + 1} candidateId="${cand.candidateId}" END ===`,
    });
  });

  contentBlocks.push({
    type: 'text',
    text: 'Return JSON sorted descending by similarityScore (0-100 integer).',
  });

  const retryPlan = [
    { model: 'gemini-3.5-flash-lite', delayMs: 700 },
    { model: 'gemini-3.5-flash-lite', delayMs: 1400 },
    { model: 'gemini-4-hydrogen', delayMs: 0 },
  ];

  let interaction: Awaited<ReturnType<typeof ai.interactions.create>> | null = null;
  let lastError: unknown;

  for (const step of retryPlan) {
    try {
      interaction = await ai.interactions.create({
        model: step.model,
        system_instruction: systemInstruction,
        input: contentBlocks as never,
        ...(step.model === 'gemini-4-hydrogen'
          ? { generation_config: { thinking_level: 'low' as const } }
          : {}),
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: DEMO_PORTRAIT_COMPARE_SCHEMA,
        },
        store: false,
      });
      break;
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient =
        msg.includes('503') ||
        msg.includes('429') ||
        msg.includes('high demand') ||
        msg.includes('UNAVAILABLE');
      if (!isTransient || step.delayMs === 0) {
        if (!isTransient) throw err;
        continue;
      }
      await new Promise((resolve) => setTimeout(resolve, step.delayMs));
    }
  }

  if (!interaction) {
    throw lastError instanceof Error
      ? lastError
      : new Error('Gemini AI tasvir qiyoslaş xizmati vaqtinça band.');
  }

  const raw = interaction.output_text?.trim();
  if (!raw) {
    throw new Error('Gemini AI böş javob qaytardi.');
  }

  const parsed = JSON.parse(raw) as DemoPortraitCompareResult;
  if (!Array.isArray(parsed.matches)) {
    throw new Error('Gemini AI notöğri JSON tuzilmasini qaytardi.');
  }

  return {
    querySummary:
      String(parsed.querySummary || '').trim() ||
      'Sun’iy intellekt yordamida köp şaroitli vizual qiyoslaş bajarildi.',
    matches: parsed.matches.map((m) => {
      const rawNum = Number(m.similarityScore) || 0;
      const normalizedScore = rawNum > 0 && rawNum <= 1 ? Math.round(rawNum * 100) : Math.round(rawNum);
      return {
        candidateId: String(m.candidateId),
        similarityScore: Math.max(0, Math.min(99, normalizedScore)),
        isSamePerson: Boolean(m.isSamePerson),
        conditionNote: String(m.conditionNote || '').trim(),
      };
    }),
  };
}

