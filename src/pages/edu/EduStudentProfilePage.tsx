import React, { useEffect, useState } from 'react';
import {
  Archive,
  ArrowLeft,
  Calendar,
  Camera,
  Edit3,
  FileCheck2,
  GraduationCap,
  Phone,
  Save,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { DocumentDropzone, type SelectedUploadFile } from '../../components/DocumentDropzone.tsx';
import { ProtectedDocumentPreview } from '../../components/ProtectedDocumentPreview.tsx';
import { SafeImage } from '../../components/SafeImage.tsx';
import { DocumentStatusBadge, StudentStatusBadge } from '../../components/StatusIndicator.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest, downloadProtectedFile, uploadJsonWithProgress } from '../../lib/api.ts';
import {
  DOC_TYPE_LABELS_UZ,
  type DocumentRecord,
  type DocumentType,
  type StudentProfile,
  type StudentProfileStatus,
} from '../../types.ts';

interface EduStudentProfilePageProps {
  studentId: string;
  onNavigate: (path: string) => void;
  onSuccessToast: (msg: string) => void;
}

export const EduStudentProfilePage: React.FC<EduStudentProfilePageProps> = ({
  studentId,
  onNavigate,
  onSuccessToast,
}) => {
  const { session } = useAuth();
  const [student, setStudent] = useState<StudentProfile | null>(null);
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [loggedPurpose, setLoggedPurpose] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editing, setEditing] = useState(false);
  const [editFullName, setEditFullName] = useState('');
  const [editClassName, setEditClassName] = useState('');
  const [editGuardian, setEditGuardian] = useState('');
  const [editStatus, setEditStatus] = useState<StudentProfileStatus>('ACTIVE');
  const [editNotes, setEditNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const [uploadFile, setUploadFile] = useState<SelectedUploadFile | null>(null);
  const [docType, setDocType] = useState<DocumentType>('SCHOOL_ENROLLMENT');
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<DocumentRecord | null>(null);

  const [photoEditing, setPhotoEditing] = useState(false);
  const [newPhotoFile, setNewPhotoFile] = useState<SelectedUploadFile | null>(null);
  const [savingPhoto, setSavingPhoto] = useState(false);

  const loadProfile = async () => {
    if (!session?.token) return;
    setLoading(true);
    setError(null);
    try {
      const purpose = encodeURIComponent('Ta’lim muassasasi ma’muri tomonidan profilni ko‘rish');
      const res = await apiRequest<{
        item: StudentProfile;
        documents: DocumentRecord[];
        loggedPurpose: string;
      }>(`/api/students/${studentId}?purpose=${purpose}`, {
        token: session.token,
      });
      setStudent(res.item);
      setDocuments(res.documents);
      setLoggedPurpose(res.loggedPurpose);
      setEditFullName(res.item.fullName);
      setEditClassName(res.item.className);
      setEditGuardian(res.item.guardianContact);
      setEditStatus(res.item.status);
      setEditNotes(res.item.notes || '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'O‘quvchi profilini yuklashda xatolik.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadProfile();
  }, [studentId, session?.token]);

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.token || !student) return;
    setSaving(true);
    setError(null);
    try {
      const res = await apiRequest<{ item: StudentProfile }>(`/api/students/${student.id}`, {
        method: 'PATCH',
        token: session.token,
        body: {
          fullName: editFullName,
          className: editClassName,
          guardianContact: editGuardian,
          status: editStatus,
          notes: editNotes,
        },
      });
      setStudent(res.item);
      setEditing(false);
      onSuccessToast(`${res.item.studentCode} ma’lumotlari saqlandi.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Profilni saqlashda xatolik.');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadDocument = async () => {
    if (!session?.token || !student || !uploadFile) return;
    setUploadingDoc(true);
    setUploadProgress(15);
    setError(null);
    try {
      await uploadJsonWithProgress('/api/documents', {
        token: session.token,
        body: {
          fileName: uploadFile.name,
          mimeType: uploadFile.mimeType,
          base64Data: uploadFile.base64Data,
          documentType: docType,
          studentId: student.id,
          institutionId: student.institutionId,
        },
        onProgress: setUploadProgress,
      });
      onSuccessToast('Hujjat o‘quvchi profiliga muvaffaqiyatli yuklandi.');
      setUploadFile(null);
      setUploadProgress(null);
      await loadProfile();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Hujjat yuklashda xatolik.');
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleUpdatePhoto = async () => {
    if (!session?.token || !student || !newPhotoFile) return;
    setSavingPhoto(true);
    setError(null);
    try {
      const res = await apiRequest<{ item: StudentProfile }>(`/api/students/${student.id}`, {
        method: 'PATCH',
        token: session.token,
        body: {
          photoFileName: newPhotoFile.name,
          photoMimeType: newPhotoFile.mimeType,
          photoBase64Data: newPhotoFile.base64Data,
        },
      });
      setStudent(res.item);
      setNewPhotoFile(null);
      setPhotoEditing(false);
      onSuccessToast('O‘quvchi surati bazaga muvaffaqiyatli saqlandi.');
      await loadProfile();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Suratni saqlashda xatolik.');
    } finally {
      setSavingPhoto(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white border border-[#DCE7F3] rounded-xl p-10 text-center text-sm text-[#4A607A]">
        O‘quvchi profili yuklanmoqda...
      </div>
    );
  }

  if (!student) {
    return (
      <div className="bg-white border border-[#DCE7F3] rounded-xl p-8 space-y-4">
        <p className="text-sm text-[#B53232]">{error || 'O‘quvchi topilmadi.'}</p>
        <button
          type="button"
          onClick={() => onNavigate('/edu/students')}
          className="px-4 py-2 rounded-lg bg-[#123B70] text-white text-xs font-semibold cursor-pointer"
        >
          Ro‘yxatga qaytish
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
            onClick={() => onNavigate('/edu/students')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2878C7] hover:underline mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            O‘quvchilar ro‘yxatiga qaytish
          </button>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-[#102C50]">{student.fullName}</h1>
            <StudentStatusBadge status={student.status} />
          </div>
          <p className="text-xs font-mono-tabular text-[#4A607A] mt-1">
            Fiktiv ID: {student.studentCode} · Yaratilgan:{' '}
            {new Date(student.createdAt).toLocaleDateString('uz-UZ')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setEditing((p) => !p)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D5E2F0] bg-white hover:bg-[#F6F9FD] text-xs font-semibold text-[#123B70] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            {editing ? 'Tahrirlashni yopish' : 'Ma’lumotlarni tahrirlash'}
          </button>
          <button
            type="button"
            onClick={() => {
              setEditStatus(student.status === 'ARCHIVED' ? 'ACTIVE' : 'ARCHIVED');
              void apiRequest<{ item: StudentProfile }>(`/api/students/${student.id}`, {
                method: 'PATCH',
                token: session?.token,
                body: { status: student.status === 'ARCHIVED' ? 'ACTIVE' : 'ARCHIVED' },
              }).then((res) => {
                setStudent(res.item);
                onSuccessToast(`Profil holati yangilandi: ${res.item.status}`);
              });
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#EAF2FA] hover:bg-[#DCE9F7] text-xs font-semibold text-[#123B70] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Archive className="w-3.5 h-3.5" />
            {student.status === 'ARCHIVED' ? 'Faollashtirish' : 'Arxivlash'}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-[#FDECEC] border border-[#F5C0C0] text-sm text-[#B53232]">
          {error}
        </div>
      )}

      {/* Mandatory Audit Transparency Banner */}
      <div className="bg-[#EAF2FA] border border-[#BFD6EE] rounded-xl p-4 flex items-start gap-3 text-xs text-[#123B70]">
        <ShieldCheck className="w-4 h-4 text-[#2878C7] shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold">Audit nazorati qayd etildi:</span> Ushbu profilga kirish
          audit jurnalida (<code className="font-mono-tabular">STUDENT_PROFILE_VIEWED</code>)
          saqlandi. Kirish maqsadi: <em>{loggedPurpose}</em>.
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Synthetic Photo & Metadata */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-[#DCE7F3] rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#102C50]">Sun’iy o‘quvchi surati (Demo)</h2>
              <button
                type="button"
                onClick={() => {
                  setPhotoEditing((prev) => !prev);
                  setNewPhotoFile(null);
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#EAF2FA] hover:bg-[#DCE9F7] text-[#123B70] text-[11px] font-semibold cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                {photoEditing ? 'Bekor qilish' : 'Suratni yangilash'}
              </button>
            </div>

            {photoEditing ? (
              <div className="space-y-3">
                <DocumentDropzone
                  selectedFile={newPhotoFile}
                  onFileSelected={setNewPhotoFile}
                  imagesOnly
                  compact
                  disabled={savingPhoto}
                  helperText="Yangi JPG, PNG yoki WebP o‘quvchi suratini yuklang."
                />
                {newPhotoFile && (
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      disabled={savingPhoto}
                      onClick={() => void handleUpdatePhoto()}
                      className="px-4 py-2 rounded-lg bg-[#123B70] hover:bg-[#0D2C54] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
                    >
                      {savingPhoto ? 'Saqlanmoqda...' : 'Suratni saqlash'}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-xl overflow-hidden border border-[#DCE7F3] bg-[#F6F9FD]">
                <SafeImage
                  src={student.photoUrl || ''}
                  alt={student.fullName}
                  className="w-full h-72 object-cover"
                />
              </div>
            )}

            <dl className="divide-y divide-[#EAF2FA] text-xs pt-2">
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#6B829E] flex items-center gap-1.5">
                  <GraduationCap className="w-3.5 h-3.5" /> Muassasa:
                </dt>
                <dd className="font-semibold text-[#102C50] text-right">{student.institutionName}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#6B829E]">Sinf:</dt>
                <dd className="font-semibold text-[#172B45]">{student.className}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#6B829E] flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" /> Tug‘ilgan sana:
                </dt>
                <dd className="font-mono-tabular font-semibold text-[#172B45]">
                  {student.dateOfBirth}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#6B829E] flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5" /> Vasiy aloqasi:
                </dt>
                <dd className="font-medium text-[#172B45] text-right">{student.guardianContact}</dd>
              </div>
            </dl>

            {student.notes && (
              <div className="p-3 rounded-lg bg-[#F6F9FD] border border-[#DCE7F3] text-xs text-[#4A607A]">
                <span className="font-semibold text-[#102C50] block mb-1">Izoh:</span>
                {student.notes}
              </div>
            )}
          </div>
        </div>

        {/* Right: Edit Form + Upload History & Documents */}
        <div className="lg:col-span-7 space-y-6">
          {editing && (
            <form
              onSubmit={handleSaveEdit}
              className="bg-white border border-[#2878C7] rounded-xl p-6 space-y-4"
            >
              <h2 className="text-base font-bold text-[#102C50]">O‘quvchi profilini tahrirlash</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#172B45] mb-1">F.I.Sh.</label>
                  <input
                    type="text"
                    required
                    value={editFullName}
                    onChange={(e) => setEditFullName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172B45] mb-1">Sinf</label>
                  <input
                    type="text"
                    required
                    value={editClassName}
                    onChange={(e) => setEditClassName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172B45] mb-1">
                    Vasiy aloqasi (Namuna)
                  </label>
                  <input
                    type="text"
                    required
                    value={editGuardian}
                    onChange={(e) => setEditGuardian(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172B45] mb-1">Holat</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as StudentProfileStatus)}
                    className="w-full px-3 py-2 text-sm border border-[#D5E2F0] rounded-lg bg-white focus:outline-none focus:border-[#2878C7]"
                  >
                    <option value="ACTIVE">Faol yozuv</option>
                    <option value="PENDING_REVIEW">Tekshiruv kutilmoqda</option>
                    <option value="ARCHIVED">Arxivlangan</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172B45] mb-1">Izoh</label>
                <textarea
                  rows={2}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="px-4 py-2 rounded-lg border border-[#D5E2F0] text-xs font-semibold text-[#4A607A] cursor-pointer"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#123B70] text-white text-xs font-semibold cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? 'Saqlanmoqda...' : 'O‘zgarishlarni saqlash'}
                </button>
              </div>
            </form>
          )}

          {/* Upload Student Document */}
          <div className="bg-white border border-[#DCE7F3] rounded-xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#102C50] flex items-center gap-2">
                <Upload className="w-4 h-4 text-[#2878C7]" />
                O‘quvchiga oid demo hujjat yuklash
              </h2>
              <select
                value={docType}
                onChange={(e) => setDocType(e.target.value as DocumentType)}
                className="px-3 py-1.5 text-xs border border-[#D5E2F0] rounded-lg bg-white"
              >
                <option value="SCHOOL_ENROLLMENT">Ta’lim muassasasi ma’lumotnomasi</option>
                <option value="BIRTH_CERTIFICATE">Tug‘ilganlik haqida guvohnoma</option>
                <option value="GUARDIAN_ID">Vasiy / ota-ona shaxsiy hujjati</option>
              </select>
            </div>

            <DocumentDropzone
              selectedFile={uploadFile}
              onFileSelected={setUploadFile}
              uploadProgress={uploadingDoc ? uploadProgress : null}
              disabled={uploadingDoc}
              compact
            />

            {uploadFile && (
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={uploadingDoc}
                  onClick={() => void handleUploadDocument()}
                  className="px-4 py-2 rounded-lg bg-[#123B70] hover:bg-[#0D2C54] text-white text-xs font-semibold cursor-pointer"
                >
                  {uploadingDoc ? 'Yuklanmoqda...' : 'Hujjatni biriktirish'}
                </button>
              </div>
            )}
          </div>

          {/* Linked Documents & Upload History */}
          <div className="bg-white border border-[#DCE7F3] rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-[#102C50] flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-[#2878C7]" />
              Hujjatlar va yuklash tarixi ({documents.length})
            </h2>

            {documents.length === 0 ? (
              <p className="text-xs text-[#4A607A] py-3">
                Ushbu o‘quvchiga biriktirilgan alohida hujjatlar hali yo‘q.
              </p>
            ) : (
              <div className="space-y-3">
                {documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="p-3.5 rounded-lg border border-[#DCE7F3] bg-[#F9FBFE] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-sm font-semibold text-[#102C50]">{doc.fileName}</div>
                      <div className="text-xs text-[#4A607A] mt-0.5">
                        {DOC_TYPE_LABELS_UZ[doc.documentType]} · Yuklangan:{' '}
                        {new Date(doc.createdAt).toLocaleDateString('uz-UZ')}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <DocumentStatusBadge status={doc.reviewStatus} />
                      <button
                        type="button"
                        onClick={() => setPreviewDoc(doc)}
                        className="px-3 py-1.5 rounded-md bg-[#EAF2FA] text-[#123B70] text-xs font-semibold cursor-pointer"
                      >
                        Ko‘rish
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void downloadProtectedFile(
                            `/api/documents/${doc.id}/download`,
                            doc.fileName,
                            session?.token || null,
                          )
                        }
                        className="px-3 py-1.5 rounded-md border border-[#D5E2F0] text-[#4A607A] text-xs font-semibold cursor-pointer"
                      >
                        Yuklab olish
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {previewDoc && (
              <div className="pt-3 border-t border-[#DCE7F3]">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-[#102C50]">
                    Ko‘rib chiqish: {previewDoc.fileName}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPreviewDoc(null)}
                    className="text-xs text-[#2878C7] font-semibold cursor-pointer"
                  >
                    Yopish
                  </button>
                </div>
                <ProtectedDocumentPreview
                  documentId={previewDoc.id}
                  fileName={previewDoc.fileName}
                  mimeType={previewDoc.mimeType}
                  token={session?.token || null}
                  previewText={previewDoc.previewText}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
