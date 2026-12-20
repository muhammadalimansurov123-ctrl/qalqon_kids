import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Download, MessageSquarePlus, Upload } from 'lucide-react';
import { CaseStatusBadge, DocumentStatusBadge } from '../../components/StatusIndicator.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest, downloadProtectedFile } from '../../lib/api.ts';
import {
  CASE_STATUS_LABELS_UZ,
  type CaseRecord,
  type CaseStatus,
  type DocumentRecord,
  type VerificationRequest,
} from '../../types.ts';

interface CaseDetailPageProps {
  caseId: string;
  onNavigate: (path: string) => void;
  onSuccessToast: (msg: string) => void;
}

export const CaseDetailPage: React.FC<CaseDetailPageProps> = ({
  caseId,
  onNavigate,
  onSuccessToast,
}) => {
  const { session } = useAuth();
  const [item, setItem] = useState<CaseRecord | null>(null);
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [verifications, setVerifications] = useState<VerificationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [newStatus, setNewStatus] = useState<CaseStatus>('OPEN');
  const [noteText, setNoteText] = useState('');
  const [saving, setSaving] = useState(false);

  const loadCase = useCallback(async () => {
    if (!session?.token) return;
    setLoading(true);
    try {
      const res = await apiRequest<{
        item: CaseRecord;
        documents: DocumentRecord[];
        verifications: VerificationRequest[];
      }>(`/api/cases/${caseId}`, { token: session.token });
      setItem(res.item);
      setDocuments(res.documents);
      setVerifications(res.verifications);
      setNewStatus(res.item.status);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ish ma’lumotlari yuklanmadi.');
    } finally {
      setLoading(false);
    }
  }, [caseId, session?.token]);

  useEffect(() => {
    void loadCase();
  }, [loadCase]);

  const canModify =
    session?.user.role !== 'AUDITOR' &&
    !(item?.status === 'CLOSED' && session?.user.role !== 'SUPER_ADMIN');

  const handleUpdateStatus = async (status: CaseStatus) => {
    if (!item || !session?.token) return;
    setSaving(true);
    setError(null);
    try {
      await apiRequest(`/api/cases/${item.id}`, {
        method: 'PATCH',
        token: session.token,
        body: { status },
      });
      onSuccessToast(`Ish holati ${CASE_STATUS_LABELS_UZ[status]} ga yangilandi.`);
      await loadCase();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Holatni yangilashda xatolik.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!item || !session?.token || noteText.trim().length < 2) return;
    setSaving(true);
    setError(null);
    try {
      await apiRequest(`/api/cases/${item.id}/notes`, {
        method: 'POST',
        token: session.token,
        body: { content: noteText },
      });
      setNoteText('');
      onSuccessToast('Xizmat izohi qo‘shildi.');
      await loadCase();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Izoh qo‘shishda xatolik.');
    } finally {
      setSaving(false);
    }
  };

  const handleAttachDoc = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !item || !session?.token) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const resStr = String(reader.result || '');
        const base64Data = resStr.includes(',') ? resStr.split(',')[1] : resStr;
        await apiRequest('/api/documents', {
          method: 'POST',
          token: session.token,
          body: {
            fileName: file.name,
            mimeType: file.type || 'text/plain',
            base64Data,
            documentType: 'COURT_AUTHORIZATION',
            caseId: item.id,
          },
        });
        onSuccessToast('Hujjat ishga biriktirildi.');
        await loadCase();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Hujjat yuklashda xatolik.');
      }
    };
    reader.readAsDataURL(file);
  };

  if (loading) {
    return <div className="p-8 bg-white border border-[#DCE7F3] rounded-xl text-sm">Yuklanmoqda...</div>;
  }

  if (!item) {
    return (
      <div className="p-8 bg-white border border-[#F5C0C0] rounded-xl text-sm text-[#B53232]">
        {error || 'Ish topilmadi.'}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/cases')}
            className="p-2 rounded-lg bg-white border border-[#DCE7F3] text-[#123B70] hover:bg-[#EAF2FA] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-xl sm:text-2xl font-bold text-[#123B70] font-mono-tabular">
                {item.caseNumber}
              </h1>
              <CaseStatusBadge status={item.status} />
            </div>
            <p className="text-sm text-[#4A607A]">{item.title}</p>
          </div>
        </div>

        {canModify && (
          <div className="flex items-center gap-2">
            <select
              value={newStatus}
              disabled={saving}
              onChange={(e) => {
                const next = e.target.value as CaseStatus;
                setNewStatus(next);
                void handleUpdateStatus(next);
              }}
              className="px-3.5 py-2 text-xs font-semibold border border-[#D5E2F0] rounded-lg bg-white text-[#123B70]"
            >
              {Object.entries(CASE_STATUS_LABELS_UZ).map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-[#FDECEC] border border-[#F5C0C0] text-sm text-[#B53232]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-[#DCE7F3] rounded-xl p-6 space-y-3">
            <h2 className="text-base font-bold text-[#123B70]">Ish tavsifi va tafsilotlar</h2>
            <p className="text-sm text-[#4A607A] leading-relaxed">
              {item.description || 'Qo‘shimcha tavsif kiritilmagan.'}
            </p>
            <div className="pt-3 border-t border-[#EAF2FA] grid grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-[#6B829E]">Mas’ul xodim: </span>
                <span className="font-semibold text-[#172B45]">{item.assignedOfficerName}</span>
              </div>
              <div>
                <span className="text-[#6B829E]">Yaratilgan: </span>
                <span className="font-mono-tabular text-[#172B45]">
                  {new Date(item.createdAt).toLocaleString('uz-UZ')}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#DCE7F3] rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#123B70]">Ishga biriktirilgan hujjatlar</h2>
              {canModify && (
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#EAF2FA] hover:bg-[#DCE9F7] text-[#123B70] text-xs font-semibold rounded-lg cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  Hujjat biriktirish
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,.pdf,.txt"
                    onChange={handleAttachDoc}
                    className="hidden"
                  />
                </label>
              )}
            </div>

            {documents.length === 0 ? (
              <p className="text-xs text-[#4A607A] py-4 text-center bg-[#F6F9FD] rounded-lg">
                Biriktirilgan hujjatlar mavjud emas.
              </p>
            ) : (
              <div className="space-y-2.5">
                {documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="p-3 rounded-lg bg-[#F6F9FD] border border-[#DCE7F3] flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-sm font-medium text-[#123B70]">{doc.fileName}</div>
                      <div className="mt-1">
                        <DocumentStatusBadge status={doc.reviewStatus} />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void downloadProtectedFile(
                          `/api/documents/${doc.id}/download`,
                          doc.fileName,
                          session?.token ?? null,
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#D5E2F0] rounded-lg text-xs font-medium text-[#123B70] cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Yuklab olish
                    </button>
                  </div>
                ))}
              </div>
            )}

            {verifications.length > 0 && (
              <div className="pt-4 border-t border-[#EAF2FA]">
                <h3 className="text-xs font-semibold text-[#4A607A] mb-2">
                  Bog‘liq tasdiqlash so‘rovlari
                </h3>
                <div className="space-y-2">
                  {verifications.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => onNavigate(`/verification/${v.id}`)}
                      className="w-full text-left p-2.5 rounded-lg border border-[#DCE7F3] hover:bg-[#F6F9FD] flex items-center justify-between text-xs cursor-pointer"
                    >
                      <span className="font-mono-tabular font-semibold text-[#2878C7]">
                        {v.referenceCode}
                      </span>
                      <span className="text-[#172B45]">{v.fullName}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Notes & Case History */}
        <div className="lg:col-span-5 bg-white border border-[#DCE7F3] rounded-xl p-6 space-y-4">
          <h2 className="text-base font-bold text-[#123B70]">Xizmat izohlari va tarix</h2>

          <div className="space-y-3 max-h-80 overflow-y-auto">
            {item.notes.length === 0 ? (
              <p className="text-xs text-[#4A607A] py-4 text-center bg-[#F6F9FD] rounded-lg">
                Hali izohlar kiritilmagan.
              </p>
            ) : (
              item.notes.map((n) => (
                <div key={n.id} className="p-3.5 rounded-lg bg-[#F6F9FD] border border-[#DCE7F3]">
                  <p className="text-sm text-[#172B45] leading-relaxed">{n.content}</p>
                  <div className="flex items-center gap-2 text-[11px] text-[#6B829E] mt-2">
                    <span className="font-medium text-[#123B70]">{n.authorName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">
                      {new Date(n.createdAt).toLocaleString('uz-UZ')}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          {canModify && (
            <form onSubmit={handleAddNote} className="pt-3 border-t border-[#EAF2FA] space-y-3">
              <textarea
                rows={3}
                required
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Ish bo‘yicha yangi izoh qo‘shish..."
                className="w-full px-3.5 py-2.5 text-sm border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
              />
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#123B70] hover:bg-[#0D2C54] text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                <MessageSquarePlus className="w-4 h-4" />
                Izoh qo‘shish
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
