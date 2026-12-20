import React from 'react';
import { FileCheck2, Printer, X } from 'lucide-react';
import { SafeImage } from './SafeImage.tsx';
import type { BirthCertificateRecord } from '../types.ts';

interface BirthCertificateCardProps {
  certificate: BirthCertificateRecord;
  studentCode?: string;
  photoUrl?: string;
  institutionName?: string;
  homeAddress?: string;
  guardianContact?: string;
  className?: string;
}

export const BirthCertificateCard: React.FC<BirthCertificateCardProps> = ({
  certificate,
  studentCode,
  photoUrl,
  institutionName,
  homeAddress,
  guardianContact,
  className = '',
}) => {
  const resolvedAddress = homeAddress || certificate.homeAddress;
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border-2 border-[#1E5C4A] bg-[#F3FAF6] text-[#102C28] p-5 sm:p-7 ${className}`}
    >
      {/* Subtle geometric institutional frame */}
      <div className="pointer-events-none absolute inset-2 rounded-xl border border-[#2D7A62]/30" />

      {/* Clear Demo watermark */}
      <div className="pointer-events-none select-none absolute inset-0 flex items-center justify-center">
        <span className="text-4xl sm:text-5xl font-extrabold tracking-[0.22em] text-[#1E5C4A]/[0.06] -rotate-12 uppercase">
          NAMUNA · DEMO
        </span>
      </div>

      <div className="relative z-10 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[#1E5C4A]/20 pb-4">
          <div className="space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#1E5C4A]">
              Özbekiston Respublikasi · FHDYo Namuna Hujjati (Demo)
            </div>
            <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-[#0D382B]">
              TUĞILGANLIK HAQIDA GUVOHNOMA
            </h3>
            <div className="text-xs font-mono-tabular font-semibold text-[#1E5C4A]">
              Seriya va raqam: {certificate.seriesNumber}
              {studentCode ? ` · ID: ${studentCode}` : ''}
            </div>
          </div>

          {photoUrl && (
            <div className="w-16 h-20 sm:w-20 sm:h-24 rounded-lg overflow-hidden border border-[#1E5C4A]/40 bg-white shrink-0">
              <SafeImage
                src={photoUrl}
                alt={certificate.fullName}
                className="w-full h-full object-cover"
              />
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 text-xs sm:text-sm">
          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#2D7A62]">
              Familiyasi, ismi, otasining ismi
            </span>
            <span className="font-bold text-[#0D382B]">{certificate.fullName}</span>
          </div>
          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#2D7A62]">
              Tuğilgan sanasi
            </span>
            <span className="font-mono-tabular font-semibold text-[#0D382B]">
              {certificate.dateOfBirth}
            </span>
          </div>
          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#2D7A62]">
              Tuğilgan joyi
            </span>
            <span className="font-medium text-[#102C28]">{certificate.birthPlace}</span>
          </div>
          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#2D7A62]">
              Jinsi / Millati
            </span>
            <span className="font-medium text-[#102C28]">
              {certificate.gender === 'M' ? 'Öğil bola' : 'Qiz bola'} · {certificate.nationality}
            </span>
          </div>
          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#2D7A62]">
              Otasining F.I.Ş.
            </span>
            <span className="font-medium text-[#102C28]">{certificate.fatherName}</span>
          </div>
          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#2D7A62]">
              Onasining F.I.Ş.
            </span>
            <span className="font-medium text-[#102C28]">{certificate.motherName}</span>
          </div>
          {resolvedAddress && (
            <div className="sm:col-span-2">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#2D7A62]">
                Yaşaş manzili
              </span>
              <span className="font-medium text-[#102C28]">{resolvedAddress}</span>
            </div>
          )}
          {guardianContact && (
            <div className="sm:col-span-2">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#2D7A62]">
                Ota-ona / vasiy telefon raqami
              </span>
              <span className="font-mono-tabular font-semibold text-[#0D382B]">
                {guardianContact}
              </span>
            </div>
          )}
          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#2D7A62]">
              Bergan FHDYo bölimi
            </span>
            <span className="font-medium text-[#102C28]">{certificate.fhdYoOffice}</span>
          </div>
          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#2D7A62]">
              Dalolatnoma raqami / Berilgan sana
            </span>
            <span className="font-mono-tabular font-medium text-[#102C28]">
              № {certificate.registryActNumber} · {certificate.issueDate}
            </span>
          </div>
        </div>

        <div className="pt-3 border-t border-[#1E5C4A]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-[#2D7A62]">
          <div className="font-mono-tabular">
            Şaxsiy raqam (Namuna): <strong className="text-[#0D382B]">{certificate.pinflMock}</strong>
          </div>
          {institutionName && <div className="truncate max-w-xs">{institutionName}</div>}
        </div>
      </div>
    </div>
  );
};

interface BirthCertificateModalProps {
  open: boolean;
  onClose: () => void;
  certificate: BirthCertificateRecord | null;
  studentCode?: string;
  photoUrl?: string;
  institutionName?: string;
  homeAddress?: string;
  guardianContact?: string;
}

export const BirthCertificateModal: React.FC<BirthCertificateModalProps> = ({
  open,
  onClose,
  certificate,
  studentCode,
  photoUrl,
  institutionName,
  homeAddress,
  guardianContact,
}) => {
  if (!open || !certificate) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0B1E38]/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white rounded-2xl border border-[#DCE7F3] shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-[#DCE7F3] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-bold text-[#102C50]">
            <FileCheck2 className="w-4 h-4 text-[#16A37A]" />
            <span>Tuğilganlik haqida guvohnoma (Demo nusxa)</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EAF2FA] hover:bg-[#DCE9F7] text-[#123B70] text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              Çop etiş
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#4A607A] hover:bg-[#F1F5FA] cursor-pointer"
              aria-label="Yopiş"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 max-h-[85vh] overflow-y-auto">
          <BirthCertificateCard
            certificate={certificate}
            studentCode={studentCode}
            photoUrl={photoUrl}
            institutionName={institutionName}
            homeAddress={homeAddress}
            guardianContact={guardianContact}
          />
          <p className="text-[11px] text-[#6B829E] mt-3">
            Eslatma: uşbu hujjat sinov va taqdimot maqsadida yaratilgan sunʼiy namuna bölib,
            haqiqiy FHDYo reestri bilan boğlanmagan.
          </p>
        </div>
      </div>
    </div>
  );
};
