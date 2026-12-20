import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Download,
  Eye,
  FileSearch,
  PencilLine,
  Save,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { DocumentDropzone, type SelectedUploadFile } from '../../components/DocumentDropzone.tsx';
import { ProtectedDocumentPreview } from '../../components/ProtectedDocumentPreview.tsx';
import {
  DocumentStatusBadge,
  OCRReviewOutcomeBadge,
  VerificationStatusBadge,
} from '../../components/StatusIndicator.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest, downloadProtectedFile, uploadJsonWithProgress } from '../../lib/api.ts';
import {
  DOC_TYPE_LABELS_UZ,
  OCR_OUTCOME_LABELS_UZ,
  VERIFICATION_STATUS_LABELS_UZ,
  type AIAnalysisResult,
  type DocumentRecord,
  type OCRReviewOutcome,
  type VerificationRequest,
  type VerificationStatus,
} from '../../types.ts';

interface VerificationDetailPageProps {
  verificationId: string;
  onNavigate: (path: string) => void;
  onSuccessToast: (msg: string) => void;
}

export const VerificationDetailPage: React.FC<VerificationDetailPageProps> = ({
  verificationId,
  onNavigate,
  onSuccessToast,
}) => {
  const { session } = useAuth();
  const [item, setItem] = useState<VerificationRequest | null>(null);
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [analyses, setAnalyses] = useState<AIAnalysisResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Upload & OCR state
  const [selectedFile, setSelectedFile] = useState<SelectedUploadFile | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [processingLabel, setProcessingLabel] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);
  const [activePreviewDocId, setActivePreviewDocId] = useState<string | null>(null);

  // Manual OCR correction & review state
  const [editFields, setEditFields] = useState<{
    fullName: string;
    dateOfBirth: string;
    documentType: string;
    documentNumber: string;
    issuingAuthority: string;
    expirationDate: string;
  }>({
    fullName: '',
    dateOfBirth: '',
    documentType: '',
    documentNumber: '',
    issuingAuthority: '',
    expirationDate: '',
  });
  const [ocrOutcome, setOcrOutcome] = useState<OCRReviewOutcome>('DATA_EXTRACTED');
  const [ocrReviewNote, setOcrReviewNote] = useState('');
  const [savingOcrReview, setSavingOcrReview] = useState(false);

  // Human final verification decision state
  const [decisionStatus, setDecisionStatus] = useState<VerificationStatus>('UNDER_REVIEW');
  const [decisionNote, setDecisionNote] = useState('');
  const [savingDecision, setSavingDecision] = useState(false);

  const syncAnalysisForm = (analysis?: AIAnalysisResult) => {
    if (!analysis) return;
    const merged = {
      ...analysis.extractedFields,
      ...analysis.manualCorrections,
    };
    setEditFields({
      fullName: merged.fullName || 'Aniqlanmadi',
      dateOfBirth: merged.dateOfBirth || 'Aniqlanmadi',
      documentType: merged.documentType || 'Aniqlanmadi',
      documentNumber: merged.documentNumber || 'Aniqlanmadi',
      issuingAuthority: merged.issuingAuthority || 'Aniqlanmadi',
      expirationDate: merged.expirationDate || 'Aniqlanmadi',
    });
    setOcrOutcome(analysis.reviewOutcome || 'REVIEW_REQUIRED');
    setOcrReviewNote(analysis.reviewNote || '');
  };

  const loadDetails = useCallback(async () => {
    if (!session?.token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{
        item: VerificationRequest;
        documents: DocumentRecord[];
        analyses: AIAnalysisResult[];
      }>(`/api/verifications/${verificationId}`, { token: session.token });
      setItem(res.item);
      setDocuments(res.documents);
      setAnalyses(res.analyses);
      setDecisionStatus(res.item.status);
      setDecisionNote(res.item.decisionNote || '');
      if (res.analyses[0]) {
        syncAnalysisForm(res.analyses[0]);
      }
      if (res.analyses[0]?.documentId) {
        setActivePreviewDocId(res.analyses[0].documentId);
      } else if (res.documents[0]?.id) {
        setActivePreviewDocId(res.documents[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tafsilotlarni yuklashda xatolik.');
    } finally {
      setLoading(false);
    }
  }, [session?.token, verificationId]);

  useEffect(() => {
    void loadDetails();
  }, [loadDetails]);

  const canModify = session?.user.role !== 'AUDITOR';

  const handleUploadAndAnalyze = async () => {
    if (!selectedFile || !item || !session?.token) return;
    setError(null);
    setAiNotice(null);
    setAnalyzing(true);
    setUploadProgress(0);
    setProcessingLabel('Hujjat yopiq saqlash omboriga yuklanmoqda...');

    try {
      const uploaded = await uploadJsonWithProgress<{ item: DocumentRecord }>('/api/documents', {
        token: session.token,
        onProgress: (pct) => setUploadProgress(pct),
        body: {
          fileName: selectedFile.name,
          mimeType: selectedFile.mimeType,
          base64Data: selectedFile.base64Data,
          documentType: item.documentType,
          verificationId: item.id,
        },
      });

      setProcessingLabel('Tasvir OCR orqali tahlil qilinmoqda...');
      const aiRes = await apiRequest<{ analysis: AIAnalysisResult; notice?: string }>(
        '/api/ai/analyze',
        {
          method: 'POST',
          token: session.token,
          body: {
            fileName: selectedFile.name,
            mimeType: selectedFile.mimeType,
            base64Data: selectedFile.base64Data,
            documentId: uploaded.item.id,
            verificationId: item.id,
            expectedContext: {
              fullName: item.fullName,
              dateOfBirth: item.dateOfBirth,
              documentType: item.documentType,
              documentNumber: item.documentNumber,
              issuingAuthority: item.issuingAuthority,
              expirationDate: item.expirationDate,
            },
          },
        },
      );

      if (aiRes.notice) setAiNotice(aiRes.notice);
      setSelectedFile(null);
      setActivePreviewDocId(uploaded.item.id);
      onSuccessToast('Hujjat yuklandi va OCR tahlili yakunlandi.');
      await loadDetails();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Hujjatni tahlil qilishda xatolik.');
    } finally {
      setAnalyzing(false);
      setUploadProgress(null);
      setProcessingLabel(null);
    }
  };

  const handleAnalyzeStoredDocument = async (docRecord: DocumentRecord) => {
    if (!item || !session?.token) return;
    setAnalyzing(true);
    setError(null);
    setAiNotice(null);
    try {
      const aiRes = await apiRequest<{ analysis: AIAnalysisResult; notice?: string }>(
        '/api/ai/analyze',
        {
          method: 'POST',
          token: session.token,
          body: {
            documentId: docRecord.id,
            verificationId: item.id,
          },
        },
      );
      if (aiRes.notice) setAiNotice(aiRes.notice);
      setActivePreviewDocId(docRecord.id);
      onSuccessToast(`${docRecord.fileName} uchun OCR tahlili bajarildi.`);
      await loadDetails();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OCR tahlilida xatolik.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSaveOcrReview = async (requestAdditionalReview: boolean) => {
    if (!latestAnalysis || !session?.token) return;
    setSavingOcrReview(true);
    setError(null);
    try {
      const targetOutcome: OCRReviewOutcome = requestAdditionalReview ? 'REVIEW_REQUIRED' : ocrOutcome;
      await apiRequest(`/api/ai/analyses/${latestAnalysis.id}/review`, {
        method: 'PATCH',
        token: session.token,
        body: {
          reviewOutcome: targetOutcome,
          reviewNote: ocrReviewNote,
          requestVerificationReview: requestAdditionalReview,
          manualCorrections: editFields,
        },
      });
      onSuccessToast(
        requestAdditionalReview
          ? 'Qo‘shimcha tekshiruv so‘raldi va audit jurnaliga yozildi.'
          : 'OCR tuzatishlari va tekshiruv natijasi saqlandi.',
      );
      await loadDetails();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OCR tekshiruvini saqlashda xatolik.');
    } finally {
      setSavingOcrReview(false);
    }
  };

  const handleSaveDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!item || !session?.token) return;
    setSavingDecision(true);
    setError(null);
    try {
      await apiRequest(`/api/verifications/${item.id}/status`, {
        method: 'PATCH',
        token: session.token,
        body: {
          status: decisionStatus,
          decisionNote,
        },
      });
      onSuccessToast('Tasdiqlash qarori saqlandi va audit jurnaliga yozildi.');
      await loadDetails();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Qarorni saqlashda xatolik.');
    } finally {
      setSavingDecision(false);
    }
  };

  if (loading) {
    return <div className="p-8 bg-white border border-[#DCE7F3] rounded-xl text-sm">Yuklanmoqda...</div>;
  }

  if (!item) {
    return (
      <div className="p-8 bg-white border border-[#F5C0C0] rounded-xl text-sm text-[#B53232]">
        {error || 'Tasdiqlash so‘rovi topilmadi.'}
      </div>
    );
  }

  const latestAnalysis = analyses[0];
  const previewDoc =
    documents.find((d) => d.id === activePreviewDocId) ||
    (latestAnalysis?.documentId ? documents.find((d) => d.id === latestAnalysis.documentId) : undefined) ||
    documents[0];

  const mismatchCount =
    latestAnalysis?.discrepancies?.filter((d) => d.status === 'MISMATCH').length ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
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
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-bold text-[#123B70] font-mono-tabular">
                {item.referenceCode}
              </h1>
              <VerificationStatusBadge status={item.status} />
            </div>
            <p className="text-sm text-[#4A607A]">{item.fullName}</p>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-[#FDECEC] border border-[#F5C0C0] text-sm text-[#B53232]">
          {error}
        </div>
      )}

      {aiNotice && (
        <div className="p-4 rounded-xl bg-[#FDF5E7] border border-[#F3D7A4] text-xs text-[#A66C14]">
          {aiNotice}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left: Request Info, Upload Dropzone & Attached Documents */}
        <div className="xl:col-span-5 space-y-6">
          <div className="bg-white border border-[#DCE7F3] rounded-xl p-6">
            <h2 className="text-base font-bold text-[#123B70] mb-4">So‘rov ma’lumotlari</h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-xs text-[#6B829E]">To‘liq ismi</dt>
                <dd className="font-semibold text-[#172B45] mt-0.5">{item.fullName}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B829E]">Tug‘ilgan sanasi</dt>
                <dd className="font-mono-tabular font-medium mt-0.5">{item.dateOfBirth}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B829E]">Hujjat turi</dt>
                <dd className="font-medium mt-0.5">{DOC_TYPE_LABELS_UZ[item.documentType]}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B829E]">Hujjat raqami</dt>
                <dd className="font-mono-tabular font-medium mt-0.5">{item.documentNumber}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B829E]">Bergan organ</dt>
                <dd className="font-medium mt-0.5">{item.issuingAuthority}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B829E]">Amal qilish muddati</dt>
                <dd className="font-mono-tabular font-medium mt-0.5">
                  {item.expirationDate || 'Ko‘rsatilmagan'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B829E]">Huquqiy asos raqami</dt>
                <dd className="font-mono-tabular font-semibold text-[#2878C7] mt-0.5">
                  {item.legalAuthNumber}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B829E]">Yaratgan xodim</dt>
                <dd className="font-medium mt-0.5">{item.createdByName}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-[#6B829E]">Tasdiqlash maqsadi</dt>
                <dd className="text-[#172B45] mt-0.5">{item.purpose}</dd>
              </div>
              {item.notes && (
                <div className="sm:col-span-2">
                  <dt className="text-xs text-[#6B829E]">Izohlar</dt>
                  <dd className="text-[#4A607A] mt-0.5">{item.notes}</dd>
                </div>
              )}
            </dl>
          </div>

          <div className="bg-white border border-[#DCE7F3] rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-[#123B70]">
              Hujjat tasvirini yuklash va biriktirilgan fayllar
            </h2>

            {canModify && (
              <div className="space-y-3">
                <DocumentDropzone
                  selectedFile={selectedFile}
                  onFileSelected={setSelectedFile}
                  uploadProgress={uploadProgress}
                  processingLabel={processingLabel}
                  disabled={analyzing}
                  compact
                />
                {selectedFile && (
                  <button
                    type="button"
                    disabled={analyzing}
                    onClick={() => void handleUploadAndAnalyze()}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#123B70] hover:bg-[#0D2C54] disabled:opacity-60 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    {analyzing ? 'Yuklanmoqda va OCR bajarilmoqda...' : 'Yopiq omborga yuklash va AI OCR tahlili'}
                  </button>
                )}
              </div>
            )}

            {documents.length === 0 ? (
              <p className="text-xs text-[#4A607A] py-4 text-center bg-[#F6F9FD] rounded-lg">
                Hujjat biriktirilmagan. AI OCR tahlili uchun yuqoridan tasvir yoki PDF yuklang.
              </p>
            ) : (
              <div className="space-y-3">
                {documents.map((doc) => (
                  <div
                    key={doc.id}
                    className={`p-3.5 rounded-lg border flex flex-wrap items-center justify-between gap-3 ${
                      previewDoc?.id === doc.id
                        ? 'border-[#2878C7] bg-[#EAF2FA]/50'
                        : 'border-[#DCE7F3] bg-[#F6F9FD]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#123B70] truncate">{doc.fileName}</div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A607A] mt-1">
                        <span className="font-mono-tabular">
                          {(doc.fileSize / 1024).toFixed(1)} KB
                        </span>
                        <span aria-hidden="true">·</span>
                        <DocumentStatusBadge status={doc.reviewStatus} />
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setActivePreviewDocId(doc.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-[#D5E2F0] hover:border-[#2878C7] text-xs font-medium text-[#123B70] rounded-lg cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Ko‘rish
                      </button>
                      {canModify && (
                        <button
                          type="button"
                          disabled={analyzing}
                          onClick={() => void handleAnalyzeStoredDocument(doc)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#D5E2F0] hover:border-[#2878C7] text-xs font-semibold text-[#123B70] rounded-lg cursor-pointer"
                        >
                          <FileSearch className="w-3.5 h-3.5 text-[#2878C7]" />
                          AI OCR
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          void downloadProtectedFile(
                            `/api/documents/${doc.id}/download`,
                            doc.fileName,
                            session?.token ?? null,
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-white border border-[#D5E2F0] hover:bg-[#EAF2FA] text-xs font-medium text-[#172B45] rounded-lg cursor-pointer"
                        title="Yuklab olish"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {previewDoc && (
              <div className="pt-2 space-y-2">
                <div className="text-xs font-semibold text-[#123B70]">
                  Yuklangan hujjat ko‘rinishi (yopiq sessiya)
                </div>
                <ProtectedDocumentPreview
                  documentId={previewDoc.id}
                  fileName={previewDoc.fileName}
                  mimeType={previewDoc.mimeType}
                  token={session?.token ?? null}
                  previewText={previewDoc.previewText}
                />
              </div>
            )}
          </div>
        </div>

        {/* Right: AI Analysis Comparison, Manual Corrections & Human Decision */}
        <div className="xl:col-span-7 space-y-6">
          <div className="bg-white border border-[#DCE7F3] rounded-xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#2878C7]" />
                <h2 className="text-base font-bold text-[#123B70]">
                  Hujjat tasviri OCR tahlili va taqqoslash
                </h2>
              </div>
              {latestAnalysis && (
                <div className="flex flex-wrap items-center gap-2">
                  <OCRReviewOutcomeBadge outcome={latestAnalysis.reviewOutcome} />
                  <span className="text-xs font-mono-tabular px-2 py-1 rounded-md bg-[#F6F9FD] border border-[#DCE7F3] text-[#4A607A]">
                    {latestAnalysis.mode === 'GEMINI_LIVE' ? 'Gemini Vision AI' : 'DEMO REJIM'}
                  </span>
                </div>
              )}
            </div>

            <div className="p-3 rounded-lg bg-[#EAF2FA] border border-[#BFD6EE] text-xs text-[#123B70] flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 text-[#2878C7] shrink-0 mt-0.5" />
              <span>
                OCR tahlili faqat hujjatdagi bosma matn va tasvir sifatini o‘qiydi (biometrik yuz
                tanish yoki xulq-atvor baholash qo‘llanilmaydi). OCR natijasi avtomatik tasdiq
                hisoblanmaydi — yakuniy qarorni vakolatli xodim qabul qiladi.
              </span>
            </div>

            {!latestAnalysis ? (
              <p className="text-xs text-[#4A607A] py-8 text-center bg-[#F6F9FD] rounded-lg">
                Hali OCR tahlili bajarilmagan. Chap tomondan hujjat tasvirini yuklang yoki mavjud
                hujjatda &ldquo;AI OCR&rdquo; tugmasini bosing.
              </p>
            ) : (
              <div className="space-y-5 text-sm">
                {latestAnalysis.mode === 'DEMO_FALLBACK' && (
                  <div className="p-3.5 rounded-lg bg-[#FDF5E7] border border-[#F3D7A4] text-xs text-[#A66C14]">
                    <strong>DEMO REJIM:</strong> Serverda haqiqiy Gemini API kaliti sozlanmaganligi
                    uchun rasm OCR xizmati ishga tushmadi yoki oddiy matn tahlili ko‘rsatildi.
                    Natija haqiqiy OCR sifatida talqin qilinmasligi kerak.
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-lg bg-[#F6F9FD] border border-[#DCE7F3]">
                    <div className="text-xs text-[#6B829E]">Tasvir sifati</div>
                    <div className="text-lg font-bold text-[#123B70] tabular-nums mt-0.5">
                      {latestAnalysis.qualityScore} / 100
                    </div>
                    <div className="text-xs text-[#4A607A] mt-1">
                      {latestAnalysis.qualityAssessment}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-lg bg-[#F6F9FD] border border-[#DCE7F3]">
                    <div className="text-xs text-[#6B829E]">OCR ishonchliligi</div>
                    <div className="text-lg font-bold text-[#123B70] mt-0.5">
                      {latestAnalysis.confidenceLevel}
                    </div>
                    <div className="text-xs text-[#4A607A] mt-1">
                      {latestAnalysis.expirationCheck}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-lg bg-[#F6F9FD] border border-[#DCE7F3]">
                    <div className="text-xs text-[#6B829E]">Tafovutlar nazorati</div>
                    <div className="text-lg font-bold tabular-nums mt-0.5 text-[#123B70]">
                      {mismatchCount > 0 ? `${mismatchCount} ta farq` : 'Mos keldi'}
                    </div>
                    <div className="text-xs text-[#4A607A] mt-1">
                      O‘qilmagan maydonlar: {latestAnalysis.missingFields.length} ta
                    </div>
                  </div>
                </div>

                {/* Submitted vs Extracted Comparison Table */}
                {latestAnalysis.discrepancies && latestAnalysis.discrepancies.length > 0 && (
                  <div>
                    <h3 className="text-xs font-semibold text-[#123B70] mb-2">
                      Ariza ma’lumotlari va OCR natijasini solishtirish
                    </h3>
                    <div className="overflow-x-auto border border-[#DCE7F3] rounded-lg">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-[#F6F9FD] border-b border-[#DCE7F3] text-[#4A607A]">
                            <th className="py-2.5 px-3 font-semibold">Maydon</th>
                            <th className="py-2.5 px-3 font-semibold">Arizada kiritilgan</th>
                            <th className="py-2.5 px-3 font-semibold">OCR / Tuzatilgan qiymat</th>
                            <th className="py-2.5 px-3 font-semibold">Holat</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EAF2FA]">
                          {latestAnalysis.discrepancies.map((row) => (
                            <tr
                              key={row.field}
                              className={
                                row.status === 'MISMATCH'
                                  ? 'bg-[#FDECEC]/60'
                                  : row.status === 'UNREADABLE'
                                    ? 'bg-[#FDF5E7]/50'
                                    : 'bg-white'
                              }
                            >
                              <td className="py-2.5 px-3 font-medium text-[#123B70]">
                                {row.label}
                              </td>
                              <td className="py-2.5 px-3 text-[#172B45]">
                                {row.submittedValue}
                              </td>
                              <td className="py-2.5 px-3 font-medium text-[#172B45]">
                                {row.extractedValue}
                              </td>
                              <td className="py-2.5 px-3 whitespace-nowrap font-semibold">
                                {row.status === 'MATCH' && (
                                  <span className="text-[#127A5B]">Mos keldi</span>
                                )}
                                {row.status === 'MISMATCH' && (
                                  <span className="text-[#B53232]">Nomuvofiq</span>
                                )}
                                {row.status === 'UNREADABLE' && (
                                  <span className="text-[#A66C14]">Aniqlanmadi</span>
                                )}
                                {row.status === 'NOT_SUBMITTED' && (
                                  <span className="text-[#4A607A]">Arizada yo‘q</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Full extracted OCR text */}
                {(latestAnalysis.fullExtractedText ||
                  latestAnalysis.extractedFields.rawTextPreview) && (
                  <div>
                    <h3 className="text-xs font-semibold text-[#4A607A] mb-1.5">
                      Hujjatdan o‘qilgan to‘liq matn
                    </h3>
                    <pre className="p-3.5 rounded-lg bg-[#F6F9FD] border border-[#DCE7F3] text-xs font-mono-tabular whitespace-pre-wrap max-h-44 overflow-y-auto text-[#172B45]">
                      {latestAnalysis.fullExtractedText ||
                        latestAnalysis.extractedFields.rawTextPreview}
                    </pre>
                  </div>
                )}

                {latestAnalysis.missingFields.length > 0 && (
                  <div className="p-3 rounded-lg bg-[#FDF5E7] border border-[#F3D7A4] text-xs text-[#A66C14]">
                    <strong>Aniqlanmagan / etishmayotgan maydonlar:</strong>{' '}
                    {latestAnalysis.missingFields.join(', ')}
                  </div>
                )}

                {latestAnalysis.consistencyWarnings.length > 0 && (
                  <div className="p-3 rounded-lg bg-[#FDECEC] border border-[#F5C0C0] text-xs text-[#B53232] space-y-1">
                    <div className="font-semibold flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Ogohlantirishlar va nomuvofiqliklar:
                    </div>
                    <ul className="list-disc pl-4 space-y-0.5">
                      {latestAnalysis.consistencyWarnings.map((w) => (
                        <li key={w}>{w}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="p-3 rounded-lg bg-[#E8F7F2] border border-[#B6E6D6] text-xs text-[#127A5B]">
                  <strong>Xodim uchun tavsiya:</strong> {latestAnalysis.humanReviewRecommendation}
                </div>

                {/* Manual Correction & OCR Review Form */}
                {canModify && (
                  <div className="pt-4 border-t border-[#DCE7F3] space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <PencilLine className="w-4 h-4 text-[#2878C7]" />
                        <h3 className="text-sm font-bold text-[#123B70]">
                          Ajratilgan matnni qo‘lda tuzatish va OCR natijasini saqlash
                        </h3>
                      </div>
                      {latestAnalysis.correctedByName && latestAnalysis.correctedAt && (
                        <span className="text-[11px] text-[#4A607A]">
                          Oxirgi tahrir: {latestAnalysis.correctedByName} ·{' '}
                          {new Date(latestAnalysis.correctedAt).toLocaleString('uz-UZ')}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <label className="block font-semibold text-[#172B45] mb-1">
                          To‘liq ismi (F.I.Sh.)
                        </label>
                        <input
                          type="text"
                          value={editFields.fullName}
                          onChange={(e) =>
                            setEditFields((prev) => ({ ...prev, fullName: e.target.value }))
                          }
                          className="w-full px-3 py-2 border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#172B45] mb-1">
                          Tug‘ilgan sanasi
                        </label>
                        <input
                          type="text"
                          value={editFields.dateOfBirth}
                          onChange={(e) =>
                            setEditFields((prev) => ({ ...prev, dateOfBirth: e.target.value }))
                          }
                          className="w-full px-3 py-2 font-mono-tabular border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#172B45] mb-1">
                          Hujjat turi
                        </label>
                        <input
                          type="text"
                          value={editFields.documentType}
                          onChange={(e) =>
                            setEditFields((prev) => ({ ...prev, documentType: e.target.value }))
                          }
                          className="w-full px-3 py-2 border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#172B45] mb-1">
                          Hujjat raqami
                        </label>
                        <input
                          type="text"
                          value={editFields.documentNumber}
                          onChange={(e) =>
                            setEditFields((prev) => ({ ...prev, documentNumber: e.target.value }))
                          }
                          className="w-full px-3 py-2 font-mono-tabular border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#172B45] mb-1">
                          Bergan organ
                        </label>
                        <input
                          type="text"
                          value={editFields.issuingAuthority}
                          onChange={(e) =>
                            setEditFields((prev) => ({
                              ...prev,
                              issuingAuthority: e.target.value,
                            }))
                          }
                          className="w-full px-3 py-2 border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#172B45] mb-1">
                          Amal qilish muddati
                        </label>
                        <input
                          type="text"
                          value={editFields.expirationDate}
                          onChange={(e) =>
                            setEditFields((prev) => ({ ...prev, expirationDate: e.target.value }))
                          }
                          className="w-full px-3 py-2 font-mono-tabular border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <label className="block font-semibold text-[#172B45] mb-1">
                          OCR tekshiruv natijasi
                        </label>
                        <select
                          value={ocrOutcome}
                          onChange={(e) => setOcrOutcome(e.target.value as OCRReviewOutcome)}
                          className="w-full px-3 py-2 border border-[#D5E2F0] rounded-lg bg-white focus:outline-none focus:border-[#2878C7]"
                        >
                          {Object.entries(OCR_OUTCOME_LABELS_UZ).map(([val, label]) => (
                            <option key={val} value={val}>
                              {label} ({val})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-[#172B45] mb-1">
                          Tekshiruvchi izohi
                        </label>
                        <input
                          type="text"
                          value={ocrReviewNote}
                          onChange={(e) => setOcrReviewNote(e.target.value)}
                          placeholder="Masalan: Seriya raqami asl tasvirga mos tuzatildi"
                          className="w-full px-3 py-2 border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        disabled={savingOcrReview}
                        onClick={() => void handleSaveOcrReview(false)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2878C7] hover:bg-[#1E63A8] disabled:opacity-60 text-white text-xs font-semibold rounded-lg cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        {savingOcrReview ? 'Saqlanmoqda...' : 'Tuzatishlar va natijani saqlash'}
                      </button>
                      <button
                        type="button"
                        disabled={savingOcrReview}
                        onClick={() => void handleSaveOcrReview(true)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#FDF5E7] border border-[#F3D7A4] hover:bg-[#FAE9CB] disabled:opacity-60 text-[#A66C14] text-xs font-semibold rounded-lg cursor-pointer"
                      >
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Qo‘shimcha tekshiruv so‘rash
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Human Reviewer Final Decision */}
          <div className="bg-white border border-[#DCE7F3] rounded-xl p-6">
            <h2 className="text-base font-bold text-[#123B70] mb-4">
              Vakolatli xodimning yakuniy qarori
            </h2>

            {!canModify ? (
              <div className="p-4 rounded-lg bg-[#F6F9FD] border border-[#DCE7F3] text-xs text-[#4A607A]">
                Auditor rolida tasdiqlash holatini o‘zgartirish taqiqlangan.
                {item.decisionNote && (
                  <p className="mt-2 text-[#172B45]">
                    <strong>Oxirgi qaror izohi:</strong> {item.decisionNote}
                  </p>
                )}
              </div>
            ) : (
              <form onSubmit={handleSaveDecision} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#172B45] mb-1.5">
                    Tasdiqlash holati
                  </label>
                  <select
                    value={decisionStatus}
                    onChange={(e) => setDecisionStatus(e.target.value as VerificationStatus)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#D5E2F0] rounded-lg bg-white focus:outline-none focus:border-[#2878C7]"
                  >
                    {Object.entries(VERIFICATION_STATUS_LABELS_UZ).map(([val, label]) => (
                      <option key={val} value={val}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#172B45] mb-1.5">
                    Qaror asosi va izoh
                  </label>
                  <textarea
                    rows={3}
                    value={decisionNote}
                    onChange={(e) => setDecisionNote(e.target.value)}
                    placeholder="Masalan: Asl hujjat bilan solishtirildi va barcha rekvizitlar mos keldi."
                    className="w-full px-3.5 py-2.5 text-sm border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingDecision}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#123B70] hover:bg-[#0D2C54] disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {savingDecision ? 'Saqlanmoqda...' : 'Qarorni saqlash'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
