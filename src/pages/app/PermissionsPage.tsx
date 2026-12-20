import React, { useEffect, useState } from 'react';
import { KeyRound, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import {
  ROLE_LABELS_UZ,
  type RolePermissionEntry,
  type RolePermissionMatrix,
  type UserRole,
} from '../../types.ts';

interface PermissionsPageProps {
  onSuccessToast: (msg: string) => void;
}

const PERMISSION_COLUMNS: Array<{
  key: keyof Omit<RolePermissionEntry, 'role' | 'updatedAt'>;
  label: string;
}> = [
  { key: 'canManageStudents', label: 'O‘quvchilarni boshqarish' },
  { key: 'canViewOwnSchoolOnly', label: 'Faqat o‘z maktabi' },
  { key: 'canCreateInquiries', label: 'Hodisa so‘rovi yaratish' },
  { key: 'canViewStudentWithInquiry', label: 'So‘rov bilan profil ko‘rish' },
  { key: 'canRunDemoFaceAnalysis', label: 'Demo tasvir tahlili' },
  { key: 'canManageInstitutions', label: 'Muassasalar boshqaruvi' },
  { key: 'canManageUsers', label: 'Foydalanuvchilar' },
  { key: 'canViewAuditLogs', label: 'Audit jurnallari' },
  { key: 'canExportReports', label: 'Hisobot eksporti' },
  { key: 'canEditSettings', label: 'Tizim sozlamalari' },
];

const ORDERED_ROLES: UserRole[] = [
  'EDUCATION_ADMIN',
  'LAW_ENFORCEMENT',
  'SUPER_ADMIN',
  'AUDITOR',
  'OFFICER',
];

export const PermissionsPage: React.FC<PermissionsPageProps> = ({ onSuccessToast }) => {
  const { session } = useAuth();
  const [matrix, setMatrix] = useState<RolePermissionMatrix | null>(null);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!session?.token) return;
    void apiRequest<{ matrix: RolePermissionMatrix }>('/api/permissions', {
      token: session.token,
    })
      .then((res) => setMatrix(res.matrix))
      .catch((err) => setError(err instanceof Error ? err.message : 'Ruxsatlarni yuklashda xatolik.'));
  }, [session?.token]);

  const handleToggle = async (
    role: UserRole,
    key: keyof Omit<RolePermissionEntry, 'role' | 'updatedAt'>,
    nextValue: boolean,
  ) => {
    if (!session?.token || !matrix) return;
    setSavingKey(`${role}:${key}`);
    setError(null);
    try {
      const res = await apiRequest<{ matrix: RolePermissionMatrix }>(
        `/api/permissions/${role}`,
        {
          method: 'PATCH',
          token: session.token,
          body: { [key]: nextValue },
        },
      );
      setMatrix(res.matrix);
      onSuccessToast(`${ROLE_LABELS_UZ[role]} ruxsati yangilandi va auditga yozildi.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ruxsatni saqlashda xatolik.');
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#102C50] flex items-center gap-2">
          <KeyRound className="w-6 h-6 text-[#2878C7]" />
          RBAC ruxsatlar matritsasi
        </h1>
        <p className="text-sm text-[#4A607A] mt-0.5">
          Har bir rolning ta’lim, huquq-tartibot, audit va ma’muriyat modullaridagi vakolatlarini
          boshqarish.
        </p>
      </div>

      <div className="bg-[#EAF2FA] border border-[#BFD6EE] rounded-xl p-4 flex items-start gap-3 text-xs text-[#123B70]">
        <ShieldCheck className="w-4 h-4 text-[#2878C7] shrink-0 mt-0.5" />
        <span>
          Har bir ruxsat o‘zgarishi avtomatik ravishda audit jurnaliga (<code className="font-mono-tabular">PERMISSION_CHANGED</code>) yoziladi.
        </span>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-[#FDECEC] border border-[#F5C0C0] text-sm text-[#B53232]">
          {error}
        </div>
      )}

      <div className="bg-white border border-[#DCE7F3] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F6F9FD] text-[#4A607A] border-b border-[#DCE7F3]">
              <tr>
                <th className="py-3 px-4 font-semibold min-w-[190px]">Rol</th>
                {PERMISSION_COLUMNS.map((col) => (
                  <th key={col.key} className="py-3 px-3 font-semibold text-center whitespace-nowrap">
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAF2FA]">
              {matrix &&
                ORDERED_ROLES.map((role) => {
                  const row = matrix[role];
                  if (!row) return null;
                  return (
                    <tr key={role} className="hover:bg-[#F9FBFE]">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-[#102C50]">{ROLE_LABELS_UZ[role]}</div>
                        <div className="text-[11px] font-mono-tabular text-[#6B829E]">{role}</div>
                      </td>
                      {PERMISSION_COLUMNS.map((col) => {
                        const checked = row[col.key];
                        const busy = savingKey === `${role}:${col.key}`;
                        return (
                          <td key={col.key} className="py-3.5 px-3 text-center">
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={busy}
                              onChange={(e) => void handleToggle(role, col.key, e.target.checked)}
                              className="w-4 h-4 accent-[#123B70] cursor-pointer"
                              aria-label={`${ROLE_LABELS_UZ[role]} — ${col.label}`}
                            />
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
