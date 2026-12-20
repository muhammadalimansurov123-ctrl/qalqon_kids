import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  FolderOpen,
  Lock,
  XCircle,
} from 'lucide-react';
import {
  CASE_STATUS_LABELS_UZ,
  DOC_REVIEW_LABELS_UZ,
  INQUIRY_STATUS_LABELS_UZ,
  OCR_OUTCOME_LABELS_UZ,
  STUDENT_STATUS_LABELS_UZ,
  VERIFICATION_STATUS_LABELS_UZ,
  type CaseStatus,
  type DocumentReviewStatus,
  type InquiryStatus,
  type OCRReviewOutcome,
  type StudentProfileStatus,
  type VerificationStatus,
} from '../types.ts';

export const VerificationStatusBadge: React.FC<{ status: VerificationStatus }> = ({ status }) => {
  const styles: Record<VerificationStatus, { text: string; bg: string; border: string; icon: React.ReactNode }> = {
    PENDING: {
      text: 'text-[#4A607A]',
      bg: 'bg-[#F1F5FA]',
      border: 'border-[#D5E2F0]',
      icon: <Clock className="w-3.5 h-3.5" />,
    },
    UNDER_REVIEW: {
      text: 'text-[#123B70]',
      bg: 'bg-[#EAF2FA]',
      border: 'border-[#BFD6EE]',
      icon: <Eye className="w-3.5 h-3.5" />,
    },
    VERIFIED: {
      text: 'text-[#127A5B]',
      bg: 'bg-[#E8F7F2]',
      border: 'border-[#B6E6D6]',
      icon: <CheckCircle2 className="w-3.5 h-3.5" />,
    },
    REVIEW_REQUIRED: {
      text: 'text-[#A66C14]',
      bg: 'bg-[#FDF5E7]',
      border: 'border-[#F3D7A4]',
      icon: <AlertTriangle className="w-3.5 h-3.5" />,
    },
    UNABLE_TO_VERIFY: {
      text: 'text-[#B53232]',
      bg: 'bg-[#FDECEC]',
      border: 'border-[#F5C0C0]',
      icon: <XCircle className="w-3.5 h-3.5" />,
    },
  };

  const cfg = styles[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 ${cfg.bg} ${cfg.text} ${cfg.border}`}
    >
      {cfg.icon}
      {VERIFICATION_STATUS_LABELS_UZ[status]}
    </span>
  );
};

export const CaseStatusBadge: React.FC<{ status: CaseStatus }> = ({ status }) => {
  const styles: Record<CaseStatus, { text: string; bg: string; border: string; icon: React.ReactNode }> = {
    OPEN: {
      text: 'text-[#123B70]',
      bg: 'bg-[#EAF2FA]',
      border: 'border-[#BFD6EE]',
      icon: <FolderOpen className="w-3.5 h-3.5" />,
    },
    IN_PROGRESS: {
      text: 'text-[#2878C7]',
      bg: 'bg-[#EDF5FD]',
      border: 'border-[#C4DEF8]',
      icon: <Clock className="w-3.5 h-3.5" />,
    },
    WAITING_FOR_REVIEW: {
      text: 'text-[#A66C14]',
      bg: 'bg-[#FDF5E7]',
      border: 'border-[#F3D7A4]',
      icon: <AlertTriangle className="w-3.5 h-3.5" />,
    },
    CLOSED: {
      text: 'text-[#127A5B]',
      bg: 'bg-[#E8F7F2]',
      border: 'border-[#B6E6D6]',
      icon: <Lock className="w-3.5 h-3.5" />,
    },
  };

  const cfg = styles[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 ${cfg.bg} ${cfg.text} ${cfg.border}`}
    >
      {cfg.icon}
      {CASE_STATUS_LABELS_UZ[status]}
    </span>
  );
};

