import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { exportAnalyticsReportPdf } from '../../lib/pdfExport.ts';
import {
  CASE_STATUS_LABELS_UZ,
  DOC_REVIEW_LABELS_UZ,
  INQUIRY_STATUS_LABELS_UZ,
  type CaseStatus,
  type DocumentReviewStatus,
  type InquiryStatus,
} from '../../types.ts';

interface SummaryResponse {
  isDemo: boolean;
  totals: {
    totalVerifications: number;
    pendingReviews: number;
    completedReviews: number;
    documentsAwaitingReview: number;
    totalCases: number;
    totalDocuments: number;
    totalStudents: number;
    pendingStudentReviews: number;
    totalInquiries: number;
    openInquiries: number;
    completedInquiries: number;
    totalInstitutions: number;
  };
  inquiryBreakdown: Array<{ status: InquiryStatus; count: number }>;
  caseBreakdown: Array<{ status: CaseStatus; count: number }>;
  docBreakdown: Array<{ status: DocumentReviewStatus; count: number }>;
  activityByInstitution: Array<{
    institutionId: string;
    name: string;
    type: string;
    students: number;
    inquiries: number;
    documents: number;
  }>;
  auditStats: Array<{ eventType: string; count: number }>;
  monthlyActivity: Array<{ month: string; requests: number; verified: number; reviewRequired: number }>;
}

const COLORS = ['#123B70', '#2878C7', '#E9A23B', '#16A37A', '#6B829E'];

