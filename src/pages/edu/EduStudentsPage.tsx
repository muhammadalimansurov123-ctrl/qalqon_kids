import React, { useEffect, useMemo, useState } from 'react';
import { Archive, Eye, Search, UserPlus } from 'lucide-react';
import { SafeImage } from '../../components/SafeImage.tsx';
import { StudentStatusBadge } from '../../components/StatusIndicator.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import type { Institution, StudentProfile, StudentProfileStatus } from '../../types.ts';

interface EduStudentsPageProps {
  globalSearch: string;
  onNavigate: (path: string) => void;
  onSuccessToast: (msg: string) => void;
}

export const EduStudentsPage: React.FC<EduStudentsPageProps> = ({
  globalSearch,
  onNavigate,
  onSuccessToast,
}) => {
  const { session } = useAuth();
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [search, setSearch] = useState(globalSearch);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [classFilter, setClassFilter] = useState<string>('ALL');
  const [schoolFilter, setSchoolFilter] = useState<string>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSearch(globalSearch);
  }, [globalSearch]);

  const loadStudents = async () => {
    if (!session?.token) return;
    setLoading(true);
    setError(null);
    try {
      const [stuRes, instRes] = await Promise.all([
        apiRequest<{ items: StudentProfile[] }>('/api/students', { token: session.token }),
        apiRequest<{ items: Institution[] }>('/api/institutions', { token: session.token }),
      ]);
      setStudents(stuRes.items);
      setInstitutions(instRes.items.filter((i) => i.type === 'SCHOOL'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'O‘quvchilar ro‘yxatini yuklashda xatolik.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadStudents();
  }, [session?.token]);

  const availableClasses = useMemo(() => {
    return Array.from(new Set(students.map((s) => s.className))).sort();
  }, [students]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
      if (classFilter !== 'ALL' && s.className !== classFilter) return false;
      if (schoolFilter !== 'ALL' && s.institutionId !== schoolFilter) return false;
      if (q) {
        return (
          s.fullName.toLowerCase().includes(q) ||
          s.studentCode.toLowerCase().includes(q) ||
          s.className.toLowerCase().includes(q) ||
          s.institutionName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [students, search, statusFilter, classFilter, schoolFilter]);

  const handleToggleArchive = async (stu: StudentProfile) => {
    if (!session?.token) return;
    const nextStatus: StudentProfileStatus = stu.status === 'ARCHIVED' ? 'ACTIVE' : 'ARCHIVED';
    try {
      await apiRequest(`/api/students/${stu.id}`, {
        method: 'PATCH',
        token: session.token,
        body: { status: nextStatus },
      });
      onSuccessToast(
        nextStatus === 'ARCHIVED'
          ? `${stu.studentCode} profili arxivlandi.`
          : `${stu.studentCode} profili faol holatga qaytarildi.`,
      );
      await loadStudents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Holatni yangilashda xatolik.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#102C50]">O‘quvchilar reyestri (Demo)</h1>
          <p className="text-sm text-[#4A607A] mt-0.5">
            Fiktiv o‘quvchi kodi, F.I.Sh., sinf va muassasa bo‘yicha qidirish hamda boshqarish.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('/edu/students/new')}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#123B70] hover:bg-[#0D2C54] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          Yangi o‘quvchi qo‘shish
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-[#FDECEC] border border-[#F5C0C0] text-sm text-[#B53232]">
          {error}
        </div>
      )}

      {/* Search & Filters */}
      <div className="bg-white border border-[#DCE7F3] rounded-xl p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="relative md:col-span-2">
          <Search className="w-4 h-4 text-[#6B829E] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Fiktiv ID (STD-2026-...) yoki F.I.Sh. bo‘yicha qidirish..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
          />
        </div>

        <select
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-[#D5E2F0] rounded-lg bg-white focus:outline-none focus:border-[#2878C7]"
        >
          <option value="ALL">Barcha sinflar</option>
          {availableClasses.map((cls) => (
            <option key={cls} value={cls}>
              {cls}
            </option>
          ))}
        </select>

        <div className="flex gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="flex-1 px-3 py-2 text-sm border border-[#D5E2F0] rounded-lg bg-white focus:outline-none focus:border-[#2878C7]"
          >
            <option value="ALL">Barcha holatlar</option>
            <option value="ACTIVE">Faol yozuv</option>
            <option value="PENDING_REVIEW">Tekshiruv kutilmoqda</option>
            <option value="ARCHIVED">Arxivlangan</option>
          </select>

          {session?.user.role === 'SUPER_ADMIN' && (
            <select
              value={schoolFilter}
              onChange={(e) => setSchoolFilter(e.target.value)}
              className="flex-1 px-3 py-2 text-sm border border-[#D5E2F0] rounded-lg bg-white focus:outline-none focus:border-[#2878C7]"
            >
              <option value="ALL">Barcha maktablar</option>
              {institutions.map((inst) => (
                <option key={inst.id} value={inst.id}>
                  {inst.code}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Students Table */}
      <div className="bg-white border border-[#DCE7F3] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F6F9FD] text-[#4A607A] border-b border-[#DCE7F3]">
              <tr>
                <th className="py-3 px-4 font-semibold">O‘quvchi</th>
                <th className="py-3 px-4 font-semibold">Fiktiv ID</th>
                <th className="py-3 px-4 font-semibold">Tug‘ilgan sana</th>
                <th className="py-3 px-4 font-semibold">Sinf</th>
                <th className="py-3 px-4 font-semibold">Muassasa</th>
                <th className="py-3 px-4 font-semibold">Holat</th>
                <th className="py-3 px-4 font-semibold text-right">Amallar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAF2FA]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#4A607A]">
                    Ma’lumotlar yuklanmoqda...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#4A607A]">
                    Mos o‘quvchi profillari topilmadi.
                  </td>
                </tr>
              ) : (
                filtered.map((stu) => (
                  <tr key={stu.id} className="hover:bg-[#F9FBFE]">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg overflow-hidden bg-[#EAF2FA] shrink-0">
                          <SafeImage
                            src={stu.photoUrl || ''}
                            alt={stu.fullName}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div>
                          <div className="font-semibold text-[#102C50] text-sm">{stu.fullName}</div>
                          <div className="text-[11px] text-[#6B829E]">{stu.guardianContact}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono-tabular font-semibold text-[#123B70]">
                      {stu.studentCode}
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-[#4A607A]">{stu.dateOfBirth}</td>
                    <td className="py-3 px-4 text-[#172B45] font-medium">{stu.className}</td>
                    <td className="py-3 px-4 text-[#4A607A] max-w-[200px] truncate">
                      {stu.institutionName}
                    </td>
                    <td className="py-3 px-4">
                      <StudentStatusBadge status={stu.status} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onNavigate(`/edu/students/${stu.id}`)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#EAF2FA] hover:bg-[#DCE9F7] text-[#123B70] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Profil
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleToggleArchive(stu)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#D5E2F0] hover:bg-[#F6F9FD] text-[#4A607A] font-medium whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Archive className="w-3.5 h-3.5" />
                          {stu.status === 'ARCHIVED' ? 'Faollashtirish' : 'Arxivlash'}
                        </button>
                      </div>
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