export const DocumentStatusBadge: React.FC<{ status: DocumentReviewStatus }> = ({ status }) => {
  const styles: Record<DocumentReviewStatus, { text: string; bg: string; border: string; icon: React.ReactNode }> = {
    AWAITING_REVIEW: {
      text: 'text-[#123B70]',
      bg: 'bg-[#EAF2FA]',
      border: 'border-[#BFD6EE]',
      icon: <Clock className="w-3.5 h-3.5" />,
    },
    REVIEWED: {
      text: 'text-[#127A5B]',
      bg: 'bg-[#E8F7F2]',
      border: 'border-[#B6E6D6]',
      icon: <CheckCircle2 className="w-3.5 h-3.5" />,
    },
    FLAGGED: {
      text: 'text-[#A66C14]',
      bg: 'bg-[#FDF5E7]',
      border: 'border-[#F3D7A4]',
      icon: <AlertTriangle className="w-3.5 h-3.5" />,
    },
    ARCHIVED: {
      text: 'text-[#4A607A]',
      bg: 'bg-[#F1F5FA]',
      border: 'border-[#D5E2F0]',
      icon: <Lock className="w-3.5 h-3.5" />,
    },
  };

  const cfg = styles[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 ${cfg.bg} ${cfg.text} ${cfg.border}`}
    >
      {cfg.icon}
      {DOC_REVIEW_LABELS_UZ[status]}
    </span>
  );
};

export const OCRReviewOutcomeBadge: React.FC<{ outcome: OCRReviewOutcome }> = ({ outcome }) => {
  const styles: Record<OCRReviewOutcome, { text: string; bg: string; border: string; icon: React.ReactNode }> = {
    DATA_EXTRACTED: {
      text: 'text-[#127A5B]',
      bg: 'bg-[#E8F7F2]',
      border: 'border-[#B6E6D6]',
      icon: <CheckCircle2 className="w-3.5 h-3.5" />,
    },
    REVIEW_REQUIRED: {
      text: 'text-[#A66C14]',
      bg: 'bg-[#FDF5E7]',
      border: 'border-[#F3D7A4]',
      icon: <AlertTriangle className="w-3.5 h-3.5" />,
    },
    INSUFFICIENT_IMAGE_QUALITY: {
      text: 'text-[#B53232]',
      bg: 'bg-[#FDECEC]',
      border: 'border-[#F5C0C0]',
      icon: <AlertTriangle className="w-3.5 h-3.5" />,
    },
    UNABLE_TO_READ: {
      text: 'text-[#B53232]',
      bg: 'bg-[#FDECEC]',
      border: 'border-[#F5C0C0]',
      icon: <XCircle className="w-3.5 h-3.5" />,
    },
  };

  const cfg = styles[outcome];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 ${cfg.bg} ${cfg.text} ${cfg.border}`}
    >
      {cfg.icon}
      <span>{OCR_OUTCOME_LABELS_UZ[outcome]}</span>
      <span className="font-mono-tabular text-[10px] opacity-80">({outcome})</span>
    </span>
  );
};

export const StudentStatusBadge: React.FC<{ status: StudentProfileStatus }> = ({ status }) => {
  const styles: Record<StudentProfileStatus, { text: string; bg: string; border: string; icon: React.ReactNode }> = {
    ACTIVE: {
      text: 'text-[#127A5B]',
      bg: 'bg-[#E8F7F2]',
      border: 'border-[#B6E6D6]',
      icon: <CheckCircle2 className="w-3.5 h-3.5" />,
    },
    PENDING_REVIEW: {
      text: 'text-[#A66C14]',
      bg: 'bg-[#FDF5E7]',
      border: 'border-[#F3D7A4]',
      icon: <Clock className="w-3.5 h-3.5" />,
    },
    ARCHIVED: {
      text: 'text-[#4A607A]',
      bg: 'bg-[#F1F5FA]',
      border: 'border-[#D5E2F0]',
      icon: <Lock className="w-3.5 h-3.5" />,
    },
  };

  const cfg = styles[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 ${cfg.bg} ${cfg.text} ${cfg.border}`}
    >
      {cfg.icon}
      {STUDENT_STATUS_LABELS_UZ[status]}
    </span>
  );
};

export const InquiryStatusBadge: React.FC<{ status: InquiryStatus }> = ({ status }) => {
  const styles: Record<InquiryStatus, { text: string; bg: string; border: string; icon: React.ReactNode }> = {
    NEW: {
      text: 'text-[#123B70]',
      bg: 'bg-[#EAF2FA]',
      border: 'border-[#BFD6EE]',
      icon: <FolderOpen className="w-3.5 h-3.5" />,
    },
    UNDER_REVIEW: {
      text: 'text-[#2878C7]',
      bg: 'bg-[#EDF5FD]',
      border: 'border-[#C4DEF8]',
      icon: <Eye className="w-3.5 h-3.5" />,
    },
    WAITING_FOR_INFORMATION: {
      text: 'text-[#A66C14]',
      bg: 'bg-[#FDF5E7]',
      border: 'border-[#F3D7A4]',
      icon: <AlertTriangle className="w-3.5 h-3.5" />,
    },
    COMPLETED: {
      text: 'text-[#127A5B]',
      bg: 'bg-[#E8F7F2]',
      border: 'border-[#B6E6D6]',
      icon: <CheckCircle2 className="w-3.5 h-3.5" />,
    },
    CLOSED: {
      text: 'text-[#4A607A]',
      bg: 'bg-[#F1F5FA]',
      border: 'border-[#D5E2F0]',
      icon: <Lock className="w-3.5 h-3.5" />,
    },
  };

  const cfg = styles[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 ${cfg.bg} ${cfg.text} ${cfg.border}`}
    >
      {cfg.icon}
      {INQUIRY_STATUS_LABELS_UZ[status]}
    </span>
  );
};
