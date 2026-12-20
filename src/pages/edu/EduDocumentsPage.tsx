import React, { useEffect, useState } from 'react';
import { FileCheck2, Upload } from 'lucide-react';
import { DocumentDropzone, type SelectedUploadFile } from '../../components/DocumentDropzone.tsx';
import { ProtectedDocumentPreview } from '../../components/ProtectedDocumentPreview.tsx';
import { DocumentStatusBadge } from '../../components/StatusIndicator.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest, downloadProtectedFile, uploadJsonWithProgress } from '../../lib/api.ts';
import {
  DOC_TYPE_LABELS_UZ,
  type DocumentRecord,
  type DocumentType,
  type StudentProfile,
} from '../../types.ts';

interface EduDocumentsPageProps {
  onSuccessToast: (msg: string) => void;
}

export const EduDocumentsPage: React.FC<EduDocumentsPageProps> = ({ onSuccessToast }) => {
  const { session } = useAuth();
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [docType, setDocType] = useState<DocumentType>('SCHOOL_ENROLLMENT');
  const [uploadFile, setUploadFile] = useState<SelectedUploadFile | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<DocumentRecord | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAll = async () => {
    if (!session?.token) return;
    try {
      const [docsRes, stuRes] = await Promise.all([
        apiRequest<{ items: DocumentRecord[] }>('/api/documents', { token: session.token }),
        apiRequest<{ items: StudentProfile[] }>('/api/students', { token: session.token }),
      ]);
      setDocuments(docsRes.items);
      setStudents(stuRes.items);
      if (!selectedStudentId && stuRes.items[0]) {
        setSelectedStudentId(stuRes.items[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Hujjatlarni yuklashda xatolik.');
    }
  };

  useEffect(() => {
    void loadAll();
  }, [session?.token]);

  const handleUpload = async () => {
    if (!session?.token || !uploadFile) return;
    setUploading(true);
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
          studentId: selectedStudentId || undefined,
          institutionId: session.user.institutionId,
        },
        onProgress: setUploadProgress,
      });
      onSuccessToast('Maktab hujjati himoyalangan omborga yuklandi.');
      setUploadFile(null);
      setUploadProgress(null);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Yuklashda xatolik.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#102C50]">Maktab hujjatlari boshqaruvi</h1>
        <p className="text-sm text-[#4A607A] mt-0.5">
          Faqat ta’lim muassasangizga tegishli demo hujjatlarni yuklash va ko‘rib chiqish.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-[#FDECEC] border border-[#F5C0C0] text-sm text-[#B53232]">
          {error}
        </div>
      )}

      <div className="bg-white border border-[#DCE7F3] rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-base font-bold text-[#102C50]">
          <Upload className="w-4 h-4 text-[#2878C7]" />
          <span>Yangi hujjat yuklash</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#172B45] mb-1">
              O‘quvchi profiliga biriktirish
            </label>
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#D5E2F0] rounded-lg bg-white"
            >
              <option value="">Umumiy maktab hujjati</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.studentCode} — {s.fullName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#172B45] mb-1">Hujjat turi</label>
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value as DocumentType)}
              className="w-full px-3 py-2 text-sm border border-[#D5E2F0] rounded-lg bg-white"
            >
              <option value="SCHOOL_ENROLLMENT">Ta’lim muassasasi ma’lumotnomasi</option>
              <option value="BIRTH_CERTIFICATE">Tug‘ilganlik haqida guvohnoma</option>
              <option value="GUARDIAN_ID">Vasiy / ota-ona shaxsiy hujjati</option>
            </select>
          </div>
        </div>

        <DocumentDropzone
          selectedFile={uploadFile}
          onFileSelected={setUploadFile}
          uploadProgress={uploading ? uploadProgress : null}
          disabled={uploading}
          compact
        />

        {uploadFile && (
          <div className="flex justify-end">
            <button
              type="button"
              disabled={uploading}
              onClick={() => void handleUpload()}
              className="px-4 py-2 rounded-lg bg-[#123B70] hover:bg-[#0D2C54] text-white text-xs font-semibold cursor-pointer"
            >
              {uploading ? 'Yuklanmoqda...' : 'Omborga saqlash'}
            </button>
          </div>
        )}
      </div>

      <div className="bg-white border border-[#DCE7F3] rounded-xl p-6 space-y-4">
        <h2 className="text-base font-bold text-[#102C50] flex items-center gap-2">
          <FileCheck2 className="w-4 h-4 text-[#2878C7]" />
          Muassasa hujjatlari ({documents.length})
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F6F9FD] text-[#4A607A] border-b border-[#DCE7F3]">
              <tr>
                <th className="py-2.5 px-3 font-semibold">Fayl nomi</th>
                <th className="py-2.5 px-3 font-semibold">Hujjat turi</th>
                <th className="py-2.5 px-3 font-semibold">Yuklagan</th>
                <th className="py-2.5 px-3 font-semibold">Holat</th>
                <th className="py-2.5 px-3 font-semibold text-right">Amal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAF2FA]">
              {documents.map((doc) => (
                <tr key={doc.id}>
                  <td className="py-3 px-3 font-semibold text-[#102C50]">{doc.fileName}</td>
                  <td className="py-3 px-3 text-[#4A607A]">
                    {DOC_TYPE_LABELS_UZ[doc.documentType]}
                  </td>
                  <td className="py-3 px-3 text-[#4A607A]">{doc.uploadedByName}</td>
                  <td className="py-3 px-3">
                    <DocumentStatusBadge status={doc.reviewStatus} />
                  </td>
                  <td className="py-3 px-3 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => setPreviewDoc(doc)}
                      className="px-2.5 py-1 rounded bg-[#EAF2FA] text-[#123B70] font-semibold cursor-pointer"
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
                      className="px-2.5 py-1 rounded border border-[#D5E2F0] text-[#4A607A] font-semibold cursor-pointer"
                    >
                      Yuklash
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {previewDoc && (
          <div className="pt-4 border-t border-[#DCE7F3]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-[#102C50]">{previewDoc.fileName}</span>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="text-xs font-semibold text-[#2878C7] cursor-pointer"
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
  );
};
