export type UserRole =
  | 'EDUCATION_ADMIN'
  | 'LAW_ENFORCEMENT'
  | 'SUPER_ADMIN'
  | 'AUDITOR'
  | 'OFFICER';

export type AccountStatus = 'ACTIVE' | 'SUSPENDED' | 'PENDING';

export type InstitutionType = 'SCHOOL' | 'LAW_ENFORCEMENT' | 'OVERSIGHT';
export type InstitutionStatus = 'ACTIVE' | 'INACTIVE';

export interface Institution {
  id: string;
  code: string;
  name: string;
  type: InstitutionType;
  region: string;
  address: string;
  directorName: string;
  status: InstitutionStatus;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

export type StudentProfileStatus = 'ACTIVE' | 'PENDING_REVIEW' | 'ARCHIVED';

export interface BirthCertificateRecord {
  seriesNumber: string;
  fullName: string;
  dateOfBirth: string;
  birthPlace: string;
  homeAddress?: string;
  gender: 'M' | 'F';
  nationality: string;
  fatherName: string;
  motherName: string;
  fhdYoOffice: string;
  issueDate: string;
  registryActNumber: string;
  pinflMock: string;
}

export type OfficerDecisionType =
  | 'MISSING_SEARCH'
  | 'CASE_OPENING'
  | 'GUARDIAN_NOTIFY'
  | 'PROTECTION_REFERRAL'
  | 'ADDITIONAL_CHECK';

export type OfficerDecisionStatus = 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'CLOSED';

export interface OfficerDecisionRecord {
  id: string;
  decisionRef: string;
  studentId: string;
  studentCode: string;
  fullName: string;
  institutionName: string;
  photoUrl?: string;
  decisionType: OfficerDecisionType;
  legalBasis: string;
  summary: string;
  status: OfficerDecisionStatus;
  analysisId?: string;
  createdByUid: string;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface StudentProfile {
  id: string;
  studentCode: string;
  fullName: string;
  dateOfBirth: string;
  institutionId: string;
  institutionName: string;
  className: string;
  homeAddress?: string;
  guardianContact: string;
  photoUrl?: string;
  photoDocId?: string;
  birthCertificate?: BirthCertificateRecord;
  status: StudentProfileStatus;
  notes?: string;
  isDemo: boolean;
  createdByUid: string;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
}

export type InquiryStatus =
  | 'NEW'
  | 'UNDER_REVIEW'
  | 'WAITING_FOR_INFORMATION'
  | 'COMPLETED'
  | 'CLOSED';

export type InquiryReviewDecision =
  | 'APPROVED_FOR_CLOSURE'
  | 'REQUEST_ADDITIONAL_INFO'
  | 'CONFIRMED_MATCH_DEMO'
  | 'NO_MATCH_DEMO'
  | 'NOTE_ONLY';

export interface InquiryReview {
  id: string;
  inquiryId: string;
  reviewerUid: string;
  reviewerName: string;
  decision: InquiryReviewDecision;
  notes: string;
  createdAt: string;
}

export interface IncidentInquiry {
  id: string;
  incidentRef: string;
  legalAuthNumber: string;
  purpose: string;
  description: string;
  incidentDate: string;
  status: InquiryStatus;
  institutionId?: string;
  institutionName?: string;
  authorizedStudentId?: string;
  authorizedStudentCode?: string;
  testImageDocId?: string;
  documentIds: string[];
  assignedOfficerUid: string;
  assignedOfficerName: string;
  createdByUid: string;
  createdByName: string;
  reviews: InquiryReview[];
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DemoFaceCandidate {
  candidateId: string;
  studentCode: string;
  fullName: string;
  dateOfBirth?: string;
  homeAddress?: string;
  guardianContact?: string;
  institutionId?: string;
  institutionName: string;
  className: string;
  portraitUrl: string;
  birthCertificate?: BirthCertificateRecord;
  simulatedConfidence: number;
  matchLabel: string;
  notes: string;
  comparisonNote?: string;
  isExactDemoAssetMatch?: boolean;
}

export interface DemoFaceAnalysisResult {
  id: string;
  fileName: string;
  mimeType: string;
  uploadedPreviewDataUrl?: string;
  inquiryId?: string;
  isDemo: true;
  disclaimer: string;
  analysisMethod?: 'EXACT_HASH' | 'GEMINI_INVARIANT_VISION' | 'DEMO_FALLBACK';
  analysisSummary?: string;
  candidates: DemoFaceCandidate[];
  reviewDecision?: 'ACCEPT_FOR_INQUIRY' | 'FLAG_FOR_REVIEW' | 'NO_MATCH_CONFIRMED';
  reviewNote?: string;
  reviewedByUid?: string;
  reviewedByName?: string;
  reviewedAt?: string;
  analyzedByUid: string;
  analyzedByName: string;
  createdAt: string;
}

export interface RolePermissionEntry {
  role: UserRole;
  canManageStudents: boolean;
  canViewOwnSchoolOnly: boolean;
  canCreateInquiries: boolean;
  canViewStudentWithInquiry: boolean;
  canRunDemoFaceAnalysis: boolean;
  canManageInstitutions: boolean;
  canManageUsers: boolean;
  canViewAuditLogs: boolean;
  canExportReports: boolean;
  canEditSettings: boolean;
  updatedAt: string;
}

export type RolePermissionMatrix = Record<UserRole, RolePermissionEntry>;

export type VerificationStatus =
  | 'PENDING'
  | 'UNDER_REVIEW'
  | 'VERIFIED'
  | 'REVIEW_REQUIRED'
  | 'UNABLE_TO_VERIFY';

export type DocumentType =
  | 'BIRTH_CERTIFICATE'
  | 'GUARDIAN_ID'
  | 'SCHOOL_ENROLLMENT'
  | 'PASSPORT_ID'
  | 'COURT_AUTHORIZATION';

export type DocumentReviewStatus =
  | 'AWAITING_REVIEW'
  | 'REVIEWED'
  | 'FLAGGED'
  | 'ARCHIVED';

export type CaseStatus =
  | 'OPEN'
  | 'IN_PROGRESS'
  | 'WAITING_FOR_REVIEW'
  | 'CLOSED';

export type CasePriority = 'NORMAL' | 'HIGH' | 'URGENT';

export type PortalType = 'TEACHER' | 'STAFF' | 'ADMIN';

export interface OfficerPermit {
  id: string;
  permitNumber: string;
  role: 'LAW_ENFORCEMENT' | 'AUDITOR' | 'OFFICER';
  institutionId: string;
  department: string;
  issuedToName?: string;
  assignedToUid?: string;
  status: 'ACTIVE' | 'REVOKED';
  createdAt: string;
}

export interface StaffUser {
  id: string;
  uid: string;
  fullName: string;
  email: string;
  role: UserRole;
  institutionId?: string;
  institutionName?: string;
  department: string;
  permitNumber?: string;
  status: AccountStatus;
  twoFactorEnabled: boolean;
  avatarUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface VerificationRequest {
  id: string;
  referenceCode: string;
  fullName: string;
  dateOfBirth: string;
  documentType: DocumentType;
  documentNumber: string;
  issuingAuthority: string;
  expirationDate: string;
  purpose: string;
  legalAuthNumber: string;
  notes: string;
  status: VerificationStatus;
  isDemo: boolean;
  createdByUid: string;
  createdByName: string;
  reviewedByUid?: string;
  reviewedByName?: string;
  decisionNote?: string;
  latestAnalysisId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentRecord {
  id: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  documentType: DocumentType;
  studentId?: string;
  institutionId?: string;
  inquiryId?: string;
  verificationId?: string;
  caseId?: string;
  reviewStatus: DocumentReviewStatus;
  storageRef: string;
  retentionUntil: string;
  uploadedByUid: string;
  uploadedByName: string;
  isDemo: boolean;
  previewText?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CaseNote {
  id: string;
  caseId: string;
  authorUid: string;
  authorName: string;
  content: string;
  createdAt: string;
}

export interface CaseRecord {
  id: string;
  caseNumber: string;
  title: string;
  description: string;
  status: CaseStatus;
  priority: CasePriority;
  assignedOfficerUid: string;
  assignedOfficerName: string;
  createdByUid: string;
  verificationIds: string[];
  documentIds: string[];
  notes: CaseNote[];
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

export type OCRReviewOutcome =
  | 'DATA_EXTRACTED'
  | 'REVIEW_REQUIRED'
  | 'INSUFFICIENT_IMAGE_QUALITY'
  | 'UNABLE_TO_READ';

export interface OCRFieldDiscrepancy {
  field:
    | 'fullName'
    | 'dateOfBirth'
    | 'documentType'
    | 'documentNumber'
    | 'issuingAuthority'
    | 'expirationDate';
  label: string;
  submittedValue: string;
  extractedValue: string;
  matches: boolean;
  status: 'MATCH' | 'MISMATCH' | 'UNREADABLE' | 'NOT_SUBMITTED';
}

export interface AIAnalysisResult {
  id: string;
  documentId?: string;
  verificationId?: string;
  fileName?: string;
  mimeType?: string;
  mode: 'GEMINI_LIVE' | 'DEMO_FALLBACK';
  extractedFields: {
    fullName?: string;
    dateOfBirth?: string;
    documentType?: string;
    documentNumber?: string;
    issuingAuthority?: string;
    expirationDate?: string;
    rawTextPreview?: string;
  };
  fullExtractedText?: string;
  missingFields: string[];
  discrepancies?: OCRFieldDiscrepancy[];
  qualityScore: number;
  qualityAssessment: string;
  expirationCheck: string;
  consistencyWarnings: string[];
  confidenceLevel: 'HIGH' | 'MEDIUM' | 'LOW';
  reviewOutcome: OCRReviewOutcome;
  humanReviewRecommendation: string;
  advisoryNotice: string;
  manualCorrections?: Partial<AIAnalysisResult['extractedFields']>;
  correctedByUid?: string;
  correctedByName?: string;
  correctedAt?: string;
  reviewNote?: string;
  analyzedByUid: string;
  analyzedByName: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  eventType: string;
  actorUid: string;
  actorName: string;
  actorRole: UserRole | 'SYSTEM';
  relatedRecordId?: string;
  relatedRecordType?: string;
  accessPurpose?: string;
  description: string;
  isDemo: boolean;
  createdAt: string;
}

export interface SystemSettings {
  id: string;
  retentionDays: number;
  maxUploadSizeMb: number;
  requireTwoFactorForAdmins: boolean;
  requireLegalAuthRef: boolean;
  sessionTimeoutMinutes: number;
  privacyNoticeText: string;
  updatedByUid: string;
  updatedAt: string;
}

export interface AuthSession {
  mode: 'DEMO' | 'FIREBASE';
  token: string;
  user: StaffUser;
  expiresAt: string;
}

export const ROLE_LABELS_UZ: Record<UserRole, string> = {
  EDUCATION_ADMIN: 'Taʼlim muassasasi maʼmuri',
  LAW_ENFORCEMENT: 'Huquq-tartibot xodimi',
  SUPER_ADMIN: 'Super Administrator',
  AUDITOR: 'Içki auditor',
  OFFICER: 'Tasdiqlaş xodimi',
};

export const INSTITUTION_TYPE_LABELS_UZ: Record<InstitutionType, string> = {
  SCHOOL: 'Taʼlim muassasasi',
  LAW_ENFORCEMENT: 'Huquq-tartibot bölinmasi',
  OVERSIGHT: 'Nazorat va audit idorasi',
};

export const STUDENT_STATUS_LABELS_UZ: Record<StudentProfileStatus, string> = {
  ACTIVE: 'Faol yozuv',
  PENDING_REVIEW: 'Tekşiruv kutilmoqda',
  ARCHIVED: 'Arxivlangan',
};

export const INQUIRY_STATUS_LABELS_UZ: Record<InquiryStatus, string> = {
  NEW: 'Yangi sörov',
  UNDER_REVIEW: 'Körib çiqilmoqda',
  WAITING_FOR_INFORMATION: 'Maʼlumot kutilmoqda',
  COMPLETED: 'Yakunlangan',
  CLOSED: 'Yopilgan',
};

export const INQUIRY_DECISION_LABELS_UZ: Record<InquiryReviewDecision, string> = {
  APPROVED_FOR_CLOSURE: 'Yopişga tavsiya etildi',
  REQUEST_ADDITIONAL_INFO: 'Qöşimça maʼlumot söraldi',
  CONFIRMED_MATCH_DEMO: 'Demo moslik tasdiqlandi',
  NO_MATCH_DEMO: 'Demo moslik topilmadi',
  NOTE_ONLY: 'Xizmat izohi',
};

export const VERIFICATION_STATUS_LABELS_UZ: Record<VerificationStatus, string> = {
  PENDING: 'Kutilmoqda',
  UNDER_REVIEW: 'Körib çiqilmoqda',
  VERIFIED: 'Tasdiqlandi',
  REVIEW_REQUIRED: 'Qöşimça tekşiruv',
  UNABLE_TO_VERIFY: 'Tasdiqlab bölmadi',
};

export const CASE_STATUS_LABELS_UZ: Record<CaseStatus, string> = {
  OPEN: 'Oçiq',
  IN_PROGRESS: 'Jarayonda',
  WAITING_FOR_REVIEW: 'Tekşiruv kutmoqda',
  CLOSED: 'Yopilgan',
};

export const DOC_TYPE_LABELS_UZ: Record<DocumentType, string> = {
  BIRTH_CERTIFICATE: 'Tuğilganlik haqida guvohnoma',
  GUARDIAN_ID: 'Vasiy / ota-ona şaxsiy hujjati',
  SCHOOL_ENROLLMENT: 'Taʼlim muassasasi maʼlumotnomasi',
  PASSPORT_ID: 'Şaxsni tasdiqlovçi ID karta',
  COURT_AUTHORIZATION: 'Vakolatli organ ruxsatnomasi',
};

export const DOC_REVIEW_LABELS_UZ: Record<DocumentReviewStatus, string> = {
  AWAITING_REVIEW: 'Tekşiruv kutmoqda',
  REVIEWED: 'Körib çiqildi',
  FLAGGED: 'Aniqlaştiriş zarur',
  ARCHIVED: 'Arxivlangan',
};

export const OCR_OUTCOME_LABELS_UZ: Record<OCRReviewOutcome, string> = {
  DATA_EXTRACTED: 'Maʼlumotlar ajratildi',
  REVIEW_REQUIRED: 'Qöşimça tekşiruv zarur',
  INSUFFICIENT_IMAGE_QUALITY: 'Tasvir sifati yetarli emas',
  UNABLE_TO_READ: 'Matnni öqib bölmadi',
};

export const OFFICER_DECISION_TYPE_LABELS_UZ: Record<OfficerDecisionType, string> = {
  MISSING_SEARCH: 'Voyaga yetmaganni qidiruvga beriş',
  CASE_OPENING: 'Tergov / Iş hujjatini oçiş (Demo)',
  GUARDIAN_NOTIFY: 'Ota-onaga / vasiyga xabar beriş va topşiriş',
  PROTECTION_REFERRAL: 'Ijtimoiy-huquqiy himoya va nazoratga oliş',
  ADDITIONAL_CHECK: 'Hujjat va maʼlumotlarni qöşimça tekşiriş',
};

export const OFFICER_DECISION_STATUS_LABELS_UZ: Record<OfficerDecisionStatus, string> = {
  OPEN: 'Oçiq',
  IN_PROGRESS: 'Ijroda',
  COMPLETED: 'Bajarilgan',
  CLOSED: 'Yopilgan',
};
