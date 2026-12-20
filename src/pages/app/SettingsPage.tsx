import React, { useEffect, useState } from 'react';
import { Database, Save } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import type { SystemSettings } from '../../types.ts';

export const SettingsPage: React.FC<{ onSuccessToast: (msg: string) => void }> = ({
  onSuccessToast,
}) => {
  const { session } = useAuth();
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      if (!session?.token) return;
      const res = await apiRequest<{ settings: SystemSettings }>('/api/settings', {
        token: session.token,
      });
      setSettings(res.settings);
    }
    void load();
  }, [session?.token]);

  if (session?.user.role !== 'SUPER_ADMIN') {
    return (
      <div className="bg-white border border-[#F5C0C0] rounded-xl p-6 text-sm text-[#B53232]">
        Tizim sozlamalarini o‘zgartirish faqat Super Administrator uchun ruxsat etilgan.
      </div>
    );
  }

  if (!settings) {
    return (
      <div className="p-8 bg-white border border-[#DCE7F3] rounded-xl text-sm">Yuklanmoqda...</div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await apiRequest<{ settings: SystemSettings }>('/api/settings', {
        method: 'PATCH',
        token: session.token,
        body: {
          retentionDays: Number(settings.retentionDays),
          maxUploadSizeMb: Number(settings.maxUploadSizeMb),
          requireTwoFactorForAdmins: settings.requireTwoFactorForAdmins,
          requireLegalAuthRef: settings.requireLegalAuthRef,
          sessionTimeoutMinutes: Number(settings.sessionTimeoutMinutes),
          privacyNoticeText: settings.privacyNoticeText,
        },
      });
      setSettings(res.settings);
      onSuccessToast('Xavfsizlik va saqlash sozlamalari saqlandi.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Saqlashda xatolik.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#102C50] tracking-tight">Tizim sozlamalari</h1>
        <p className="text-sm text-[#4A607A]">
          Ma’lumotlarni saqlash muddati, sessiya xavfsizligi va maxfiylik qoidalari
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-[#FDECEC] border border-[#F5C0C0] text-sm text-[#B53232]">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="bg-white border border-[#DCE7F3] rounded-xl p-6 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#172B45] mb-1.5">
              Saqlash muddati (kun)
            </label>
            <input
              type="number"
              min={30}
              max={3650}
              value={settings.retentionDays}
              onChange={(e) =>
                setSettings({ ...settings, retentionDays: Number(e.target.value) })
              }
              className="w-full px-3.5 py-2 text-sm font-mono-tabular border border-[#D5E2F0] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#172B45] mb-1.5">
              Maks. fayl hajmi (MB)
            </label>
            <input
              type="number"
              min={1}
              max={25}
              value={settings.maxUploadSizeMb}
              onChange={(e) =>
                setSettings({ ...settings, maxUploadSizeMb: Number(e.target.value) })
              }
              className="w-full px-3.5 py-2 text-sm font-mono-tabular border border-[#D5E2F0] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#172B45] mb-1.5">
              Sessiya muddati (daq.)
            </label>
            <input
              type="number"
              min={5}
              max={480}
              value={settings.sessionTimeoutMinutes}
              onChange={(e) =>
                setSettings({ ...settings, sessionTimeoutMinutes: Number(e.target.value) })
              }
              className="w-full px-3.5 py-2 text-sm font-mono-tabular border border-[#D5E2F0] rounded-lg"
            />
          </div>
        </div>

        <div className="space-y-3 pt-2">
          <label className="flex items-center gap-2.5 text-sm text-[#172B45]">
            <input
              type="checkbox"
              checked={settings.requireTwoFactorForAdmins}
              onChange={(e) =>
                setSettings({ ...settings, requireTwoFactorForAdmins: e.target.checked })
              }
            />
            <span>Administratorlar uchun majburiy 2FA tasdiqlash</span>
          </label>
          <label className="flex items-center gap-2.5 text-sm text-[#172B45]">
            <input
              type="checkbox"
              checked={settings.requireLegalAuthRef}
              onChange={(e) =>
                setSettings({ ...settings, requireLegalAuthRef: e.target.checked })
              }
            />
            <span>Har bir tekshiruv uchun huquqiy ruxsatnoma raqamini majburiy qilish</span>
          </label>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#172B45] mb-1.5">
            Maxfiylik va qonuniy muvofiqlik matni
          </label>
          <textarea
            rows={3}
            value={settings.privacyNoticeText}
            onChange={(e) => setSettings({ ...settings, privacyNoticeText: e.target.value })}
            className="w-full px-3.5 py-2.5 text-sm border border-[#D5E2F0] rounded-lg"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#123B70] hover:bg-[#0D2C54] text-white text-sm font-semibold rounded-lg cursor-pointer"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saqlanmoqda...' : 'Sozlamalarni saqlash'}
        </button>
      </form>

      {/* PostgreSQL Architecture & Demo Adapter Disclosure */}
      <div className="bg-[#EAF2FA] border border-[#BFD6EE] rounded-xl p-5 space-y-2 text-xs text-[#123B70]">
        <div className="flex items-center gap-2 font-bold text-sm">
          <Database className="w-4 h-4 text-[#2878C7]" />
          <span>PostgreSQL arxitekturasi va Demo saqlash adapteri</span>
        </div>
        <p className="leading-relaxed text-[#4A607A]">
          Tizimning to‘liq relyatsion ma’lumotlar modeli (9 ta jadval:{' '}
          <code className="font-mono-tabular text-[#123B70]">
            users, roles, institutions, student_profiles, student_documents, incident_inquiries,
            inquiry_reviews, audit_logs, system_settings
          </code>
          ) PostgreSQL DDL ko‘rinishida tayyorlangan. Jonli PostgreSQL ulanish ma’lumotlari
          kiritilmagan ushbu namoyish muhitida tezkor Demo Database Adapter faol bo‘lib, barcha
          o‘zgarishlar server sessiyasi davomida saqlanadi va qayta ishga tushirishda boshlang‘ich
          namuna holatiga qaytadi.
        </p>
      </div>
    </div>
  );
};
