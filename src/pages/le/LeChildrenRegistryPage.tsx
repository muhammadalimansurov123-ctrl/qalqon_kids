import React, { useEffect, useState } from 'react';
import { FileCheck2, Gavel, Search, Users } from 'lucide-react';
import { BirthCertificateModal } from '../../components/BirthCertificateCard.tsx';
import { DecisionModal } from '../../components/DecisionModal.tsx';
import { SafeImage } from '../../components/SafeImage.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import type { StudentProfile } from '../../types.ts';

interface LeChildrenRegistryPageProps {
  globalSearch?: string;
  onNavigate: (path: string) => void;
  onSuccessToast: (msg: string) => void;
}

export const LeChildrenRegistryPage: React.FC<LeChildrenRegistryPageProps> = ({
  globalSearch = '',
  onNavigate,
  onSuccessToast,
}) => {
  const { session } = useAuth();
  const [children, setChildren] = useState<StudentProfile[]>([]);
  const [search, setSearch] = useState(globalSearch);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [certTarget, setCertTarget] = useState<StudentProfile | null>(null);
  const [decisionTarget, setDecisionTarget] = useState<StudentProfile | null>(null);

  useEffect(() => {
    setSearch(globalSearch);
  }, [globalSearch]);

  useEffect(() => {
    if (!session?.token) return;
    setLoading(true);
    void apiRequest<{ items: StudentProfile[] }>(
      `/api/le/children?q=${encodeURIComponent(search.trim())}`,
      { token: session.token },
    )
      .then((res) => setChildren(res.items))
      .catch((err) => setError(err instanceof Error ? err.message : 'Bazani yuklashda xatolik.'))
      .finally(() => setLoading(false));
  }, [session?.token, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#102C50] flex items-center gap-2.5">
            <Users className="w-6 h-6 text-[#2878C7]" />
            <span>Bolalar bazasi (Demo)</span>
          </h1>
          <p className="text-sm text-[#4A607A] mt-0.5">
            Tizimga doimiy biriktirilgan sun’iy bolalar profillari, tug‘ilganlik guvohnomalari va
            qaror chiqarish.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#6B829E] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Ism, ID, sinf yoki FHDYo..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
          />
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-[#FDECEC] border border-[#F5C0C0] text-sm text-[#B53232]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-[#DCE7F3] rounded-xl p-10 text-center text-sm text-[#4A607A]">
          Baza yuklanmoqda...
        </div>
      ) : children.length === 0 ? (
        <div className="bg-white border border-[#DCE7F3] rounded-xl p-10 text-center text-sm text-[#4A607A]">
          Qidiruv bo‘yicha yozuvlar topilmadi.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {children.map((st) => (
            <div
              key={st.id}
              className="bg-white border border-[#DCE7F3] rounded-xl overflow-hidden flex flex-col"
            >
              <div className="h-52 bg-[#EAF2FA] overflow-hidden relative">
                <SafeImage
                  src={st.photoUrl || ''}
                  alt={st.fullName}
                  className="w-full h-full object-cover object-top"
                />
              </div>

              <div className="p-4 flex-1 flex flex-col gap-2">
                <div>
                  <h2 className="text-sm font-bold text-[#102C50] truncate">{st.fullName}</h2>
                  <div className="text-xs font-mono-tabular text-[#2878C7] mt-0.5">
                    {st.studentCode} · {st.className}
                  </div>
                </div>

                <div className="text-[11px] text-[#4A607A] space-y-0.5 flex-1">
                  <div>
                    Tug‘ilgan sana:{' '}
                    <span className="font-mono-tabular font-medium text-[#172B45]">
                      {st.dateOfBirth}
                    </span>
                  </div>
                  {st.birthCertificate && (
                    <div className="truncate">
                      Guvohnoma:{' '}
                      <span className="font-mono-tabular font-medium text-[#123B70]">
                        {st.birthCertificate.seriesNumber}
                      </span>
                    </div>
                  )}
                  <div className="truncate">{st.institutionName}</div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#EAF2FA]">
                  <button
                    type="button"
                    disabled={!st.birthCertificate}
                    onClick={() => setCertTarget(st)}
                    className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#E8F7F2] hover:bg-[#D5F0E6] disabled:opacity-45 text-[#0F5D46] text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <FileCheck2 className="w-3.5 h-3.5" />
                    Guvohnoma
                  </button>
                  <button
                    type="button"
                    onClick={() => setDecisionTarget(st)}
                    className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#123B70] hover:bg-[#0D2C54] text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <Gavel className="w-3.5 h-3.5" />
                    Qaror
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <BirthCertificateModal
        open={Boolean(certTarget)}
        onClose={() => setCertTarget(null)}
        certificate={certTarget?.birthCertificate || null}
        studentCode={certTarget?.studentCode}
        photoUrl={certTarget?.photoUrl}
        institutionName={certTarget?.institutionName}
      />

      <DecisionModal
        open={Boolean(decisionTarget)}
        onClose={() => setDecisionTarget(null)}
        student={decisionTarget}
        onCreated={(dec) => {
          onSuccessToast(`Qaror rasmiylashtirildi: ${dec.decisionRef}`);
          onNavigate('/le/decisions');
        }}
      />
    </div>
  );
};
