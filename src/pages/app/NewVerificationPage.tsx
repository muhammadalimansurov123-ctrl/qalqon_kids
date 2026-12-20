import React, { useState } from 'react';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { DocumentDropzone, type SelectedUploadFile } from '../../components/DocumentDropzone.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest, uploadJsonWithProgress } from '../../lib/api.ts';
import {
  DOC_TYPE_LABELS_UZ,
  type AIAnalysisResult,
  type DocumentRecord,
  type DocumentType,
  type VerificationRequest,
} from '../../types.ts';

interface NewVerificationPageProps {
  onNavigate: (path: string) => void;
  onSuccessToast: (msg: string) => void;
}

export const NewVerificationPage: React.FC<NewVerificationPageProps> = ({
  onNavigate,
  onSuccessToast,
}) => {
  const { session } = useAuth();
  const [fullName, setFullName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [documentType, setDocumentType] = useState<DocumentType>('BIRTH_CERTIFICATE');
  const [documentNumber, setDocumentNumber] = useState('');
  const [issuingAuthority, setIssuingAuthority] = useState('');
  const [expirationDate, setExpirationDate] = useState('');
  const [purpose, setPurpose] = useState('');
  const [legalAuthNumber, setLegalAuthNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedFile, setSelectedFile] = useState<SelectedUploadFile | null>(null);
  const [runImmediateOcr, setRunImmediateOcr] = useState(true);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [processingLabel, setProcessingLabel] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (session?.user.role === 'AUDITOR') {
    return (
      <div className="bg-white border border-[#F3D7A4] rounded-xl p-6 text-sm text-[#A66C14]">
        Auditor rolida yangi tasdiqlash so‘rovini yaratish ruxsati mavjud emas.
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (
      fullName.trim().length < 2 ||
      !dateOfBirth ||
      documentNumber.trim().length < 3 ||
      issuingAuthority.trim().length < 2 ||
      purpose.trim().length < 5 ||
      legalAuthNumber.trim().length < 3
    ) {
      setError('Iltimos, barcha majburiy maydonlarni to‘liq va to‘g‘ri kiriting.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await apiRequest<{ item: VerificationRequest }>('/api/verifications', {
        method: 'POST',
        token: session?.token,
        body: {
          fullName,
          dateOfBirth,
          documentType,
          documentNumber,
          issuingAuthority,
          expirationDate,
          purpose,
          legalAuthNumber,
          notes,
          isDemo: true,
        },
      });

      if (selectedFile) {
        setUploadProgress(0);
        setProcessingLabel('Hujjat yopiq omborga yuklanmoqda...');
        const uploaded = await uploadJsonWithProgress<{ item: DocumentRecord }>('/api/documents', {
          token: session?.token,
          onProgress: (pct) => setUploadProgress(pct),
          body: {
            fileName: selectedFile.name,
            mimeType: selectedFile.mimeType,
            base64Data: selectedFile.base64Data,
            documentType,
            verificationId: created.item.id,
          },
        });

        if (runImmediateOcr) {
          setProcessingLabel('Hujjat tasviri OCR orqali tahlil qilinmoqda...');
          try {
            await apiRequest<{ analysis: AIAnalysisResult }>('/api/ai/analyze', {
              method: 'POST',
              token: session?.token,
              body: {
                documentId: uploaded.item.id,
                verificationId: created.item.id,
              },
            });
          } catch {
            // Verification & document were saved; user can inspect/retry OCR on the detail page
          }
        }
      }

      onSuccessToast(`${created.item.referenceCode} raqamli so‘rov yaratildi.`);
      onNavigate(`/verification/${created.item.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Saqlashda xatolik yuz berdi.');
    } finally {
      setSubmitting(false);
      setUploadProgress(null);
      setProcessingLabel(null);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => onNavigate('/verification')}
          className="p-2 rounded-lg bg-white border border-[#DCE7F3] text-[#123B70] hover:bg-[#EAF2FA] cursor-pointer"
          aria-label="Ortga"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-[#123B70] tracking-tight">
            Yangi shaxsni tasdiqlash so‘rovi
          </h1>
          <p className="text-sm text-[#4A607A]">
            Qonuniy ruxsatnoma asosida hujjat tekshiruvi so‘rovini ro‘yxatdan o‘tkazish
          </p>
        </div>
      </div>

      <div className="bg-[#EAF2FA] border border-[#BFD6EE] rounded-xl p-4 flex items-start gap-3 text-xs text-[#123B70]">
        <ShieldAlert className="w-4 h-4 text-[#2878C7] mt-0.5 shrink-0" />
        <div>
          <strong>Muhim eslatma:</strong> Demo rejimida haqiqiy bolalarning shaxsiy
          ma’lumotlarini kiritmang. Faqat sun’iy namuna ma’lumotlaridan foydalaning.
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-[#FDECEC] border border-[#F5C0C0] text-sm text-[#B53232]">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white border border-[#DCE7F3] rounded-xl p-6 sm:p-8 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-semibold text-[#172B45] mb-1.5">
              To‘liq ismi (F.I.Sh.) *
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Masalan: Jasurbek Olimov (Namuna)"
              className="w-full px-3.5 py-2.5 text-sm border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#172B45] mb-1.5">
              Tug‘ilgan sanasi *
            </label>
            <input
              type="date"
              required
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm font-mono-tabular border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#172B45] mb-1.5">
              Hujjat turi *
            </label>
            <select
              value={documentType}
              onChange={(e) => setDocumentType(e.target.value as DocumentType)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#D5E2F0] rounded-lg bg-white focus:outline-none focus:border-[#2878C7]"
            >
              {Object.entries(DOC_TYPE_LABELS_UZ).map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#172B45] mb-1.5">
              Hujjat seriyasi va raqami *
            </label>
            <input
              type="text"
              required
              value={documentNumber}
              onChange={(e) => setDocumentNumber(e.target.value)}
              placeholder="Masalan: I-TN 992014"
              className="w-full px-3.5 py-2.5 text-sm font-mono-tabular border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#172B45] mb-1.5">
              Hujjatni bergan organ *
            </label>
            <input
              type="text"
              required
              value={issuingAuthority}
              onChange={(e) => setIssuingAuthority(e.target.value)}
              placeholder="Masalan: Toshkent shahar FHDY (Namuna)"
              className="w-full px-3.5 py-2.5 text-sm border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#172B45] mb-1.5">
              Amal qilish muddati
            </label>
            <input
              type="date"
              value={expirationDate}
              onChange={(e) => setExpirationDate(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm font-mono-tabular border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#172B45] mb-1.5">
              Huquqiy ruxsatnoma / asos raqami *
            </label>
            <input
              type="text"
              required
              value={legalAuthNumber}
              onChange={(e) => setLegalAuthNumber(e.target.value)}
              placeholder="Masalan: HUQ-2026-9501"
              className="w-full px-3.5 py-2.5 text-sm font-mono-tabular border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#172B45] mb-1.5">
              Tasdiqlash maqsadi *
            </label>
            <input
              type="text"
              required
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="Masalan: Vasiylik hujjatlarini rasmiylashtirish"
              className="w-full px-3.5 py-2.5 text-sm border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#172B45] mb-1.5">
            Qo‘shimcha izohlar
          </label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Xodim uchun muhim eslatmalar..."
            className="w-full px-3.5 py-2.5 text-sm border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
          />
        </div>

        <div className="space-y-3">
          <label className="block text-xs font-semibold text-[#123B70]">
            Hujjat tasviri yoki PDF faylini biriktirish (ixtiyoriy — JPG, JPEG, PNG, WebP, PDF)
          </label>
          <DocumentDropzone
            selectedFile={selectedFile}
            onFileSelected={setSelectedFile}
            uploadProgress={uploadProgress}
            processingLabel={processingLabel}
            disabled={submitting}
          />
          {selectedFile && (
            <label className="inline-flex items-center gap-2 text-xs text-[#172B45] cursor-pointer">
              <input
                type="checkbox"
                checked={runImmediateOcr}
                onChange={(e) => setRunImmediateOcr(e.target.checked)}
                disabled={submitting}
                className="rounded border-[#D5E2F0] text-[#123B70]"
              />
              So‘rov saqlangandan so‘ng hujjatni darhol AI OCR tahlilidan o‘tkazish
            </label>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            disabled={submitting}
            onClick={() => onNavigate('/verification')}
            className="px-4 py-2.5 border border-[#D5E2F0] text-sm font-medium text-[#4A607A] rounded-lg hover:bg-[#F6F9FD] cursor-pointer"
          >
            Bekor qilish
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2.5 bg-[#123B70] hover:bg-[#0D2C54] disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
          >
            {submitting ? 'Saqlanmoqda...' : 'So‘rovni yaratish'}
          </button>
        </div>
      </form>
    </div>
  );
};
