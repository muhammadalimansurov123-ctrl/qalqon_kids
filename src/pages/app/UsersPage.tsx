import React, { useCallback, useEffect, useState } from 'react';
import { KeyRound, ShieldAlert, UserPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import {
  ROLE_LABELS_UZ,
  type AccountStatus,
  type Institution,
  type OfficerPermit,
  type StaffUser,
  type UserRole,
} from '../../types.ts';

export const UsersPage: React.FC<{ onSuccessToast: (msg: string) => void }> = ({
  onSuccessToast,
}) => {
  const { session } = useAuth();
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [permits, setPermits] = useState<OfficerPermit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('EDUCATION_ADMIN');
  const [institutionId, setInstitutionId] = useState('inst-school-1');
  const [department, setDepartment] = useState('');
  const [permitNumber, setPermitNumber] = useState('');
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);

  // New officer permit generator
  const [newPermitRole, setNewPermitRole] = useState<'LAW_ENFORCEMENT' | 'AUDITOR' | 'OFFICER'>(
    'LAW_ENFORCEMENT',
  );
  const [newPermitInstId, setNewPermitInstId] = useState('inst-le-1');
  const [newPermitDept, setNewPermitDept] = useState('Hududiy inspeksiya bo‘limi');
  const [newPermitCode, setNewPermitCode] = useState('');

  const loadData = useCallback(async () => {
    if (!session?.token) return;
    setLoading(true);
    try {
      const [usrRes, instRes, permRes] = await Promise.all([
        apiRequest<{ items: StaffUser[] }>('/api/users', { token: session.token }),
        apiRequest<{ items: Institution[] }>('/api/institutions', { token: session.token }),
        apiRequest<{ items: OfficerPermit[] }>('/api/admin/permits', { token: session.token }),
      ]);
      setUsers(usrRes.items);
      setInstitutions(instRes.items);
      setPermits(permRes.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Foydalanuvchilar yuklanmadi.');
    } finally {
      setLoading(false);
    }
  }, [session?.token]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  if (session?.user.role !== 'SUPER_ADMIN') {
    return (
      <div className="bg-white border border-[#F5C0C0] rounded-xl p-6 text-sm text-[#B53232]">
        Foydalanuvchilarni boshqarish faqat yagona Bosh Administrator uchun ruxsat etilgan.
      </div>
    );
  }

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest('/api/users', {
        method: 'POST',
        token: session.token,
        body: {
          fullName,
          email,
          role,
          institutionId,
          department,
          permitNumber: permitNumber.trim() || undefined,
          twoFactorEnabled,
        },
      });
      setShowAdd(false);
      setFullName('');
      setEmail('');
      setDepartment('');
      setPermitNumber('');
      onSuccessToast('Yangi foydalanuvchi hisobi yaratildi.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Foydalanuvchi qo‘shishda xatolik.');
    }
  };

  const handleUpdateUser = async (
    id: string,
    patch: {
      role?: UserRole;
      institutionId?: string;
      status?: AccountStatus;
      twoFactorEnabled?: boolean;
    },
  ) => {
    setError(null);
    try {
      await apiRequest(`/api/users/${id}`, {
        method: 'PATCH',
        token: session.token,
        body: patch,
      });
      onSuccessToast('Foydalanuvchi huquqlari yangilandi.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Yangilashda xatolik.');
    }
  };

  const handleIssuePermit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await apiRequest<{ item: OfficerPermit }>('/api/admin/permits', {
        method: 'POST',
        token: session.token,
        body: {
          role: newPermitRole,
          institutionId: newPermitInstId,
          department: newPermitDept,
          permitNumber: newPermitCode.trim() || undefined,
        },
      });
      setNewPermitCode('');
      onSuccessToast(`Yangi ruxsatnoma yaratildi: ${res.item.permitNumber}`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ruxsatnoma yaratishda xatolik.');
    }
  };

  const handleTogglePermit = async (permit: OfficerPermit) => {
    setError(null);
    try {
      await apiRequest(`/api/admin/permits/${permit.id}`, {
        method: 'PATCH',
        token: session.token,
        body: { status: permit.status === 'ACTIVE' ? 'REVOKED' : 'ACTIVE' },
      });
      onSuccessToast(`Ruxsatnoma holati yangilandi (${permit.permitNumber}).`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ruxsatnoma holatini o‘zgartirishda xatolik.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#102C50] tracking-tight">
            Foydalanuvchilar va xodim ruxsatnomalari
          </h1>
          <p className="text-sm text-[#4A607A]">
            O‘qituvchilar, ruxsatnomali xodimlar va yagona administrator nazorati
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((p) => !p)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#123B70] hover:bg-[#0D2C54] text-white text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          Yangi hisob qo‘shish
        </button>
      </div>

      <div className="p-4 rounded-xl bg-[#FDF5E7] border border-[#F3D7A4] text-xs text-[#7D4F09] flex items-start gap-2.5">
        <ShieldAlert className="w-4 h-4 text-[#E9A23B] shrink-0 mt-0.5" />
        <span>
          <strong>Yagona Administrator qoidasi faol:</strong> tizimda faqat 1 nafar Bosh
          Administrator (SUPER_ADMIN) bo‘lishi mumkin; barcha organ va audit xodimlari kirishda
          o‘z ruxsatnoma raqamini kiritishi shart.
        </span>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-[#FDECEC] border border-[#F5C0C0] text-sm text-[#B53232]">
          {error}
        </div>
      )}

      {showAdd && (
        <form
          onSubmit={handleCreateUser}
          className="bg-white border border-[#BFD6EE] rounded-xl p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-[#102C50]">Yangi foydalanuvchi qo‘shish</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="F.I.Sh. (Demo)"
              className="px-3.5 py-2 text-sm border border-[#D5E2F0] rounded-lg"
            />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="xodim@qalqon.demo"
              className="px-3.5 py-2 text-sm border border-[#D5E2F0] rounded-lg"
            />
            <input
              type="text"
              required
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="Bo‘lim nomi"
              className="px-3.5 py-2 text-sm border border-[#D5E2F0] rounded-lg"
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="px-3.5 py-2 text-sm border border-[#D5E2F0] rounded-lg bg-white"
            >
              {Object.entries(ROLE_LABELS_UZ)
                .filter(([val]) => val !== 'SUPER_ADMIN')
                .map(([val, label]) => (
                  <option key={val} value={val}>
                    {label}
                  </option>
                ))}
            </select>
            <select
              value={institutionId}
              onChange={(e) => setInstitutionId(e.target.value)}
              className="px-3.5 py-2 text-sm border border-[#D5E2F0] rounded-lg bg-white"
            >
              <option value="">Muassasa biriktirilmagan</option>
              {institutions.map((inst) => (
                <option key={inst.id} value={inst.id}>
                  {inst.code} — {inst.name}
                </option>
              ))}
            </select>
            {role !== 'EDUCATION_ADMIN' && (
              <input
                type="text"
                value={permitNumber}
                onChange={(e) => setPermitNumber(e.target.value)}
                placeholder="Ruxsatnoma (RUX-2026-...)"
                className="px-3.5 py-2 text-sm font-mono-tabular uppercase border border-[#D5E2F0] rounded-lg"
              />
            )}
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#172B45]">
            <input
              type="checkbox"
              checked={twoFactorEnabled}
              onChange={(e) => setTwoFactorEnabled(e.target.checked)}
            />
            Ikki bosqichli tasdiqlashni (2FA) yoqish
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-4 py-2 text-xs border border-[#D5E2F0] rounded-lg cursor-pointer"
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

      {/* Users Table */}
      <div className="bg-white border border-[#DCE7F3] rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-[#4A607A]">Yuklanmoqda...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EAF2FA] bg-[#F6F9FD] text-[11px] font-semibold text-[#4A607A]">
                  <th className="py-3 px-4">Xodim</th>
                  <th className="py-3 px-4">Ruxsatnoma</th>
                  <th className="py-3 px-4">Muassasa</th>
                  <th className="py-3 px-4">Rol</th>
                  <th className="py-3 px-4">Holat</th>
                  <th className="py-3 px-4">2FA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAF2FA] text-sm">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[#102C50]">{u.fullName}</div>
                      <div className="text-xs font-mono-tabular text-[#4A607A]">{u.email}</div>
                      <div className="text-[11px] text-[#6B829E] mt-0.5">{u.department}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      {u.permitNumber ? (
                        <span className="font-mono-tabular text-xs font-semibold text-[#123B70] bg-[#EAF2FA] px-2 py-1 rounded">
                          {u.permitNumber}
                        </span>
                      ) : (
                        <span className="text-xs text-[#6B829E]">—</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={u.institutionId || ''}
                        onChange={(e) =>
                          void handleUpdateUser(u.id, { institutionId: e.target.value })
                        }
                        className="px-2.5 py-1 text-xs border border-[#D5E2F0] rounded-md bg-white max-w-[220px]"
                      >
                        <option value="">Biriktirilmagan</option>
                        {institutions.map((inst) => (
                          <option key={inst.id} value={inst.id}>
                            {inst.code} — {inst.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={u.role}
                        disabled={u.role === 'SUPER_ADMIN'}
                        onChange={(e) =>
                          void handleUpdateUser(u.id, { role: e.target.value as UserRole })
                        }
                        className="px-2.5 py-1 text-xs border border-[#D5E2F0] rounded-md bg-white disabled:opacity-70"
                      >
                        {Object.entries(ROLE_LABELS_UZ)
                          .filter(([val]) => val !== 'SUPER_ADMIN' || u.role === 'SUPER_ADMIN')
                          .map(([val, label]) => (
                            <option key={val} value={val}>
                              {label}
                            </option>
                          ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={u.status}
                        disabled={u.role === 'SUPER_ADMIN'}
                        onChange={(e) =>
                          void handleUpdateUser(u.id, { status: e.target.value as AccountStatus })
                        }
                        className="px-2.5 py-1 text-xs border border-[#D5E2F0] rounded-md bg-white disabled:opacity-70"
                      >
                        <option value="ACTIVE">Faol (ACTIVE)</option>
                        <option value="SUSPENDED">To‘xtatilgan</option>
                        <option value="PENDING">Kutilmoqda</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-4">
                      <input
                        type="checkbox"
                        checked={u.twoFactorEnabled}
                        onChange={(e) =>
                          void handleUpdateUser(u.id, { twoFactorEnabled: e.target.checked })
                        }
                        aria-label={`2FA ${u.fullName}`}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Officer Permits Registry (Issued by Single Admin) */}
      <div className="bg-white border border-[#DCE7F3] rounded-xl p-6 space-y-5">
        <div className="flex items-center gap-2">
          <KeyRound className="w-5 h-5 text-[#2878C7]" />
          <div>
            <h2 className="text-base font-bold text-[#102C50]">
              Xodimlar uchun ruxsatnoma raqamlari reyestri
            </h2>
            <p className="text-xs text-[#4A607A]">
              Huquq-tartibot va audit xodimlari tizimga kirish va ro‘yxatdan o‘tishda shu
              raqamlardan foydalanadi.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleIssuePermit}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 p-4 rounded-xl bg-[#F6F9FD] border border-[#DCE7F3]"
        >
          <select
            value={newPermitRole}
            onChange={(e) =>
              setNewPermitRole(e.target.value as 'LAW_ENFORCEMENT' | 'AUDITOR' | 'OFFICER')
            }
            className="px-3 py-2 text-xs border border-[#D5E2F0] rounded-lg bg-white"
          >
            <option value="LAW_ENFORCEMENT">Huquq-tartibot xodimi</option>
            <option value="AUDITOR">Auditor</option>
            <option value="OFFICER">Tasdiqlash ofitseri</option>
          </select>
          <select
            value={newPermitInstId}
            onChange={(e) => setNewPermitInstId(e.target.value)}
            className="px-3 py-2 text-xs border border-[#D5E2F0] rounded-lg bg-white"
          >
            {institutions
              .filter((inst) => inst.type !== 'SCHOOL')
              .map((inst) => (
                <option key={inst.id} value={inst.id}>
                  {inst.code} — {inst.name}
                </option>
              ))}
          </select>
          <input
            type="text"
            required
            value={newPermitDept}
            onChange={(e) => setNewPermitDept(e.target.value)}
            placeholder="Bo‘lim nomi"
            className="px-3 py-2 text-xs border border-[#D5E2F0] rounded-lg bg-white"
          />
          <input
            type="text"
            value={newPermitCode}
            onChange={(e) => setNewPermitCode(e.target.value)}
            placeholder="Avto: RUX-2026-XXXX"
            className="px-3 py-2 text-xs font-mono-tabular uppercase border border-[#D5E2F0] rounded-lg bg-white"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-[#123B70] hover:bg-[#0D2C54] text-white text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
          >
            Yangi ruxsatnoma berish
          </button>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#EAF2FA] bg-[#F6F9FD] text-[11px] font-semibold text-[#4A607A]">
                <th className="py-2.5 px-3">Ruxsatnoma raqami</th>
                <th className="py-2.5 px-3">Rol</th>
                <th className="py-2.5 px-3">Bo‘lim</th>
                <th className="py-2.5 px-3">Biriktirilgan xodim</th>
                <th className="py-2.5 px-3">Holat</th>
                <th className="py-2.5 px-3 text-right">Boshqaruv</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAF2FA]">
              {permits.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 px-3 font-mono-tabular font-bold text-[#123B70]">
                    {p.permitNumber}
                  </td>
                  <td className="py-3 px-3 text-[#4A607A]">{ROLE_LABELS_UZ[p.role]}</td>
                  <td className="py-3 px-3 text-[#4A607A]">{p.department}</td>
                  <td className="py-3 px-3">
                    {p.issuedToName ? (
                      <span className="font-semibold text-[#102C50]">{p.issuedToName}</span>
                    ) : (
                      <span className="text-[#16A37A] font-medium">Bo‘sh (Ro‘yxatdan o‘tish uchun)</span>
                    )}
                  </td>
                  <td className="py-3 px-3">
                    <span
                      className={`font-semibold ${
                        p.status === 'ACTIVE' ? 'text-[#16A37A]' : 'text-[#DC4C4C]'
                      }`}
                    >
                      {p.status === 'ACTIVE' ? 'Faol' : 'Bekor qilingan'}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => void handleTogglePermit(p)}
                      className="px-2.5 py-1 rounded border border-[#D5E2F0] hover:bg-[#EAF2FA] text-[#123B70] font-semibold cursor-pointer"
                    >
                      {p.status === 'ACTIVE' ? 'Bekor qilish' : 'Faollashtirish'}
                    </button>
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
