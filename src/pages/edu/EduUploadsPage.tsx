import React, { useEffect, useState } from 'react';
import { History } from 'lucide-react';
import { DocumentStatusBadge } from '../../components/StatusIndicator.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { DOC_TYPE_LABELS_UZ, type DocumentRecord } from '../../types.ts';

export const EduUploadsPage: React.FC = () => {
  const { session } = useAuth();
  const [uploads, setUploads] = useState<DocumentRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!session?.token) return;
    setLoading(true);
    void apiRequest<{ items: DocumentRecord[] }>('/api/edu/uploads', { token: session.token })
      .then((res) => setUploads(res.items))
      .finally(() => setLoading(false));
  }, [session?.token]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#102C50] flex items-center gap-2">
          <History className="w-6 h-6 text-[#2878C7]" />
          Yuklash tarixi
        </h1>
        <p className="text-sm text-[#4A607A] mt-0.5">
          Ta’lim muassasasi tomonidan yuklangan barcha sun’iy surat va hujjatlar jurnali.
        </p>
      </div>

      <div className="bg-white border border-[#DCE7F3] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F6F9FD] text-[#4A607A] border-b border-[#DCE7F3]">
              <tr>
                <th className="py-3 px-4 font-semibold">Fayl nomi</th>
                <th className="py-3 px-4 font-semibold">Turi</th>
                <th className="py-3 px-4 font-semibold">Hajmi</th>
                <th className="py-3 px-4 font-semibold">Yuklagan xodim</th>
                <th className="py-3 px-4 font-semibold">Saqlash muddati</th>
                <th className="py-3 px-4 font-semibold">Holat</th>
                <th className="py-3 px-4 font-semibold">Sana</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAF2FA]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#4A607A]">
                    Yuklanmoqda...
                  </td>
                </tr>
              ) : uploads.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#4A607A]">
                    Yuklash tarixi bo‘sh.
                  </td>
                </tr>
              ) : (
                uploads.map((doc) => (
                  <tr key={doc.id} className="hover:bg-[#F9FBFE]">
                    <td className="py-3 px-4 font-semibold text-[#102C50]">{doc.fileName}</td>
                    <td className="py-3 px-4 text-[#4A607A]">
                      {DOC_TYPE_LABELS_UZ[doc.documentType]}
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-[#4A607A]">
                      {(doc.fileSize / 1024).toFixed(1)} KB
                    </td>
                    <td className="py-3 px-4 text-[#172B45]">{doc.uploadedByName}</td>
                    <td className="py-3 px-4 font-mono-tabular text-[#4A607A]">
                      {doc.retentionUntil}
                    </td>
                    <td className="py-3 px-4">
                      <DocumentStatusBadge status={doc.reviewStatus} />
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-[#6B829E]">
                      {new Date(doc.createdAt).toLocaleString('uz-UZ')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
