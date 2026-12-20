import React, { useEffect, useMemo, useState } from 'react';
import { Activity, Download, FileSpreadsheet, FileText, Lock, Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { exportAuditLogsPdf } from '../../lib/pdfExport.ts';
import { ROLE_LABELS_UZ, type AuditLog } from '../../types.ts';

export const AuditLogsPage: React.FC<{ globalSearch: string }> = ({ globalSearch }) => {
  const { session } = useAuth();
  const { lang, t } = useLanguage();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [search, setSearch] = useState('');
  const [eventFilter, setEventFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!session?.token) return;
      setLoading(true);
      setError(null);
      try {
        const res = await apiRequest<{ items: AuditLog[] }>('/api/audit-logs', {
          token: session.token,
        });
        if (active) setLogs(res.items);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Audit jurnalini olishda xatolik.');
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [session?.token]);

  const eventTypes = useMemo(() => {
    const set = new Set(logs.map((l) => l.eventType));
    return ['ALL', ...Array.from(set)];
  }, [logs]);

  const effectiveSearch = (search || globalSearch).trim().toLowerCase();
  const filtered = useMemo(() => {
    return logs.filter((log) => {
      if (eventFilter !== 'ALL' && log.eventType !== eventFilter) return false;
      if (effectiveSearch) {
        return (
          log.description.toLowerCase().includes(effectiveSearch) ||
          log.actorName.toLowerCase().includes(effectiveSearch) ||
          log.eventType.toLowerCase().includes(effectiveSearch) ||
          (log.accessPurpose || '').toLowerCase().includes(effectiveSearch) ||
          (log.relatedRecordId || '').toLowerCase().includes(effectiveSearch)
        );
      }
      return true;
    });
  }, [logs, eventFilter, effectiveSearch]);

  const handleExportAudit = async (format: 'CSV' | 'JSON' | 'PDF') => {
    if (!session?.token) return;
    setExporting(true);
    try {
      const resp = await fetch('/api/audit-logs/export', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ format }),
      });

      if (format === 'PDF') {
        exportAuditLogsPdf({
          lang,
          actorName: session.user.fullName,
          actorRole: session.user.role,
          logs: filtered,
          filterSummary:
            eventFilter !== 'ALL' || effectiveSearch
              ? `Filtr: ${eventFilter}${effectiveSearch ? ` · "${effectiveSearch}"` : ''} (${filtered.length} yozuv)`
              : undefined,
        });
        return;
      }

      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download =
        format === 'CSV'
          ? 'qalqon-kids-audit-jurnali.csv'
          : 'qalqon-kids-audit-jurnali.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  if (session?.user.role !== 'SUPER_ADMIN' && session?.user.role !== 'AUDITOR') {
    return (
      <div className="bg-white border border-[#F5C0C0] rounded-xl p-6 text-sm text-[#B53232]">
        Audit jurnallarini ko‘rish huquqi faqat Super Administrator va Ichki Auditor rollariga
        berilgan.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#102C50] tracking-tight">{t.audit.title}</h1>
          <p className="text-sm text-[#4A607A]">{t.audit.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#EAF2FA] border border-[#BFD6EE] rounded-lg text-xs font-medium text-[#123B70]">
            <Lock className="w-3.5 h-3.5 text-[#2878C7]" />
            {t.audit.appendOnly}
          </div>
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleExportAudit('PDF')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#16A37A] hover:bg-[#128664] text-white text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            {t.audit.exportPdf}
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleExportAudit('CSV')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#123B70] hover:bg-[#0D2C54] text-white text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            {t.audit.exportCsv}
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleExportAudit('JSON')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-[#D5E2F0] hover:bg-[#F6F9FD] text-[#123B70] text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {t.audit.exportJson}
          </button>
        </div>
      </div>

      <div className="bg-white border border-[#DCE7F3] rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#6B829E] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.audit.searchPlaceholder}
            className="w-full pl-9 pr-3 py-2 text-sm border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
          />
        </div>
        <select
          value={eventFilter}
          onChange={(e) => setEventFilter(e.target.value)}
          className="px-3.5 py-2 text-xs font-medium border border-[#D5E2F0] rounded-lg bg-white"
        >
          {eventTypes.map((ev) => (
            <option key={ev} value={ev}>
              {ev === 'ALL' ? t.audit.allEvents : ev}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-[#FDECEC] border border-[#F5C0C0] text-sm text-[#B53232]">
          {error}
        </div>
      )}

      <div className="bg-white border border-[#DCE7F3] rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-[#4A607A]">{t.common.loading}</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Activity className="w-10 h-10 text-[#9BB0C7] mx-auto mb-3" />
            <h2 className="text-base font-semibold text-[#102C50]">{t.audit.empty}</h2>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EAF2FA] bg-[#F6F9FD] text-[11px] font-semibold text-[#4A607A]">
                  <th className="py-3 px-4">{t.audit.colTime}</th>
                  <th className="py-3 px-4">{t.audit.colEvent}</th>
                  <th className="py-3 px-4">{t.audit.colActor}</th>
                  <th className="py-3 px-4">{t.audit.colRecord}</th>
                  <th className="py-3 px-4">{t.audit.colPurpose}</th>
                  <th className="py-3 px-4">{t.audit.colDescription}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAF2FA] text-xs">
                {filtered.map((log) => (
                  <tr key={log.id} className="hover:bg-[#F6F9FD]">
                    <td className="py-3 px-4 font-mono-tabular text-[#4A607A] whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString('uz-UZ')}
                    </td>
                    <td className="py-3 px-4 font-mono-tabular font-semibold text-[#123B70] whitespace-nowrap">
                      {log.eventType}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#172B45]">{log.actorName}</div>
                      <div className="text-[11px] text-[#6B829E]">
                        {log.actorRole === 'SYSTEM' ? 'Tizim' : ROLE_LABELS_UZ[log.actorRole]}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-[#2878C7] whitespace-nowrap">
                      {log.relatedRecordId || '—'}
                    </td>
                    <td className="py-3 px-4 text-[#4A607A] max-w-[200px]">
                      {log.accessPurpose || '—'}
                    </td>
                    <td className="py-3 px-4 text-[#172B45]">{log.description}</td>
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
