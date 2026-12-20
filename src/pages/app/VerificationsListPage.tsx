import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, PlusCircle, Search, ShieldCheck } from 'lucide-react';
import { VerificationStatusBadge } from '../../components/StatusIndicator.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import {
  DOC_TYPE_LABELS_UZ,
  VERIFICATION_STATUS_LABELS_UZ,
  type VerificationRequest,
  type VerificationStatus,
} from '../../types.ts';

interface VerificationsListPageProps {
  mode: 'ACTIVE' | 'HISTORY';
  globalSearch: string;
  onNavigate: (path: string) => void;
}

const STATUS_FILTERS: Array<{ value: string; label: string }> = [
  { value: 'ALL', label: 'Barchasi' },
  { value: 'PENDING', label: VERIFICATION_STATUS_LABELS_UZ.PENDING },
  { value: 'UNDER_REVIEW', label: VERIFICATION_STATUS_LABELS_UZ.UNDER_REVIEW },
  { value: 'REVIEW_REQUIRED', label: VERIFICATION_STATUS_LABELS_UZ.REVIEW_REQUIRED },
  { value: 'VERIFIED', label: VERIFICATION_STATUS_LABELS_UZ.VERIFIED },
  { value: 'UNABLE_TO_VERIFY', label: VERIFICATION_STATUS_LABELS_UZ.UNABLE_TO_VERIFY },
];

export const VerificationsListPage: React.FC<VerificationsListPageProps> = ({
  mode,
  globalSearch,
  onNavigate,
}) => {
  const { session } = useAuth();
  const [items, setItems] = useState<VerificationRequest[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!session?.token) return;
      setLoading(true);
      setError(null);
      try {
        const res = await apiRequest<{ items: VerificationRequest[] }>('/api/verifications', {
          token: session.token,
        });
        if (active) setItems(res.items);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Ro‘yxatni yuklashda xatolik.');
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [session?.token]);

  const effectiveSearch = (search || globalSearch).trim().toLowerCase();

  const filtered = useMemo(() => {
    return items.filter((v) => {
      if (mode === 'HISTORY' && !['VERIFIED', 'UNABLE_TO_VERIFY'].includes(v.status)) {
        if (statusFilter === 'ALL') return false;
      }
      if (statusFilter !== 'ALL' && v.status !== (statusFilter as VerificationStatus)) {
        return false;
      }
      if (effectiveSearch) {
        return (
          v.fullName.toLowerCase().includes(effectiveSearch) ||
          v.referenceCode.toLowerCase().includes(effectiveSearch) ||
          v.documentNumber.toLowerCase().includes(effectiveSearch) ||
          v.legalAuthNumber.toLowerCase().includes(effectiveSearch)
        );
      }
      return true;
    });
  }, [items, mode, statusFilter, effectiveSearch]);

  const canCreate = session?.user.role !== 'AUDITOR';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#123B70] tracking-tight">
            {mode === 'HISTORY' ? 'Tasdiqlash tarixi' : 'Shaxsni tasdiqlash so‘rovlari'}
          </h1>
          <p className="text-sm text-[#4A607A]">
            {mode === 'HISTORY'
              ? 'Yakuniy qaror qabul qilingan tasdiqlash yozuvlari arxivi'
              : 'Faol va ko‘rib chiqilayotgan tasdiqlash so‘rovlari ro‘yxati'}
          </p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={() => onNavigate('/verification/new')}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#123B70] hover:bg-[#0D2C54] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            Yangi so‘rov yaratish
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#DCE7F3] rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#6B829E] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="F.I.Sh., ariza kodi yoki hujjat raqami bo‘yicha..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F1F5FA] rounded-lg">
          {STATUS_FILTERS.map((tab) => (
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

      {error && (
        <div className="p-4 rounded-xl bg-[#FDECEC] border border-[#F5C0C0] text-sm text-[#B53232]">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="bg-white border border-[#DCE7F3] rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-[#4A607A]">Yuklanmoqda...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <ShieldCheck className="w-10 h-10 text-[#9BB0C7] mx-auto mb-3" />
            <h2 className="text-base font-semibold text-[#123B70] mb-1">So‘rovlar topilmadi</h2>
            <p className="text-xs text-[#4A607A] mb-4">
              Qidiruv shartlarini o‘zgartiring yoki yangi tasdiqlash so‘rovini yarating.
            </p>
            {canCreate && (
              <button
                type="button"
                onClick={() => onNavigate('/verification/new')}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#123B70] text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                Yangi so‘rov qo‘shish
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EAF2FA] bg-[#F6F9FD] text-[11px] font-semibold text-[#4A607A]">
                  <th className="py-3 px-4">Kod</th>
                  <th className="py-3 px-4">F.I.Sh.</th>
                  <th className="py-3 px-4">Hujjat turi va raqami</th>
                  <th className="py-3 px-4">Huquqiy asos</th>
                  <th className="py-3 px-4">Holat</th>
                  <th className="py-3 px-4">Sana</th>
                  <th className="py-3 px-4 text-right">Amal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAF2FA] text-sm">
                {filtered.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => onNavigate(`/verification/${item.id}`)}
                    className="hover:bg-[#F6F9FD] cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 px-4 font-mono-tabular text-xs font-semibold text-[#2878C7] whitespace-nowrap">
                      {item.referenceCode}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[#172B45]">{item.fullName}</div>
                      <div className="text-xs text-[#6B829E] font-mono-tabular">
                        Tug‘ilgan: {item.dateOfBirth}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-xs font-medium text-[#172B45]">
                        {DOC_TYPE_LABELS_UZ[item.documentType]}
                      </div>
                      <div className="text-xs text-[#4A607A] font-mono-tabular">
                        {item.documentNumber}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono-tabular text-xs text-[#4A607A] whitespace-nowrap">
                      {item.legalAuthNumber}
                    </td>
                    <td className="py-3.5 px-4">
                      <VerificationStatusBadge status={item.status} />
                    </td>
                    <td className="py-3.5 px-4 font-mono-tabular text-xs text-[#6B829E] whitespace-nowrap">
                      {new Date(item.createdAt).toLocaleDateString('uz-UZ')}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#123B70]">
                        Ko‘rish <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