export const ReportsPage: React.FC<{ onSuccessToast: (msg: string) => void }> = ({
  onSuccessToast,
}) => {
  const { session } = useAuth();
  const { lang, t } = useLanguage();
  const [summary, setSummary] = useState<SummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!session?.token) return;
      try {
        const res = await apiRequest<SummaryResponse>('/api/reports/summary', {
          token: session.token,
        });
        if (active) setSummary(res);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [session?.token]);

  const handleExport = async (format: 'CSV' | 'JSON' | 'PDF') => {
    if (!session?.token || !summary) return;
    setExporting(true);
    try {
      const resp = await fetch('/api/reports/export', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ format }),
      });

      if (format === 'PDF') {
        exportAnalyticsReportPdf({
          lang,
          actorName: session.user.fullName,
          actorRole: session.user.role,
          summary,
        });
        onSuccessToast('Rasmiy PDF hisobot bayonnomasi yuklab olindi va auditga yozildi.');
        return;
      }

      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download =
        format === 'CSV' ? 'qalqon-kids-demo-hisobot.csv' : 'qalqon-kids-demo-hisobot.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      onSuccessToast(`Hisobot ${format} formatida eksport qilindi va auditga yozildi.`);
    } finally {
      setExporting(false);
    }
  };

  if (loading || !summary) {
    return (
      <div className="p-8 bg-white border border-[#DCE7F3] rounded-xl text-sm">{t.common.loading}</div>
    );
  }

  const inquiryData = (summary.inquiryBreakdown || []).map((i) => ({
    name: INQUIRY_STATUS_LABELS_UZ[i.status],
    soni: i.count,
  }));

  const caseData = summary.caseBreakdown.map((c) => ({
    name: CASE_STATUS_LABELS_UZ[c.status],
    value: c.count,
  }));

  const docData = summary.docBreakdown.map((d) => ({
    name: DOC_REVIEW_LABELS_UZ[d.status],
    soni: d.count,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#102C50] tracking-tight">
            {t.reports.title}
          </h1>
          <p className="text-sm text-[#4A607A]">{t.reports.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleExport('PDF')}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#16A37A] hover:bg-[#128664] text-white text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            {t.reports.exportPdf}
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleExport('CSV')}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#123B70] hover:bg-[#0D2C54] text-white text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            {t.reports.exportCsv}
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleExport('JSON')}
            className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-[#D5E2F0] hover:bg-[#F6F9FD] text-[#123B70] text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            {t.reports.exportJson}
          </button>
        </div>
      </div>

      <div className="p-3.5 rounded-xl bg-[#EAF2FA] border border-[#BFD6EE] text-xs text-[#123B70]">
        <strong>DEMO:</strong> {t.reports.demoNotice}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#DCE7F3] rounded-xl p-5">
          <div className="text-xs text-[#4A607A]">{t.reports.kpiStudents}</div>
          <div className="text-3xl font-bold text-[#102C50] font-mono-tabular mt-1">
            {summary.totals.totalStudents}
          </div>
          <div className="text-xs text-[#6B829E] mt-1">
            Tekshiruvda: {summary.totals.pendingStudentReviews}
          </div>
        </div>
        <div className="bg-white border border-[#DCE7F3] rounded-xl p-5">
          <div className="text-xs text-[#4A607A]">{t.reports.kpiInquiries}</div>
          <div className="text-3xl font-bold text-[#2878C7] font-mono-tabular mt-1">
            {summary.totals.totalInquiries}
          </div>
          <div className="text-xs text-[#6B829E] mt-1">
            Ochiq: {summary.totals.openInquiries} · Yakunlangan: {summary.totals.completedInquiries}
          </div>
        </div>
        <div className="bg-white border border-[#DCE7F3] rounded-xl p-5">
          <div className="text-xs text-[#4A607A]">{t.reports.kpiVerifications}</div>
          <div className="text-3xl font-bold text-[#16A37A] font-mono-tabular mt-1">
            {summary.totals.totalVerifications}
          </div>
          <div className="text-xs text-[#6B829E] mt-1">
            Yakunlangan: {summary.totals.completedReviews}
          </div>
        </div>
        <div className="bg-white border border-[#DCE7F3] rounded-xl p-5">
          <div className="text-xs text-[#4A607A]">{t.reports.kpiInstitutions}</div>
          <div className="text-3xl font-bold text-[#102C50] font-mono-tabular mt-1">
            {summary.totals.totalInstitutions}
          </div>
          <div className="text-xs text-[#6B829E] mt-1">
            Hujjatlar: {summary.totals.totalDocuments} ta
          </div>
        </div>
      </div>

      {/* Charts Row 1: Inquiry Status Distribution & Activity by Institution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-[#DCE7F3] rounded-xl p-6">
          <h2 className="text-base font-bold text-[#102C50] mb-4">{t.reports.chartInquiries}</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={inquiryData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EAF2FA" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#4A607A' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#4A607A' }} />
                <Tooltip />
                <Bar dataKey="soni" name="So‘rovlar soni" fill="#123B70" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-[#DCE7F3] rounded-xl p-6">
          <h2 className="text-base font-bold text-[#102C50] mb-4">{t.reports.chartInstitutions}</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.activityByInstitution || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EAF2FA" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#4A607A' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#4A607A' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="students" name="O‘quvchilar" fill="#2878C7" radius={[4, 4, 0, 0]} />
                <Bar dataKey="inquiries" name="So‘rovlar" fill="#16A37A" radius={[4, 4, 0, 0]} />
                <Bar dataKey="documents" name="Hujjatlar" fill="#E9A23B" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2: Document Review & Cases */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-[#DCE7F3] rounded-xl p-6">
          <h2 className="text-base font-bold text-[#102C50] mb-4">{t.reports.chartDocs}</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={docData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EAF2FA" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#4A607A' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#4A607A' }} />
                <Tooltip />
                <Bar dataKey="soni" name="Hujjatlar soni" fill="#2878C7" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-[#DCE7F3] rounded-xl p-6">
          <h2 className="text-base font-bold text-[#102C50] mb-4">{t.reports.chartCases}</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={caseData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={88}
                  label
                >
                  {caseData.map((entry, idx) => (
                    <Cell key={entry.name} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Audit Event Statistics & Monthly Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-[#DCE7F3] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#EAF2FA]">
            <h2 className="text-base font-bold text-[#102C50]">Audit hodisalari statistikasi</h2>
          </div>
          <div className="overflow-x-auto max-h-80">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#EAF2FA] bg-[#F6F9FD] font-semibold text-[#4A607A]">
                  <th className="py-2.5 px-4">Hodisa turi</th>
                  <th className="py-2.5 px-4 text-right">Soni</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAF2FA]">
                {(summary.auditStats || []).map((row) => (
                  <tr key={row.eventType}>
                    <td className="py-2.5 px-4 font-mono-tabular font-semibold text-[#123B70]">
                      {row.eventType}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-tabular font-bold text-[#172B45]">
                      {row.count}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-[#DCE7F3] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#EAF2FA]">
            <h2 className="text-base font-bold text-[#102C50]">Oylik faollik jadvali (Demo)</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EAF2FA] bg-[#F6F9FD] text-[11px] font-semibold text-[#4A607A]">
                  <th className="py-3 px-4">Oy</th>
                  <th className="py-3 px-4 text-right">Jami so‘rovlar</th>
                  <th className="py-3 px-4 text-right">Tasdiqlangan</th>
                  <th className="py-3 px-4 text-right">Qo‘shimcha tekshiruv</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAF2FA] text-sm">
                {summary.monthlyActivity.map((row) => (
                  <tr key={row.month}>
                    <td className="py-3 px-4 font-medium text-[#102C50]">{row.month}</td>
                    <td className="py-3 px-4 text-right font-mono-tabular">{row.requests}</td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-[#127A5B]">
                      {row.verified}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-[#A66C14]">
                      {row.reviewRequired}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
