import React, { useEffect, useState } from 'react';
import {
  Building2,
  Clock,
  FileCheck2,
  GraduationCap,
  PlusCircle,
  RefreshCw,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { SafeImage } from '../../components/SafeImage.tsx';
import { StudentStatusBadge } from '../../components/StatusIndicator.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import type { Institution, StaffUser, StudentProfile } from '../../types.ts';

interface EduDashboardPageProps {
  onNavigate: (path: string) => void;
  onSuccessToast: (msg: string) => void;
}

export const EduDashboardPage: React.FC<EduDashboardPageProps> = ({
  onNavigate,
  onSuccessToast,
}) => {
  const { session } = useAuth();
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [institution, setInstitution] = useState<Institution | undefined>(undefined);
  const [staff, setStaff] = useState<StaffUser[]>([]);
  const [loading, setLoading] = useState(true);

  const [staffFormOpen, setStaffFormOpen] = useState(false);
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffDept, setStaffDept] = useState('Sinf rahbariyati va hujjatlar bo‘limi');
  const [savingStaff, setSavingStaff] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    if (!session?.token) return;
    setLoading(true);
    try {
      const [stuRes, staffRes] = await Promise.all([
        apiRequest<{ items: StudentProfile[]; institution?: Institution }>('/api/students', {
          token: session.token,
        }),
        apiRequest<{ items: StaffUser[] }>('/api/edu/staff', {
          token: session.token,
        }),
      ]);
      setStudents(stuRes.items);
      setInstitution(stuRes.institution);
      setStaff(staffRes.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Maktab ma’lumotlarini yuklashda xatolik.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [session?.token]);

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.token) return;
    setSavingStaff(true);
    setError(null);
    try {
      await apiRequest('/api/edu/staff', {
        method: 'POST',
        token: session.token,
        body: {
          fullName: staffName,
          email: staffEmail,
          department: staffDept,
          institutionId: institution?.id,
        },
      });
      onSuccessToast('Maktab xodimi muvaffaqiyatli qo‘shildi.');
      setStaffName('');
      setStaffEmail('');
      setStaffFormOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xodim qo‘shishda xatolik.');
    } finally {
      setSavingStaff(false);
    }
  };

  const pendingReviews = students.filter((s) => s.status === 'PENDING_REVIEW');
  const activeCount = students.filter((s) => s.status === 'ACTIVE').length;
  const recentAdded = [...students]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 4);
  const recentUpdated = [...students]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 4);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#102C50]">
            Ta’lim muassasasi boshqaruv paneli
          </h1>
          <p className="text-sm text-[#4A607A] mt-0.5">
            {institution
              ? `${institution.name} (${institution.code}) — faqat o‘z muassasangiz yozuvlari`
              : 'Demo maktab profillari, sun’iy suratlar va hujjatlar boshqaruvi'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadData()}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-white border border-[#D5E2F0] rounded-lg text-xs font-semibold text-[#123B70] hover:bg-[#F6F9FD] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Yangilash
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/edu/students/new')}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#123B70] hover:bg-[#0D2C54] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            Yangi o‘quvchi qo‘shish
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-[#FDECEC] border border-[#F5C0C0] text-sm text-[#B53232]">
          {error}
        </div>
      )}

      {/* KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#DCE7F3] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#4A607A]">
            <span>Jami demo o‘quvchilar</span>
            <GraduationCap className="w-4 h-4 text-[#2878C7]" />
          </div>
          <div className="text-3xl font-bold text-[#102C50] font-mono-tabular mt-2">
            {students.length}
          </div>
          <div className="text-xs text-[#6B829E] mt-1">Faol profillar: {activeCount} ta</div>
        </div>

        <div className="bg-white border border-[#DCE7F3] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#4A607A]">
            <span>Tekshiruv kutilmoqda</span>
            <Clock className="w-4 h-4 text-[#E9A23B]" />
          </div>
          <div className="text-3xl font-bold text-[#102C50] font-mono-tabular mt-2">
            {pendingReviews.length}
          </div>
          <div className="text-xs text-[#6B829E] mt-1">Ma’lumot aniqlashtirish zarur</div>
        </div>

        <div className="bg-white border border-[#DCE7F3] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#4A607A]">
            <span>Vakolatli maktab xodimlari</span>
            <UserCheck className="w-4 h-4 text-[#16A37A]" />
          </div>
          <div className="text-3xl font-bold text-[#102C50] font-mono-tabular mt-2">
            {staff.length}
          </div>
          <div className="text-xs text-[#6B829E] mt-1">Maktab kabinetiga ruxsatli</div>
        </div>

        <div className="bg-white border border-[#DCE7F3] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#4A607A]">
            <span>So‘nggi yangilanishlar</span>
            <FileCheck2 className="w-4 h-4 text-[#123B70]" />
          </div>
          <div className="text-3xl font-bold text-[#102C50] font-mono-tabular mt-2">
            {recentUpdated.length}
          </div>
          <div className="text-xs text-[#6B829E] mt-1">Oxirgi tahrirlangan yozuvlar</div>
        </div>
      </div>

      {/* Institution Information Card */}
      {institution && (
        <div className="bg-white border border-[#DCE7F3] rounded-xl p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-xl bg-[#EAF2FA] text-[#123B70] flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-bold text-[#102C50]">{institution.name}</h2>
                  <span className="font-mono-tabular text-xs font-semibold px-2 py-0.5 rounded bg-[#EAF2FA] text-[#123B70]">
                    {institution.code}
                  </span>
                </div>
                <p className="text-xs text-[#4A607A] mt-1">
                  Hudud: {institution.region} · Manzil: {institution.address}
                </p>
                <p className="text-xs text-[#6B829E] mt-0.5">
                  Mas’ul rahbar: <strong className="text-[#172B45]">{institution.directorName}</strong>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('/edu/students')}
                className="px-3.5 py-2 rounded-lg border border-[#D5E2F0] text-xs font-semibold text-[#123B70] hover:bg-[#F6F9FD] whitespace-nowrap shrink-0 cursor-pointer"
              >
                O‘quvchilar reyestri
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/edu/uploads')}
                className="px-3.5 py-2 rounded-lg bg-[#EAF2FA] text-xs font-semibold text-[#123B70] hover:bg-[#DCE9F7] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Yuklash tarixi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Recently Added & Recently Updated */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#DCE7F3] rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#102C50]">Yangi qo‘shilgan o‘quvchilar</h2>
            <button
              type="button"
              onClick={() => onNavigate('/edu/students')}
              className="text-xs font-semibold text-[#2878C7] hover:underline cursor-pointer"
            >
              Barchasini ko‘rish
            </button>
          </div>
          <div className="space-y-3">
            {recentAdded.length === 0 ? (
              <p className="text-sm text-[#4A607A] py-4">Hozircha o‘quvchi yozuvlari yo‘q.</p>
            ) : (
              recentAdded.map((stu) => (
                <button
                  key={stu.id}
                  type="button"
                  onClick={() => onNavigate(`/edu/students/${stu.id}`)}
                  className="w-full text-left p-3 rounded-lg border border-[#EAF2FA] hover:border-[#2878C7] hover:bg-[#F6F9FD] transition-colors flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg overflow-hidden bg-[#EAF2FA] shrink-0">
                      <SafeImage
                        src={stu.photoUrl || ''}
                        alt={stu.fullName}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#102C50] truncate">
                        {stu.fullName}
                      </div>
                      <div className="text-xs text-[#6B829E] font-mono-tabular">
                        {stu.studentCode} · {stu.className}
                      </div>
                    </div>
                  </div>
                  <StudentStatusBadge status={stu.status} />
                </button>
              ))
            )}
          </div>
        </div>

        <div className="bg-white border border-[#DCE7F3] rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#102C50]">
              Tekshiruv kutilayotgan va yangilangan yozuvlar
            </h2>
            <span className="text-xs text-[#4A607A] font-mono-tabular">
              {pendingReviews.length} kutilmoqda
            </span>
          </div>
          <div className="space-y-3">
            {recentUpdated.map((stu) => (
              <button
                key={stu.id}
                type="button"
                onClick={() => onNavigate(`/edu/students/${stu.id}`)}
                className="w-full text-left p-3 rounded-lg border border-[#EAF2FA] hover:border-[#2878C7] hover:bg-[#F6F9FD] transition-colors flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#102C50] truncate">
                    {stu.fullName}
                  </div>
                  <div className="text-xs text-[#6B829E] mt-0.5">
                    Yangilangan: {new Date(stu.updatedAt).toLocaleDateString('uz-UZ')} · {stu.className}
                  </div>
                </div>
                <StudentStatusBadge status={stu.status} />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Authorized School Staff Management */}
      <div className="bg-white border border-[#DCE7F3] rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#102C50] flex items-center gap-2">
              <Users className="w-4 h-4 text-[#2878C7]" />
              Vakolatli maktab xodimlari
            </h2>
            <p className="text-xs text-[#4A607A] mt-0.5">
              Faqat ushbu ta’lim muassasasining o‘quvchi yozuvlariga kirish huquqiga ega xodimlar.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setStaffFormOpen((p) => !p)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#EAF2FA] hover:bg-[#DCE9F7] text-[#123B70] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            {staffFormOpen ? 'Yopish' : 'Maktab xodimi qo‘shish'}
          </button>
        </div>

        {staffFormOpen && (
          <form
            onSubmit={handleAddStaff}
            className="grid grid-cols-1 md:grid-cols-4 gap-3 p-4 rounded-xl bg-[#F6F9FD] border border-[#DCE7F3]"
          >
            <input
              type="text"
              required
              value={staffName}
              onChange={(e) => setStaffName(e.target.value)}
              placeholder="Xodim F.I.Sh. (Namuna)"
              className="px-3 py-2 text-xs bg-white border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
            />
            <input
              type="email"
              required
              value={staffEmail}
              onChange={(e) => setStaffEmail(e.target.value)}
              placeholder="xodim@qalqon.demo"
              className="px-3 py-2 text-xs bg-white border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
            />
            <input
              type="text"
              required
              value={staffDept}
              onChange={(e) => setStaffDept(e.target.value)}
              placeholder="Bo‘lim / lavozim"
              className="px-3 py-2 text-xs bg-white border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
            />
            <button
              type="submit"
              disabled={savingStaff}
              className="px-4 py-2 rounded-lg bg-[#123B70] hover:bg-[#0D2C54] text-white text-xs font-semibold cursor-pointer"
            >
              {savingStaff ? 'Saqlanmoqda...' : 'Qo‘shish'}
            </button>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F6F9FD] text-[#4A607A] border-b border-[#DCE7F3]">
              <tr>
                <th className="py-2.5 px-3 font-semibold">F.I.Sh.</th>
                <th className="py-2.5 px-3 font-semibold">Elektron pochta</th>
                <th className="py-2.5 px-3 font-semibold">Bo‘lim</th>
                <th className="py-2.5 px-3 font-semibold">Holat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAF2FA]">
              {staff.map((u) => (
                <tr key={u.id}>
                  <td className="py-2.5 px-3 font-semibold text-[#102C50]">{u.fullName}</td>
                  <td className="py-2.5 px-3 font-mono-tabular text-[#4A607A]">{u.email}</td>
                  <td className="py-2.5 px-3 text-[#4A607A]">{u.department}</td>
                  <td className="py-2.5 px-3">
                    <span className="inline-flex px-2 py-0.5 rounded bg-[#E8F7F2] text-[#127A5B] font-medium">
                      {u.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
