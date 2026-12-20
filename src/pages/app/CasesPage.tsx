import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, FolderKanban, PlusCircle, Search } from 'lucide-react';
import { CaseStatusBadge } from '../../components/StatusIndicator.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import {
  CASE_STATUS_LABELS_UZ,
  type CasePriority,
  type CaseRecord,
  type CaseStatus,
  type StaffUser,
} from '../../types.ts';

interface CasesPageProps {
  globalSearch: string;
  onNavigate: (path: string) => void;
  onSuccessToast: (msg: string) => void;
}

export const CasesPage: React.FC<CasesPageProps> = ({
  globalSearch,
  onNavigate,
  onSuccessToast,
}) => {
  const { session } = useAuth();
  const [cases, setCases] = useState<CaseRecord[]>([]);
  const [staff, setStaff] = useState<StaffUser[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<CasePriority>('NORMAL');
  const [assignedOfficerUid, setAssignedOfficerUid] = useState('');
  const [error, setError] = useState<string | null>(null);

  const loadCases = useCallback(async () => {
    if (!session?.token) return;
    setLoading(true);
    try {
      const res = await apiRequest<{ items: CaseRecord[] }>('/api/cases', {
        token: session.token,
      });
      setCases(res.items);
      if (session.user.role !== 'AUDITOR') {
        const usersRes = await apiRequest<{ items: StaffUser[] }>('/api/users', {
          token: session.token,
        });
        setStaff(usersRes.items.filter((u) => u.role !== 'AUDITOR' && u.status === 'ACTIVE'));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ishlarni yuklashda xatolik.');
    } finally {
      setLoading(false);
    }
  }, [session?.token, session?.user.role]);

  useEffect(() => {
    void loadCases();
  }, [loadCases]);

  const effectiveSearch = (search || globalSearch).trim().toLowerCase();
  const filtered = useMemo(() => {
    return cases.filter((c) => {
      if (statusFilter !== 'ALL' && c.status !== (statusFilter as CaseStatus)) return false;
      if (effectiveSearch) {
        return (
          c.caseNumber.toLowerCase().includes(effectiveSearch) ||
          c.title.toLowerCase().includes(effectiveSearch) ||
          c.assignedOfficerName.toLowerCase().includes(effectiveSearch)
        );
      }
      return true;
    });
  }, [cases, statusFilter, effectiveSearch]);

  const canCreate = session?.user.role !== 'AUDITOR';

  const handleCreateCase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3) {
      setError('Ish sarlavhasi kamida 3 ta belgidan iborat bo‘lishi kerak.');
      return;
    }
    setError(null);
    try {
      const res = await apiRequest<{ item: CaseRecord }>('/api/cases', {
        method: 'POST',
        token: session?.token,
        body: {
          title,
          description,
          priority,
          assignedOfficerUid: assignedOfficerUid || session?.user.uid,
        },
      });
      setShowCreate(false);
      setTitle('');
      setDescription('');
      onSuccessToast(`${res.item.caseNumber} raqamli ish ochildi.`);
      await loadCases();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ish yaratishda xatolik.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#123B70] tracking-tight">Ishlar boshqaruvi</h1>
          <p className="text-sm text-[#4A607A]">
            Tasdiqlash ishlari, mas’ul xodimlar va hujjatlar to‘plamini boshqarish
          </p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={() => setShowCreate((p) => !p)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#123B70] hover:bg-[#0D2C54] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            Yangi ish ochish
          </button>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-[#FDECEC] border border-[#F5C0C0] text-sm text-[#B53232]">
          {error}
        </div>
      )}

      {showCreate && canCreate && (
        <form
          onSubmit={handleCreateCase}
          className="bg-white border border-[#BFD6EE] rounded-xl p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-[#123B70]">Yangi ish yaratish</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#172B45] mb-1.5">
                Ish sarlavhasi *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Masalan: Vasiylik hujjatlarini qo‘shimcha tekshirish"
                className="w-full px-3.5 py-2 text-sm border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#172B45] mb-1.5">
                Ustuvorlik
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as CasePriority)}
                className="w-full px-3.5 py-2 text-sm border border-[#D5E2F0] rounded-lg bg-white"
              >
                <option value="NORMAL">Oddiy</option>
                <option value="HIGH">Yuqori</option>
                <option value="URGENT">Shoshilinch</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#172B45] mb-1.5">Tavsif</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ish yuzasidan qisqa izoh"
                className="w-full px-3.5 py-2 text-sm border border-[#D5E2F0] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#172B45] mb-1.5">
                Mas’ul xodim
              </label>
              <select
                value={assignedOfficerUid}
                onChange={(e) => setAssignedOfficerUid(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-[#D5E2F0] rounded-lg bg-white"
              >
                <option value="">Joriy xodim ({session?.user.fullName})</option>
                {staff.map((u) => (
                  <option key={u.uid} value={u.uid}>
                    {u.fullName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="px-4 py-2 text-xs font-medium text-[#4A607A] border border-[#D5E2F0] rounded-lg cursor-pointer"
            >
              Bekor qilish
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#123B70] rounded-lg cursor-pointer"
            >
              Saqlash
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-[#DCE7F3] rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#6B829E] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Ish raqami, nomi yoki mas’ul xodim..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F1F5FA] rounded-lg">
          {[
            { value: 'ALL', label: 'Barchasi' },
            ...Object.entries(CASE_STATUS_LABELS_UZ).map(([value, label]) => ({ value, label })),
          ].map((tab) => (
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

      <div className="bg-white border border-[#DCE7F3] rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-[#4A607A]">Yuklanmoqda...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <FolderKanban className="w-10 h-10 text-[#9BB0C7] mx-auto mb-3" />
            <h2 className="text-base font-semibold text-[#123B70]">Ishlar topilmadi</h2>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EAF2FA] bg-[#F6F9FD] text-[11px] font-semibold text-[#4A607A]">
                  <th className="py-3 px-4">Ish raqami</th>
                  <th className="py-3 px-4">Sarlavha</th>
                  <th className="py-3 px-4">Mas’ul xodim</th>
                  <th className="py-3 px-4">Ustuvorlik</th>
                  <th className="py-3 px-4">Holat</th>
                  <th className="py-3 px-4">Hujjatlar</th>
                  <th className="py-3 px-4 text-right">Ochish</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAF2FA] text-sm">
                {filtered.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => onNavigate(`/cases/${c.id}`)}
                    className="hover:bg-[#F6F9FD] cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 px-4 font-mono-tabular text-xs font-semibold text-[#2878C7] whitespace-nowrap">
                      {c.caseNumber}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-[#172B45] max-w-xs truncate">
                      {c.title}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#4A607A] whitespace-nowrap">
                      {c.assignedOfficerName}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-[#172B45]">
                      {c.priority === 'URGENT' ? 'Shoshilinch' : c.priority === 'HIGH' ? 'Yuqori' : 'Oddiy'}
                    </td>
                    <td className="py-3.5 px-4">
                      <CaseStatusBadge status={c.status} />
                    </td>
                    <td className="py-3.5 px-4 font-mono-tabular text-xs text-[#4A607A]">
                      {c.documentIds.length} ta
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#123B70]">
                        Tafsilotlar <ArrowRight className="w-3.5 h-3.5" />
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
