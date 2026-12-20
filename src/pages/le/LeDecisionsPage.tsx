import React, { useEffect, useState } from 'react';
import { Gavel, PlusCircle, Printer, Search } from 'lucide-react';
import { DecisionModal } from '../../components/DecisionModal.tsx';
import { SafeImage } from '../../components/SafeImage.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { ApiError, apiRequest } from '../../lib/api.ts';
import {
  OFFICER_DECISION_STATUS_LABELS_UZ,
  OFFICER_DECISION_TYPE_LABELS_UZ,
  type OfficerDecisionRecord,
  type OfficerDecisionStatus,
  type OfficerDecisionType,
  type StudentProfile,
} from '../../types.ts';

interface LeDecisionsPageProps {
  globalSearch?: string;
  onSuccessToast: (msg: string) => void;
}

const STATUS_BADGE_CLASSES: Record<OfficerDecisionStatus, string> = {
  OPEN: 'text-[#123B70] bg-[#EAF2FA] border-[#BFD6EE]',
  IN_PROGRESS: 'text-[#7D4F09] bg-[#FDF5E7] border-[#F3D7A4]',
  COMPLETED: 'text-[#0F5D46] bg-[#E8F7F2] border-[#B6E6D6]',
  CLOSED: 'text-[#475569] bg-[#F1F5F9] border-[#CBD5E1]',
};

const TYPE_OPTIONS: Array<'ALL' | OfficerDecisionType> = [
  'ALL',
  'MISSING_SEARCH',
  'CASE_OPENING',
  'GUARDIAN_NOTIFY',
  'PROTECTION_REFERRAL',
  'ADDITIONAL_CHECK',
];

