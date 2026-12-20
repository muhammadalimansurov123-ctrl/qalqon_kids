import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  FileCheck2,
  Lock,
  MessageSquarePlus,
  ScanFace,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { DocumentDropzone, type SelectedUploadFile } from '../../components/DocumentDropzone.tsx';
import { ProtectedDocumentPreview } from '../../components/ProtectedDocumentPreview.tsx';
import { SafeImage } from '../../components/SafeImage.tsx';
import { InquiryStatusBadge, StudentStatusBadge } from '../../components/StatusIndicator.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest, uploadJsonWithProgress } from '../../lib/api.ts';
import {
  INQUIRY_DECISION_LABELS_UZ,
  INQUIRY_STATUS_LABELS_UZ,
  type DocumentRecord,
  type IncidentInquiry,
  type InquiryReviewDecision,
  type InquiryStatus,
  type StaffUser,
  type StudentProfile,
} from '../../types.ts';

interface LeInquiryDetailPageProps {
  inquiryId: string;
  onNavigate: (path: string) => void;
  onSuccessToast: (msg: string) => void;
}

export const LeInquiryDetailPage: React.FC<LeInquiryDetailPageProps> = ({
  inquiryId,
  onNavigate,
  onSuccessToast,
}) => {
  const { session } = useAuth();
  const [inquiry, setInquiry] = useState<IncidentInquiry | null>(null);
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [officers, setOfficers] = useState<StaffUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [nextStatus, setNextStatus] = useState<InquiryStatus>('UNDER_REVIEW');
  const [assignedUid, setAssignedUid] = useState('');
  const [savingMeta, setSavingMeta] = useState(false);

  const [decision, setDecision] = useState<InquiryReviewDecision>('NOTE_ONLY');
  const [reviewNote, setReviewNote] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const [authorizedStudent, setAuthorizedStudent] = useState<StudentProfile | null>(null);
  const [loggedPurpose, setLoggedPurpose] = useState<string>('');
  const [loadingStudent, setLoadingStudent] = useState(false);

  const [attachFile, setAttachFile] = useState<SelectedUploadFile | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);

  const isReadOnly = session?.user.role === 'AUDITOR';

  const loadDetail = async () => {
    if (!session?.token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{
        item: IncidentInquiry;
        documents: DocumentRecord[];
      }>(`/api/inquiries/${inquiryId}`, { token: session.token });
      setInquiry(res.item);
      setDocuments(res.documents);
      setNextStatus(res.item.status);
      setAssignedUid(res.item.assignedOfficerUid);

      if (session.user.role !== 'AUDITOR') {
        void apiRequest<{ items: StaffUser[] }>('/api/users', { token: session.token })
          .then((uRes) =>
            setOfficers(
              uRes.items.filter(
                (u) => u.role === 'LAW_ENFORCEMENT' || u.role === 'SUPER_ADMIN',
              ),
            ),
          )
          .catch(() => {});
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Hodisa sörovini yuklaşda xatolik.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDetail();
  }, [inquiryId, session?.token]);

  const handleUpdateInquiry = async () => {
    if (!session?.token || !inquiry || isReadOnly) return;
    setSavingMeta(true);
    setError(null);
    try {
      const res = await apiRequest<{ item: IncidentInquiry }>(`/api/inquiries/${inquiry.id}`, {
        method: 'PATCH',
        token: session.token,
        body: {
          status: nextStatus,
          assignedOfficerUid: assignedUid,
        },
      });
      setInquiry(res.item);
      onSuccessToast(`${res.item.incidentRef} sörovi holati yangilandi.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sörovni yangilaşda xatolik.');
    } finally {
      setSavingMeta(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.token || !inquiry || isReadOnly) return;
    setSubmittingReview(true);
    setError(null);
    try {
      const res = await apiRequest<{ item: IncidentInquiry }>(
        `/api/inquiries/${inquiry.id}/reviews`,
        {
          method: 'POST',
          token: session.token,
          body: {
            decision,
            notes: reviewNote,
            nextStatus,
          },
        },
      );
      setInquiry(res.item);
      setReviewNote('');
      onSuccessToast('Inspektor qarori va izohi saqlandi.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Qarorni saqlaşda xatolik.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleInspectAuthorizedStudent = async () => {
    if (!session?.token || !inquiry?.authorizedStudentId) return;
    setLoadingStudent(true);
    setError(null);
    try {
      const purpose = encodeURIComponent(
        `Hodisa sörovi ${inquiry.incidentRef} (${inquiry.legalAuthNumber}) doirasida vakolatli tekşiruv`,
      );
      const res = await apiRequest<{ item: StudentProfile; loggedPurpose: string }>(
        `/api/students/${inquiry.authorizedStudentId}?inquiryId=${inquiry.id}&purpose=${purpose}`,
        { token: session.token },
      );
      setAuthorizedStudent(res.item);
      setLoggedPurpose(res.loggedPurpose);
      onSuccessToast('Ruxsat etilgan öquvçi yozuvi oçildi va audit jurnalida qayd etildi.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Öquvçi yozuvini oçiş rad etildi.');
    } finally {
      setLoadingStudent(false);
    }
  };

  const handleAttachDocument = async () => {
    if (!session?.token || !inquiry || !attachFile || isReadOnly) return;
    setUploadingDoc(true);
    setUploadProgress(15);
    setError(null);
    try {
      await uploadJsonWithProgress('/api/documents', {
        token: session.token,
        body: {
          fileName: attachFile.name,
          mimeType: attachFile.mimeType,
          base64Data: attachFile.base64Data,
          documentType: 'COURT_AUTHORIZATION',
          inquiryId: inquiry.id,
        },
        onProgress: setUploadProgress,
      });
      setAttachFile(null);
      setUploadProgress(null);
      onSuccessToast('Fiktiv hujjat hodisa söroviga biriktirildi.');
      await loadDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Hujjat yuklaşda xatolik.');
    } finally {
      setUploadingDoc(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white border border-[#DCE7F3] rounded-xl p-10 text-center text-sm text-[#4A607A]">
        Sörov tafsilotlari yuklanmoqda...
      </div>
    );
  }

  if (!inquiry) {
    return (
      <div className="bg-white border border-[#DCE7F3] rounded-xl p-8 space-y-4">
        <p className="text-sm text-[#B53232]">{error || 'Sörov topilmadi.'}</p>
        <button
          type="button"
          onClick={() => onNavigate('/le/inquiries')}
          className="px-4 py-2 rounded-lg bg-[#123B70] text-white text-xs font-semibold cursor-pointer"
        >
          Röyxatga qaytiş
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => onNavigate('/le/inquiries')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2878C7] hover:underline mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Hodisalar tarixiga qaytiş
          </button>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-[#102C50] font-mono-tabular">
              {inquiry.incidentRef}
            </h1>
            <InquiryStatusBadge status={inquiry.status} />
          </div>
          <p className="text-xs font-mono-tabular text-[#4A607A] mt-1">
            Huquqiy asos: {inquiry.legalAuthNumber} · Hodisa sanasi: {inquiry.incidentDate}
          </p>
        </div>

        {!isReadOnly && (
          <button
            type="button"
            onClick={() => onNavigate('/le/demo-face-analysis')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#EAF2FA] hover:bg-[#DCE9F7] text-[#123B70] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ScanFace className="w-4 h-4 text-[#2878C7]" />
            Demo tasvir tahliliga ötiş
          </button>
        )}
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-[#FDECEC] border border-[#F5C0C0] text-sm text-[#B53232]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Inquiry Metadata & Authorized Student Inspection */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-[#DCE7F3] rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-[#102C50]">Sörov maʼlumotlari</h2>
            <div className="p-4 rounded-lg bg-[#F6F9FD] border border-[#DCE7F3] space-y-2 text-xs">
              <div>
                <span className="text-[#6B829E] font-semibold">Maqsad:</span>
                <p className="text-sm font-semibold text-[#102C50] mt-0.5">{inquiry.purpose}</p>
              </div>
              <div>
                <span className="text-[#6B829E] font-semibold">Tavsif:</span>
                <p className="text-[#172B45] mt-0.5 leading-relaxed">{inquiry.description}</p>
              </div>
            </div>

            {!isReadOnly && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <div>
                  <label className="block text-xs font-semibold text-[#172B45] mb-1">
                    Holatni özgartiriş
                  </label>
                  <select
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value as InquiryStatus)}
                    className="w-full px-3 py-2 text-xs border border-[#D5E2F0] rounded-lg bg-white"
                  >
                    {Object.entries(INQUIRY_STATUS_LABELS_UZ).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#172B45] mb-1">
                    Masʼul inspektor
                  </label>
                  <select
                    value={assignedUid}
                    onChange={(e) => setAssignedUid(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#D5E2F0] rounded-lg bg-white"
                  >
                    {officers.length === 0 ? (
                      <option value={inquiry.assignedOfficerUid}>
                        {inquiry.assignedOfficerName}
                      </option>
                    ) : (
                      officers.map((o) => (
                        <option key={o.uid} value={o.uid}>
                          {o.fullName}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div className="flex items-end">
                  <button
                    type="button"
                    disabled={savingMeta}
                    onClick={() => void handleUpdateInquiry()}
                    className="w-full px-4 py-2 rounded-lg bg-[#123B70] hover:bg-[#0D2C54] text-white text-xs font-semibold cursor-pointer"
                  >
                    {savingMeta ? 'Saqlanmoqda...' : 'Holatni yangilaş'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Inquiry-Gated Student Profile Inspection */}
          <div className="bg-white border border-[#DCE7F3] rounded-xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#102C50] flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#2878C7]" />
                  Ruxsatli öquvçi yozuvini köriş
                </h2>
                <p className="text-xs text-[#4A607A] mt-0.5">
                  Faqat uşbu faol hodisa sörovi doirasida maktab yozuviga kiriş (audit jurnalida
                  qayd etiladi).
                </p>
              </div>
              {inquiry.authorizedStudentId && !authorizedStudent && session?.user.role !== 'AUDITOR' && (
                <button
                  type="button"
                  disabled={loadingStudent || inquiry.status === 'CLOSED'}
                  onClick={() => void handleInspectAuthorizedStudent()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#123B70] hover:bg-[#0D2C54] disabled:opacity-50 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  {loadingStudent ? 'Tekşirilmoqda...' : 'Vakolatli profilni oçiş'}
                </button>
              )}
            </div>

            {!inquiry.authorizedStudentId ? (
              <p className="text-xs text-[#4A607A]">
                Uşbu sörovga muayyan öquvçi kodi biriktirilmagan.
              </p>
            ) : authorizedStudent ? (
              <div className="p-4 rounded-xl border border-[#BFD6EE] bg-[#F6F9FD] space-y-3">
                <div className="flex items-start gap-4">
                  <div className="w-16 h-16 rounded-lg overflow-hidden border border-[#DCE7F3] shrink-0">
                    <SafeImage
                      src={authorizedStudent.photoUrl || ''}
                      alt={authorizedStudent.fullName}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-[#102C50]">
                        {authorizedStudent.fullName}
                      </span>
                      <StudentStatusBadge status={authorizedStudent.status} />
                    </div>
                    <div className="text-xs font-mono-tabular text-[#2878C7] mt-0.5">
                      {authorizedStudent.studentCode} · Tuğilgan sana: {authorizedStudent.dateOfBirth}
                    </div>
                    <div className="text-xs text-[#4A607A] mt-1">
                      {authorizedStudent.institutionName} · {authorizedStudent.className}
                    </div>
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#EAF2FA] text-[11px] text-[#123B70] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#2878C7] shrink-0" />
                  <span>Auditga yozildi: {loggedPurpose}</span>
                </div>
              </div>
            ) : (
              <div className="p-3.5 rounded-lg bg-[#F6F9FD] border border-[#DCE7F3] text-xs text-[#4A607A]">
                Biriktirilgan fiktiv kod:{' '}
                <strong className="font-mono-tabular text-[#102C50]">
                  {inquiry.authorizedStudentCode}
                </strong>{' '}
                ({inquiry.institutionName}). Töliq maʼlumotni köriş uçun yuqoridagi tugma orqali
                ruxsatli körişni tasdiqlang.
              </div>
            )}
          </div>

          {/* Attached Documents */}
          <div className="bg-white border border-[#DCE7F3] rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-[#102C50] flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-[#2878C7]" />
              Biriktirilgan fiktiv hujjatlar va tasvirlar ({documents.length})
            </h2>

            {!isReadOnly && (
              <div className="space-y-2">
                <DocumentDropzone
                  selectedFile={attachFile}
                  onFileSelected={setAttachFile}
                  uploadProgress={uploadingDoc ? uploadProgress : null}
                  disabled={uploadingDoc}
                  compact
                />
                {attachFile && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={uploadingDoc}
                      onClick={() => void handleAttachDocument()}
                      className="px-4 py-2 rounded-lg bg-[#123B70] text-white text-xs font-semibold cursor-pointer"
                    >
                      {uploadingDoc ? 'Yuklanmoqda...' : 'Hujjatni biriktiriş'}
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-3">
              {documents.map((doc) => (
                <div key={doc.id} className="space-y-2">
                  <div className="text-xs font-semibold text-[#102C50]">{doc.fileName}</div>
                  <ProtectedDocumentPreview
                    documentId={doc.id}
                    fileName={doc.fileName}
                    mimeType={doc.mimeType}
                    token={session?.token || null}
                    previewText={doc.previewText}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Review Decision & Timeline */}
        <div className="lg:col-span-5 space-y-6">
          {!isReadOnly && (
            <form
              onSubmit={handleSubmitReview}
              className="bg-white border border-[#DCE7F3] rounded-xl p-6 space-y-4"
            >
              <h2 className="text-base font-bold text-[#102C50] flex items-center gap-2">
                <MessageSquarePlus className="w-4 h-4 text-[#2878C7]" />
                Körib çiqiş qarorini kiritiş
              </h2>

              <div>
                <label className="block text-xs font-semibold text-[#172B45] mb-1">Qaror turi</label>
                <select
                  value={decision}
                  onChange={(e) => setDecision(e.target.value as InquiryReviewDecision)}
                  className="w-full px-3 py-2 text-sm border border-[#D5E2F0] rounded-lg bg-white"
                >
                  {Object.entries(INQUIRY_DECISION_LABELS_UZ).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172B45] mb-1">
                  Inspektor izohi va xulosasi
                </label>
                <textarea
                  rows={3}
                  required
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  placeholder="Tekşiruv natijasi va keyingi qadamlar..."
                  className="w-full px-3 py-2 text-sm border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
                />
              </div>

              <button
                type="submit"
                disabled={submittingReview}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#123B70] hover:bg-[#0D2C54] text-white text-xs font-semibold cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                {submittingReview ? 'Saqlanmoqda...' : 'Qarorni saqlaş'}
              </button>
            </form>
          )}

          <div className="bg-white border border-[#DCE7F3] rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-[#102C50]">
              Harakatlar va qarorlar tarixi ({inquiry.reviews.length})
            </h2>

            {inquiry.reviews.length === 0 ? (
              <p className="text-xs text-[#4A607A] py-3">Hozirça qarorlar kiritilmagan.</p>
            ) : (
              <div className="space-y-3">
                {inquiry.reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="p-3.5 rounded-lg bg-[#F6F9FD] border border-[#DCE7F3] space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#123B70]">
                        {INQUIRY_DECISION_LABELS_UZ[rev.decision]}
                      </span>
                      <span className="text-[11px] font-mono-tabular text-[#6B829E]">
                        {new Date(rev.createdAt).toLocaleString('uz-UZ')}
                      </span>
                    </div>
                    <p className="text-xs text-[#172B45] leading-relaxed">{rev.notes}</p>
                    <div className="text-[11px] text-[#4A607A]">Inspektor: {rev.reviewerName}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
