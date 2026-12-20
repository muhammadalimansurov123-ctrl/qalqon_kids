import React, { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  Clock,
  FileCheck2,
  FolderPlus,
  PlusCircle,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { CaseStatusBadge } from '../../components/StatusIndicator.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { VERIFICATION_STATUS_LABELS_UZ, type CaseRecord, type VerificationStatus } from '../../types.ts';

interface SummaryResponse {
  isDemo: boolean;
  totals: {
    totalVerifications: number;
    pendingReviews: number;
    completedReviews: number;
    documentsAwaitingReview: number;
    totalCases: number;
    totalDocuments: number;
  };
  statusBreakdown: Array<{ status: VerificationStatus; count: number }>;
  monthlyActivity: Array<{ month: string; requests: number; verified: number; reviewRequired: number }>;
}

interface DashboardPageProps {
  onNavigate: (path: string) => void;
  recentLogs: Array<{ id: string; description: string; actorName: string; createdAt: string }>;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate, recentLogs }) => {
  const { session } = useAuth();
  const [summary, setSummary] = useState<SummaryResponse | null>(null);
  const [cases, setCases] = useState<CaseRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!session?.token) return;
      setLoading(true);
      setError(null);
      try {
        const [sumRes, caseRes] = await Promise.all([
          apiRequest<SummaryResponse>('/api/reports/summary', { token: session.token }),
          apiRequest<{ items: CaseRecord[] }>('/api/cases', { token: session.token }),
        ]);
        if (!active) return;
        setSummary(sumRes);
        setCases(caseRes.items.slice(0, 5));
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Ma’lumotlarni yuklashda xatolik.');
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [session?.token]);

  const canModify = session?.user.role !== 'AUDITOR';

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white border border-[#DCE7F3] rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-72 bg-white border border-[#DCE7F3] rounded-xl animate-pulse" />
      </div>
    );
  }

  if (error || !summary) {
    return (
      <div className="bg-white border border-[#F5C0C0] rounded-xl p-6 text-sm text-[#B53232]">
        {error || 'Panel ma’lumotlari yuklanmadi.'}
      </div>
    );
  }

  const chartStatusData = summary.statusBreakdown.map((item) => ({
    name: VERIFICATION_STATUS_LABELS_UZ[item.status],
    soni: item.count,
  }));

  return (
    <div className="space-y-6">
      {/* Header & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#123B70] tracking-tight">Boshqaruv paneli</h1>
          <p className="text-sm text-[#4A607A]">
            Shaxsni tasdiqlash so‘rovlari, hujjatlar va ishlar holati bo‘yicha umumiy ko‘rinish
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {canModify && (
            <>
              <button
                type="button"
                onClick={() => onNavigate('/verification/new')}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#123B70] hover:bg-[#0D2C54] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                Yangi tasdiqlash
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/documents')}
                className="inline-flex items-center gap-2 px-3.5 py-2 bg-white border border-[#D5E2F0] hover:bg-[#F6F9FD] text-[#123B70] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Upload className="w-4 h-4 text-[#2878C7]" />
                Hujjat yuklash
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/cases')}
                className="inline-flex items-center gap-2 px-3.5 py-2 bg-white border border-[#D5E2F0] hover:bg-[#F6F9FD] text-[#123B70] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FolderPlus className="w-4 h-4 text-[#2878C7]" />
                Ishlar
              </button>
            </>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('/verification')}
          className="text-left bg-white border border-[#DCE7F3] hover:border-[#2878C7] rounded-xl p-5 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-[#4A607A]">Jami tasdiqlash so‘rovlari</span>
            <ShieldCheck className="w-4 h-4 text-[#2878C7]" />
          </div>
          <div className="text-3xl font-bold text-[#123B70] tabular-nums">
            {summary.totals.totalVerifications}
          </div>
          <div className="text-xs text-[#6B829E] mt-1">Namuna yozuvlar</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('/verification')}
          className="text-left bg-white border border-[#DCE7F3] hover:border-[#2878C7] rounded-xl p-5 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-[#4A607A]">Ko‘rib chiqish kutilmoqda</span>
            <Clock className="w-4 h-4 text-[#E9A23B]" />
          </div>
          <div className="text-3xl font-bold text-[#123B70] tabular-nums">
            {summary.totals.pendingReviews}
          </div>
          <div className="text-xs text-[#6B829E] mt-1">Faol tekshiruvlar</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('/verification/history')}
          className="text-left bg-white border border-[#DCE7F3] hover:border-[#2878C7] rounded-xl p-5 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-[#4A607A]">Yakunlangan tekshiruvlar</span>
            <ShieldCheck className="w-4 h-4 text-[#16A37A]" />
          </div>
          <div className="text-3xl font-bold text-[#123B70] tabular-nums">
            {summary.totals.completedReviews}
          </div>
          <div className="text-xs text-[#6B829E] mt-1">Qaror qabul qilingan</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('/documents')}
          className="text-left bg-white border border-[#DCE7F3] hover:border-[#2878C7] rounded-xl p-5 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-[#4A607A]">Tekshiruvdagi hujjatlar</span>
            <FileCheck2 className="w-4 h-4 text-[#2878C7]" />
          </div>
          <div className="text-3xl font-bold text-[#123B70] tabular-nums">
            {summary.totals.documentsAwaitingReview}
          </div>
          <div className="text-xs text-[#6B829E] mt-1">
            Jami {summary.totals.totalDocuments} ta hujjatdan
          </div>
        </button>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-[#DCE7F3] rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-[#123B70]">Oylik faollik dinamikasi</h2>
              <p className="text-xs text-[#4A607A]">Namuna ko‘rsatkichlar (so‘rovlar va tasdiqlanganlar)</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/reports')}
              className="text-xs font-semibold text-[#2878C7] hover:underline cursor-pointer"
            >
              Batafsil hisobot
            </button>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={summary.monthlyActivity}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EAF2FA" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#4A607A' }} />
                <YAxis tick={{ fontSize: 12, fill: '#4A607A' }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="requests"
                  name="Jami so‘rovlar"
                  stroke="#123B70"
                  fill="#EAF2FA"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="verified"
                  name="Tasdiqlangan"
                  stroke="#16A37A"
                  fill="#E8F7F2"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#DCE7F3] rounded-xl p-6">
          <div className="mb-4">
            <h2 className="text-base font-bold text-[#123B70]">So‘rovlar holati taqsimoti</h2>
            <p className="text-xs text-[#4A607A]">Joriy demo holatlar bo‘yicha soni</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartStatusData} layout="vertical" margin={{ left: 10, right: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EAF2FA" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: '#4A607A' }} />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={120}
                  tick={{ fontSize: 11, fill: '#172B45' }}
                />
                <Tooltip />
                <Bar dataKey="soni" name="Soni" fill="#2878C7" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Cases & Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-[#DCE7F3] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#EAF2FA] flex items-center justify-between">
            <h2 className="text-base font-bold text-[#123B70]">So‘nggi ishlar (Cases)</h2>
            <button
              type="button"
              onClick={() => onNavigate('/cases')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2878C7] hover:underline cursor-pointer"
            >
              Barchasi <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EAF2FA] bg-[#F6F9FD] text-[11px] font-semibold text-[#4A607A]">
                  <th className="py-2.5 px-4">Raqam</th>
                  <th className="py-2.5 px-4">Ish nomi</th>
                  <th className="py-2.5 px-4">Mas’ul</th>
                  <th className="py-2.5 px-4">Holat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAF2FA] text-sm">
                {cases.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => onNavigate(`/cases/${c.id}`)}
                    className="hover:bg-[#F6F9FD] cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4 font-mono-tabular text-xs font-semibold text-[#2878C7] whitespace-nowrap">
                      {c.caseNumber}
                    </td>
                    <td className="py-3 px-4 font-medium text-[#172B45] max-w-[220px] truncate">
                      {c.title}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#4A607A] whitespace-nowrap">
                      {c.assignedOfficerName}
                    </td>
                    <td className="py-3 px-4">
                      <CaseStatusBadge status={c.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#DCE7F3] rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#123B70]">So‘nggi faoliyat</h2>
            {session?.user.role !== 'OFFICER' && (
              <button
                type="button"
                onClick={() => onNavigate('/audit')}
                className="text-xs font-semibold text-[#2878C7] hover:underline cursor-pointer"
              >
                Audit jurnali
              </button>
            )}
          </div>
          <div className="space-y-3">
            {recentLogs.slice(0, 5).map((log) => (
              <div key={log.id} className="pb-3 border-b border-[#EAF2FA] last:border-b-0 last:pb-0">
                <p className="text-xs text-[#172B45] leading-relaxed">{log.description}</p>
                <div className="flex items-center gap-2 text-[11px] text-[#6B829E] mt-1">
                  <span>{log.actorName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">
                    {new Date(log.createdAt).toLocaleString('uz-UZ')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
