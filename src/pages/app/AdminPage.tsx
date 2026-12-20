import React from 'react';
import {
  Activity,
  ArrowRight,
  Building2,
  CheckCircle2,
  KeyRound,
  Settings,
  Shield,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';

export const AdminPage: React.FC<{ onNavigate: (path: string) => void }> = ({ onNavigate }) => {
  const { session } = useAuth();

  if (session?.user.role !== 'SUPER_ADMIN') {
    return (
      <div className="bg-white border border-[#F5C0C0] rounded-xl p-6 text-sm text-[#B53232]">
        Ma’muriyat bo‘limiga kirish faqat Super Administrator uchun ruxsat etilgan.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#102C50] tracking-tight">Tizim ma’muriyati</h1>
        <p className="text-sm text-[#4A607A]">
          Muassasalar, foydalanuvchilar, RBAC ruxsatlari, audit nazorati va xavfsizlik sozlamalari
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[
          {
            title: 'Demo muassasalar',
            desc: 'Maktablar va huquq-tartibot bo‘linmalarini qo‘shish va faollashtirish.',
            path: '/admin/institutions',
            icon: <Building2 className="w-5 h-5" />,
          },
          {
            title: 'Foydalanuvchilar va rollar',
            desc: 'Xodimlar hisobini yaratish va muassasalarga biriktirish.',
            path: '/users',
            icon: <Users className="w-5 h-5" />,
          },
          {
            title: 'Ruxsatlar matritsasi',
            desc: 'Har bir rol uchun RBAC ruxsatlarini dinamik sozlash.',
            path: '/admin/permissions',
            icon: <KeyRound className="w-5 h-5" />,
          },
          {
            title: 'Audit jurnallari',
            desc: 'Profil ko‘rish maqsadlari va barcha hodisalarni ko‘rish hamda eksport qilish.',
            path: '/audit',
            icon: <Activity className="w-5 h-5" />,
          },
          {
            title: 'Xavfsizlik sozlamalari',
            desc: 'Saqlash muddati, fayl cheklovlari va 2FA siyosatini belgilash.',
            path: '/settings',
            icon: <Settings className="w-5 h-5" />,
          },
        ].map((card) => (
          <button
            key={card.path}
            type="button"
            onClick={() => onNavigate(card.path)}
            className="text-left bg-white border border-[#DCE7F3] hover:border-[#2878C7] rounded-xl p-6 transition-colors cursor-pointer"
          >
            <div className="w-10 h-10 rounded-lg bg-[#EAF2FA] text-[#123B70] flex items-center justify-center mb-4">
              {card.icon}
            </div>
            <div className="text-base font-bold text-[#102C50] mb-1">{card.title}</div>
            <p className="text-xs text-[#4A607A] mb-4">{card.desc}</p>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2878C7]">
              Bo‘limga o‘tish <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>
        ))}
      </div>

      {/* RBAC Matrix Summary */}
      <div className="bg-white border border-[#DCE7F3] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#EAF2FA] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#2878C7]" />
            <h2 className="text-base font-bold text-[#102C50]">
              To‘rt rolli RBAC vakolatlar taqsimoti
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/admin/permissions')}
            className="text-xs font-semibold text-[#2878C7] hover:underline cursor-pointer"
          >
            Matritsani tahrirlash
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#EAF2FA] bg-[#F6F9FD] font-semibold text-[#4A607A]">
                <th className="py-3 px-4">Funksiya / Amal</th>
                <th className="py-3 px-4">Ta’lim ma’muri</th>
                <th className="py-3 px-4">Huquq-tartibot</th>
                <th className="py-3 px-4">Super Admin</th>
                <th className="py-3 px-4">Auditor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAF2FA] text-[#172B45]">
              {[
                ['O‘z maktabi o‘quvchilarini qo‘shish va tahrirlash', true, false, true, false],
                ['Hodisa so‘rovi va huquqiy asos yaratish', false, true, true, false],
                ['Faol so‘rov orqali ruxsatli profilni ko‘rish', false, true, true, false],
                ['Yuz tasviri demo tahlili (Simulyatsiya)', false, true, true, false],
                ['Audit jurnallari va hisobotlarni eksport qilish', false, false, true, true],
                ['Muassasalar, foydalanuvchilar va sozlamalar', false, false, true, false],
              ].map(([label, e, l, s, a]) => (
                <tr key={String(label)}>
                  <td className="py-3 px-4 font-medium">{label}</td>
                  {[e, l, s, a].map((allowed, idx) => (
                    <td key={idx} className="py-3 px-4">
                      {allowed ? (
                        <span className="inline-flex items-center gap-1 text-[#127A5B] font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Ruxsatli
                        </span>
                      ) : (
                        <span className="text-[#6B829E]">Cheklangan</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
