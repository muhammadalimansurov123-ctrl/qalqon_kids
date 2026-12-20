import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Download,
  Eye,
  FileCheck2,
  FileSearch,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { DocumentDropzone, type SelectedUploadFile } from '../../components/DocumentDropzone.tsx';
import { ProtectedDocumentPreview } from '../../components/ProtectedDocumentPreview.tsx';
import { DocumentStatusBadge, OCRReviewOutcomeBadge } from '../../components/StatusIndicator.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest, downloadProtectedFile, uploadJsonWithProgress } from '../../lib/api.ts';
import {
  DOC_REVIEW_LABELS_UZ,
  DOC_TYPE_LABELS_UZ,
  type AIAnalysisResult,
  type CaseRecord,
  type DocumentRecord,
  type DocumentReviewStatus,
  type DocumentType,
} from '../../types.ts';

interface DocumentsPageProps {
  globalSearch: string;
  onSuccessToast: (msg: string) => void;
}

export const DocumentsPage: React.FC<DocumentsPageProps> = ({
  globalSearch,
  onSuccessToast,
}) => {
  const { session } = useAuth();
  const [docs, setDocs] = useState<DocumentRecord[]>([]);
  const [cases, setCases] = useState<CaseRecord[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [docType, setDocType] = useState<DocumentType>('BIRTH_CERTIFICATE');
  const [selectedCaseId, setSelectedCaseId] = useState('');
  const [selectedFile, setSelectedFile] = useState<SelectedUploadFile | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<DocumentRecord | null>(null);
  const [modalOcrLoading, setModalOcrLoading] = useState(false);
  const [modalOcrResult, setModalOcrResult] = useState<AIAnalysisResult | null>(null);
  const [modalOcrNotice, setModalOcrNotice] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DocumentRecord | null>(null);

  const loadData = useCallback(async () => {
    if (!session?.token) return;
    setLoading(true);
    try {
      const [docsRes, casesRes] = await Promise.all([
        apiRequest<{ items: DocumentRecord[] }>('/api/documents', { token: session.token }),
        apiRequest<{ items: CaseRecord[] }>('/api/cases', { token: session.token }),
      ]);
      setDocs(docsRes.items);
      setCases(casesRes.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Hujjatlarni yuklashda xatolik.');
    } finally {
      setLoading(false);
    }
  }, [session?.token]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const effectiveSearch = (search || globalSearch).trim().toLowerCase();
  const filtered = useMemo(() => {
    return docs.filter((d) => {
      if (statusFilter !== 'ALL' && d.reviewStatus !== (statusFilter as DocumentReviewStatus)) {
        return false;
      }
      if (effectiveSearch) {
        return (
          d.fileName.toLowerCase().includes(effectiveSearch) ||
          d.documentType.toLowerCase().includes(effectiveSearch) ||
          (d.caseId || '').toLowerCase().includes(effectiveSearch)
        );
      }
      return true;
    });
  }, [docs, statusFilter, effectiveSearch]);

  const canModify = session?.user.role !== 'AUDITOR';
  const isAdmin = session?.user.role === 'SUPER_ADMIN';

  const handleUploadSelected = async () => {
    if (!selectedFile || !session?.token) return;
    setError(null);
    setUploading(true);
    setUploadProgress(0);
    try {
      await uploadJsonWithProgress('/api/documents', {
        token: session.token,
        onProgress: (pct) => setUploadProgress(pct),
        body: {
          fileName: selectedFile.name,
          mimeType: selectedFile.mimeType,
          base64Data: selectedFile.base64Data,
          documentType: docType,
          caseId: selectedCaseId || undefined,
        },
      });
      onSuccessToast(`${selectedFile.name} yopiq omborga yuklandi.`);
      setSelectedFile(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Faylni yuklashda xatolik.');
    } finally {
      setUploading(false);
      setUploadProgress(null);
    }
  };

  const handleAnalyzeDocInModal = async (doc: DocumentRecord) => {
    if (!session?.token) return;
    setModalOcrLoading(true);
    setError(null);
    setModalOcrNotice(null);
    try {
      const res = await apiRequest<{ analysis: AIAnalysisResult; notice?: string }>(
        '/api/ai/analyze',
        {
          method: 'POST',
          token: session.token,
          body: {
            documentId: doc.id,
            verificationId: doc.verificationId,
          },
        },
      );
      setModalOcrResult(res.analysis);
      if (res.notice) setModalOcrNotice(res.notice);
      onSuccessToast(`${doc.fileName} uchun OCR tahlili bajarildi.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OCR tahlilida xatolik.');
    } finally {
      setModalOcrLoading(false);
    }
  };

  const handleUpdateDoc = async (
    id: string,
    patch: { reviewStatus?: DocumentReviewStatus; caseId?: string },
  ) => {
    if (!session?.token) return;
    setError(null);
    try {
      await apiRequest(`/api/documents/${id}`, {
        method: 'PATCH',
        token: session.token,
        body: patch,
      });
      onSuccessToast('Hujjat ma’lumoti yangilandi.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Hujjatni yangilashda xatolik.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !session?.token) return;
    try {
      await apiRequest(`/api/documents/${deleteTarget.id}`, {
        method: 'DELETE',
        token: session.token,
      });
      onSuccessToast(`${deleteTarget.fileName} saqlash siyosatiga muvofiq o‘chirildi.`);
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'O‘chirishda xatolik.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#123B70] tracking-tight">Hujjatlar ombori</h1>
          <p className="text-sm text-[#4A607A]">
            Ommaviy havolalarsiz himoyalangan hujjatlar, saqlash muddati va ishga biriktirish
          </p>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-[#FDECEC] border border-[#F5C0C0] text-sm text-[#B53232]">
          {error}
        </div>
      )}

      {canModify && (
        <div className="bg-white border border-[#DCE7F3] rounded-xl p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#172B45] mb-1.5">Hujjat turi</label>
              <select
                value={docType}
                onChange={(e) => setDocType(e.target.value as DocumentType)}
                className="w-full px-3 py-2 text-xs border border-[#D5E2F0] rounded-lg bg-white"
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
                Ishga biriktirish (ixtiyoriy)
              </label>
              <select
                value={selectedCaseId}
                onChange={(e) => setSelectedCaseId(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#D5E2F0] rounded-lg bg-white"
              >
                <option value="">Ish tanlanmagan</option>
                {cases.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.caseNumber} — {c.title.slice(0, 32)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <DocumentDropzone
            selectedFile={selectedFile}
            onFileSelected={setSelectedFile}
            uploadProgress={uploadProgress}
            disabled={uploading}
            compact
          />

          {selectedFile && (
            <div className="flex justify-end">
              <button
                type="button"
                disabled={uploading}
                onClick={() => void handleUploadSelected()}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#123B70] hover:bg-[#0D2C54] disabled:opacity-60 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                {uploading ? 'Yuklanmoqda...' : 'Yopiq omborga yuklash'}
              </button>
            </div>
          )}
        </div>
      )}

      <div className="bg-white border border-[#DCE7F3] rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#6B829E] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Fayl nomi, hujjat turi yoki ish ID bo‘yicha..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F1F5FA] rounded-lg">
          {[
            { value: 'ALL', label: 'Barchasi' },
            ...Object.entries(DOC_REVIEW_LABELS_UZ).map(([value, label]) => ({ value, label })),
          ].map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === tab.value
                  ? 'bg-white text-[#123B70] shadow-xs'
                  : 'text-[#4A607A] hover:text-[#123B70]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-[#DCE7F3] rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-[#4A607A]">Yuklanmoqda...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <FileCheck2 className="w-10 h-10 text-[#9BB0C7] mx-auto mb-3" />
            <h2 className="text-base font-semibold text-[#123B70]">Hujjatlar topilmadi</h2>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EAF2FA] bg-[#F6F9FD] text-[11px] font-semibold text-[#4A607A]">
                  <th className="py-3 px-4">Fayl nomi</th>
                  <th className="py-3 px-4">Turi va hajmi</th>
                  <th className="py-3 px-4">Ishga bog‘lash</th>
                  <th className="py-3 px-4">Saqlash muddati</th>
                  <th className="py-3 px-4">Holat</th>
                  <th className="py-3 px-4 text-right">Amallar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAF2FA] text-sm">
                {filtered.map((doc) => (
                  <tr key={doc.id} className="hover:bg-[#F6F9FD] transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[#123B70]">{doc.fileName}</div>
                      <div className="text-xs text-[#6B829E] font-mono-tabular">{doc.storageRef}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-xs font-medium text-[#172B45]">
                        {DOC_TYPE_LABELS_UZ[doc.documentType]}
                      </div>
                      <div className="text-xs text-[#6B829E] font-mono-tabular">
                        {(doc.fileSize / 1024).toFixed(1)} KB
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      {canModify ? (
                        <select
                          value={doc.caseId || ''}
                          onChange={(e) =>
                            void handleUpdateDoc(doc.id, { caseId: e.target.value })
                          }
                          className="px-2.5 py-1 text-xs border border-[#D5E2F0] rounded-md bg-white max-w-[160px]"
                        >
                          <option value="">Biriktirilmagan</option>
                          {cases.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.caseNumber}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-xs font-mono-tabular text-[#4A607A]">
                          {doc.caseId || '—'}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono-tabular text-xs text-[#4A607A] whitespace-nowrap">
                      {doc.retentionUntil}
                    </td>
                    <td className="py-3.5 px-4">
                      {canModify ? (
                        <select
                          value={doc.reviewStatus}
                          onChange={(e) =>
                            void handleUpdateDoc(doc.id, {
                              reviewStatus: e.target.value as DocumentReviewStatus,
                            })
                          }
                          className="px-2.5 py-1 text-xs border border-[#D5E2F0] rounded-md bg-white"
                        >
                          {Object.entries(DOC_REVIEW_LABELS_UZ).map(([val, label]) => (
                            <option key={val} value={val}>
                              {label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <DocumentStatusBadge status={doc.reviewStatus} />
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setModalOcrResult(null);
                            setModalOcrNotice(null);
                            setPreviewDoc(doc);
                          }}
                          className="p-1.5 rounded-md border border-[#D5E2F0] text-[#123B70] hover:bg-[#EAF2FA] cursor-pointer"
                          title="Ko‘rib chiqish va OCR"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void downloadProtectedFile(
                              `/api/documents/${doc.id}/download`,
                              doc.fileName,
                              session?.token ?? null,
                            )
                          }
                          className="p-1.5 rounded-md border border-[#D5E2F0] text-[#123B70] hover:bg-[#EAF2FA] cursor-pointer"
                          title="Yuklab olish"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(doc)}
                            className="p-1.5 rounded-md border border-[#F5C0C0] text-[#B53232] hover:bg-[#FDECEC] cursor-pointer"
                            title="Siyosat asosida o‘chirish"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Secure Preview & Inline OCR Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 bg-[#123B70]/45 flex items-center justify-center p-4">
          <div className="bg-white border border-[#DCE7F3] rounded-xl max-w-2xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#123B70]">{previewDoc.fileName}</h3>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="p-1 text-[#4A607A] hover:text-[#123B70] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-[#4A607A] bg-[#F6F9FD] p-3 rounded-lg border border-[#DCE7F3]">
              <div>
                <span className="text-[#6B829E]">Saqlash:</span> {previewDoc.storageRef}
              </div>
              <div>
                <span className="text-[#6B829E]">Yuklagan:</span> {previewDoc.uploadedByName}
              </div>
              <div>
                <span className="text-[#6B829E]">Muddat:</span> {previewDoc.retentionUntil}
              </div>
            </div>

            <ProtectedDocumentPreview
              documentId={previewDoc.id}
              fileName={previewDoc.fileName}
              mimeType={previewDoc.mimeType}
              token={session?.token ?? null}
              previewText={previewDoc.previewText}
            />

            {modalOcrNotice && (
              <div className="p-3 rounded-lg bg-[#FDF5E7] border border-[#F3D7A4] text-xs text-[#A66C14]">
                {modalOcrNotice}
              </div>
            )}

            {modalOcrResult && (
              <div className="p-4 rounded-xl bg-[#F6F9FD] border border-[#DCE7F3] space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-bold text-[#123B70]">
                    <Sparkles className="w-4 h-4 text-[#2878C7]" />
                    OCR tahlili natijasi
                  </div>
                  <OCRReviewOutcomeBadge outcome={modalOcrResult.reviewOutcome} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-[#6B829E]">F.I.Sh.:</span>{' '}
                    <strong>{modalOcrResult.extractedFields.fullName || 'Aniqlanmadi'}</strong>
                  </div>
                  <div>
                    <span className="text-[#6B829E]">Tug‘ilgan sana:</span>{' '}
                    <strong>{modalOcrResult.extractedFields.dateOfBirth || 'Aniqlanmadi'}</strong>
                  </div>
                  <div>
                    <span className="text-[#6B829E]">Hujjat raqami:</span>{' '}
                    <strong className="font-mono-tabular">
                      {modalOcrResult.extractedFields.documentNumber || 'Aniqlanmadi'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#6B829E]">Bergan organ:</span>{' '}
                    <strong>{modalOcrResult.extractedFields.issuingAuthority || 'Aniqlanmadi'}</strong>
                  </div>
                </div>
                {modalOcrResult.fullExtractedText && (
                  <pre className="p-2.5 rounded bg-white border border-[#DCE7F3] font-mono-tabular whitespace-pre-wrap max-h-32 overflow-y-auto">
                    {modalOcrResult.fullExtractedText}
                  </pre>
                )}
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-2">
              {canModify && (
                <button
                  type="button"
                  disabled={modalOcrLoading}
                  onClick={() => void handleAnalyzeDocInModal(previewDoc)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2878C7] hover:bg-[#1E63A8] disabled:opacity-60 text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  <FileSearch className="w-3.5 h-3.5" />
                  {modalOcrLoading ? 'Tahlil qilinmoqda...' : 'AI OCR tahlili'}
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  void downloadProtectedFile(
                    `/api/documents/${previewDoc.id}/download`,
                    previewDoc.fileName,
                    session?.token ?? null,
                  )
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#123B70] text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Vakolatli yuklab olish
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-[#123B70]/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#DCE7F3] rounded-xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-base font-bold text-[#123B70]">Hujjatni o‘chirishni tasdiqlang</h3>
            <p className="text-sm text-[#4A607A]">
              <strong>{deleteTarget.fileName}</strong> hujjatini ma’lumotlarni saqlash siyosatiga
              muvofiq o‘chirishni tasdiqlaysizmi? Ushbu amal audit jurnalida qayd etiladi.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-xs font-medium border border-[#D5E2F0] rounded-lg cursor-pointer"
              >
                Bekor qilish
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#DC4C4C] rounded-lg cursor-pointer"
              >
                O‘chirish
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
