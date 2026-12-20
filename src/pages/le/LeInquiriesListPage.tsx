import React, { useEffect, useMemo, useState } from 'react';
import { Eye, PlusCircle, Search } from 'lucide-react';
import { InquiryStatusBadge } from '../../components/StatusIndicator.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { INQUIRY_STATUS_LABELS_UZ, type IncidentInquiry, type InquiryStatus } from '../../types.ts';

interface LeInquiriesListPageProps {
  globalSearch: string;
  onNavigate: (path: string) => void;
}

const STATUS_TABS: Array<{ value: 'ALL' | InquiryStatus; label: string }> = [
  { value: 'ALL', label: 'Barçasi' },
  { value: 'NEW', label: INQUIRY_STATUS_LABELS_UZ.NEW },
  { value: 'UNDER_REVIEW', label: INQUIRY_STATUS_LABELS_UZ.UNDER_REVIEW },
  { value: 'WAITING_FOR_INFORMATION', label: INQUIRY_STATUS_LABELS_UZ.WAITING_FOR_INFORMATION },
  { value: 'COMPLETED', label: INQUIRY_STATUS_LABELS_UZ.COMPLETED },
  { value: 'CLOSED', label: INQUIRY_STATUS_LABELS_UZ.CLOSED },
];

export const LeInquiriesListPage: React.FC<LeInquiriesListPageProps> = ({
  globalSearch,
  onNavigate,
}) => {
  const { session } = useAuth();
  const [inquiries, setInquiries] = useState<IncidentInquiry[]>([]);
  const [search, setSearch] = useState(globalSearch);
  const [statusFilter, setStatusFilter] = useState<'ALL' | InquiryStatus>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSearch(globalSearch);
  }, [globalSearch]);

  useEffect(() => {
    if (!session?.token) return;
    setLoading(true);
    void apiRequest<{ items: IncidentInquiry[] }>('/api/inquiries', { token: session.token })
      .then((res) => setInquiries(res.items))
      .catch((err) => setError(err instanceof Error ? err.message : 'Yuklaşda xatolik.'))
      .finally(() => setLoading(false));
  }, [session?.token]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inquiries.filter((i) => {
      if (statusFilter !== 'ALL' && i.status !== statusFilter) return false;
      if (q) {
        return (
          i.incidentRef.toLowerCase().includes(q) ||
          i.legalAuthNumber.toLowerCase().includes(q) ||
          i.purpose.toLowerCase().includes(q) ||
          (i.authorizedStudentCode || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [inquiries, search, statusFilter]);

  const canCreate = session?.user.role === 'LAW_ENFORCEMENT' || session?.user.role === 'SUPER_ADMIN';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#102C50]">Hodisalar va sörovlar tarixi</h1>
          <p className="text-sm text-[#4A607A] mt-0.5">
            Huquqiy asos raqami bilan röyxatga olingan barça demo hodisa sörovlari.
          </p>
        </div>
        {canCreate && (
          <button
            type="button"
            onClick={() => onNavigate('/le/inquiries/new')}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#123B70] hover:bg-[#0D2C54] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            Yangi sörov
          </button>
        )}
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-[#FDECEC] border border-[#F5C0C0] text-sm text-[#B53232]">
          {error}
        </div>
      )}

      <div className="bg-white border border-[#DCE7F3] rounded-xl p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#6B829E] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Sörov raqami (INC-...), ruxsatnoma (HUQ-...) yoki maqsad böyiça qidiriş..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                statusFilter === tab.value
                  ? 'bg-[#123B70] text-white'
                  : 'bg-[#F6F9FD] text-[#4A607A] hover:bg-[#EAF2FA]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-[#DCE7F3] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F6F9FD] text-[#4A607A] border-b border-[#DCE7F3]">
              <tr>
                <th className="py-3 px-4 font-semibold">Sörov raqami</th>
                <th className="py-3 px-4 font-semibold">Huquqiy asos</th>
                <th className="py-3 px-4 font-semibold">Maqsad</th>
                <th className="py-3 px-4 font-semibold">Masʼul xodim</th>
                <th className="py-3 px-4 font-semibold">Holat</th>
                <th className="py-3 px-4 font-semibold text-right">Amal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAF2FA]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#4A607A]">
                    Yuklanmoqda...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#4A607A]">
                    Mos hodisa sörovlari topilmadi.
                  </td>
                </tr>
              ) : (
                filtered.map((inq) => (
                  <tr key={inq.id} className="hover:bg-[#F9FBFE]">
                    <td className="py-3 px-4 font-mono-tabular font-bold text-[#123B70]">
                      {inq.incidentRef}
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-[#4A607A]">
                      {inq.legalAuthNumber}
                    </td>
                    <td className="py-3 px-4 text-[#172B45] max-w-xs truncate">{inq.purpose}</td>
                    <td className="py-3 px-4 text-[#4A607A]">{inq.assignedOfficerName}</td>
                    <td className="py-3 px-4">
                      <InquiryStatusBadge status={inq.status} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onNavigate(`/le/inquiries/${inq.id}`)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#EAF2FA] hover:bg-[#DCE9F7] text-[#123B70] font-semibold cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Köriş
                      </button>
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