export const LeDecisionsPage: React.FC<LeDecisionsPageProps> = ({
  globalSearch = '',
  onSuccessToast,
}) => {
  const { session } = useAuth();
  const [decisions, setDecisions] = useState<OfficerDecisionRecord[]>([]);
  const [children, setChildren] = useState<StudentProfile[]>([]);
  const [search, setSearch] = useState(globalSearch);
  const [typeFilter, setTypeFilter] = useState<'ALL' | OfficerDecisionType>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | OfficerDecisionStatus>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pickOpen, setPickOpen] = useState(false);
  const [decisionTarget, setDecisionTarget] = useState<StudentProfile | null>(null);

  useEffect(() => {
    setSearch(globalSearch);
  }, [globalSearch]);

  const loadData = async () => {
    if (!session?.token) return;
    setLoading(true);
    setError(null);
    try {
      const decRes = await apiRequest<{ items: OfficerDecisionRecord[] }>(
        `/api/le/decisions?type=${encodeURIComponent(typeFilter)}&status=${encodeURIComponent(statusFilter)}&q=${encodeURIComponent(search.trim())}`,
        { token: session.token },
      );
      setDecisions(decRes.items);
      if (session.user.role === 'SUPER_ADMIN') {
        const chRes = await apiRequest<{ items: StudentProfile[] }>('/api/le/children', {
          token: session.token,
        }).catch(() => ({ items: [] }));
        setChildren(chRes.items);
      } else {
        setChildren([]);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        return;
      }
      setError(err instanceof Error ? err.message : 'Qarorlarni yuklaşda xatolik yuz berdi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [session?.token, typeFilter, statusFilter, search]);

  const handleStatusChange = async (id: string, nextStatus: OfficerDecisionStatus) => {
    if (!session?.token) return;
    try {
      const res = await apiRequest<{ item: OfficerDecisionRecord }>(`/api/le/decisions/${id}`, {
        method: 'PATCH',
        token: session.token,
        body: { status: nextStatus },
      });
      setDecisions((prev) => prev.map((d) => (d.id === id ? res.item : d)));
      onSuccessToast(`Qaror holati yangilandi: ${OFFICER_DECISION_STATUS_LABELS_UZ[nextStatus]}`);
    } catch (err) {
      onSuccessToast(err instanceof Error ? err.message : 'Holatni yangilaşda xatolik.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#102C50] flex items-center gap-2.5">
            <Gavel className="w-6 h-6 text-[#2878C7]" />
            <span>Qarorlar va işlar (Demo)</span>
          </h1>
          <p className="text-sm text-[#4A607A] mt-0.5">
            Qidiruvga beriş, iş hujjati oçiş, ota-onaga topşiriş, himoya va qöşimça
            tekşiruv qarorlari.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-[#D5E2F0] hover:bg-[#F6F9FD] text-[#123B70] text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Çop etiş
          </button>
          {session?.user.role === 'SUPER_ADMIN' && children.length > 0 && (
            <button
              type="button"
              onClick={() => setPickOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#123B70] hover:bg-[#0D2C54] text-white text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
            >
              <PlusCircle className="w-4 h-4" />
              Yangi qaror
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#DCE7F3] rounded-xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-[#6B829E] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Qaror raqami, F.I.Ş., asos raqami..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
          />
        </div>
        <div className="md:col-span-4">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'ALL' | OfficerDecisionType)}
            className="w-full px-3 py-2 text-xs border border-[#D5E2F0] rounded-lg bg-white focus:outline-none focus:border-[#2878C7]"
          >
            {TYPE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt === 'ALL' ? 'Barça qaror turlari' : OFFICER_DECISION_TYPE_LABELS_UZ[opt]}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | OfficerDecisionStatus)}
            className="w-full px-3 py-2 text-xs border border-[#D5E2F0] rounded-lg bg-white focus:outline-none focus:border-[#2878C7]"
          >
            <option value="ALL">Barça holatlar</option>
            <option value="OPEN">Oçiq</option>
            <option value="IN_PROGRESS">Ijroda</option>
            <option value="COMPLETED">Bajarilgan</option>
            <option value="CLOSED">Yopilgan</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-[#FDECEC] border border-[#F5C0C0] text-xs font-medium text-[#B53232]">
          {error}
        </div>
      )}

      {/* Decision List */}
      <div className="space-y-3">
        {loading ? (
          <div className="bg-white border border-[#DCE7F3] rounded-xl p-10 text-center text-sm text-[#4A607A]">
            Yuklanmoqda...
          </div>
        ) : decisions.length === 0 ? (
          <div className="bg-white border border-[#DCE7F3] rounded-xl p-10 text-center text-sm text-[#4A607A]">
            Tanlangan filtr böyiça qarorlar topilmadi.
          </div>
        ) : (
          decisions.map((dec) => (
            <div
              key={dec.id}
              className="bg-white border border-[#DCE7F3] rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="w-12 h-12 rounded-lg overflow-hidden border border-[#DCE7F3] bg-[#EAF2FA] shrink-0">
                  <SafeImage
                    src={dec.photoUrl || ''}
                    alt={dec.fullName}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono-tabular font-bold text-[#123B70]">
                      {dec.decisionRef}
                    </span>
                    <span className="text-[#6B829E]">·</span>
                    <span className="font-mono-tabular text-[#2878C7]">{dec.legalBasis}</span>
                    <span className="text-[#6B829E]">·</span>
                    <span className="font-semibold text-[#102C50]">
                      {OFFICER_DECISION_TYPE_LABELS_UZ[dec.decisionType]}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-[#102C50]">
                    {dec.fullName}{' '}
                    <span className="text-xs font-mono-tabular font-normal text-[#4A607A]">
                      ({dec.studentCode})
                    </span>
                  </div>
                  <p className="text-xs text-[#4A607A] leading-relaxed">{dec.summary}</p>
                  <div className="text-[11px] text-[#6B829E]">
                    Masʼul: {dec.createdByName} · {new Date(dec.createdAt).toLocaleString('uz-UZ')}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <select
                  aria-label="Qaror holati"
                  value={dec.status}
                  onChange={(e) =>
                    void handleStatusChange(dec.id, e.target.value as OfficerDecisionStatus)
                  }
                  className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer focus:outline-none ${STATUS_BADGE_CLASSES[dec.status]}`}
                >
                  <option value="OPEN">Oçiq</option>
                  <option value="IN_PROGRESS">Ijroda</option>
                  <option value="COMPLETED">Bajarilgan</option>
                  <option value="CLOSED">Yopilgan</option>
                </select>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Simple Child Picker Modal for Creating a New Decision */}
      {pickOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0B1E38]/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPickOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-white rounded-2xl border border-[#DCE7F3] shadow-xl p-5 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-base font-bold text-[#102C50]">Şaxsni tanlang</h2>
            <div className="max-h-80 overflow-y-auto divide-y divide-[#EAF2FA]">
              {children.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    setPickOpen(false);
                    setDecisionTarget(st);
                  }}
                  className="w-full text-left py-2.5 px-2 hover:bg-[#F6F9FD] rounded-lg flex items-center gap-3 cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-md overflow-hidden border border-[#DCE7F3] shrink-0">
                    <SafeImage
                      src={st.photoUrl || ''}
                      alt={st.fullName}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#102C50] truncate">{st.fullName}</div>
                    <div className="text-[11px] font-mono-tabular text-[#2878C7]">
                      {st.studentCode} · {st.className}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <DecisionModal
        open={Boolean(decisionTarget)}
        onClose={() => setDecisionTarget(null)}
        student={decisionTarget}
        onCreated={(dec) => {
          setDecisions((prev) => [dec, ...prev]);
          onSuccessToast(`Qaror rasmiylaştirildi: ${dec.decisionRef}`);
        }}
      />
    </div>
  );
};
