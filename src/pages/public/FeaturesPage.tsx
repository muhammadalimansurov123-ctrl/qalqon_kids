import React from 'react';
import {
  Activity,
  BarChart3,
  FileSearch,
  FolderKanban,
  FolderLock,
  ShieldCheck,
  Users,
} from 'lucide-react';

const MODULES = [
  {
    code: '01',
    title: 'Ta’lim muassasasi kabineti',
    desc: 'Fiktiv o‘quvchi profillarini yaratish, sun’iy portret va hujjatlarni yuklash, o‘z muassasasi xodimlarini boshqarish va yuklash tarixini ko‘rish.',
    icon: <Users className="w-5 h-5" />,
  },
  {
    code: '02',
    title: 'Huquq-tartibot cheklangan kabineti',
    desc: 'Qonuniy ruxsatnoma raqami bilan hodisa so‘rovini ochish, ruxsat etilgan yozuvlarni ko‘rish, qaror kiritish va so‘rovlar tarixini yuritish.',
    icon: <ShieldCheck className="w-5 h-5" />,
  },
  {
    code: '03',
    title: 'Demo yuz tahlili moduli (Sun’iy)',
    desc: 'Faqat sun’iy test suratlari bilan ishlovchi namoyish moduli. Haqiqiy biometrik identifikatsiya amalga oshirilmaydi; natija xodim tomonidan tasdiqlanadi.',
    icon: <FileSearch className="w-5 h-5" />,
  },
  {
    code: '04',
    title: 'AI-yordamchi OCR hujjat tahlili',
    desc: 'Server tomonida Gemini Vision API orqali hujjat rasmidan matn maydonlarini o‘qish, sifat bahosi va nomuvofiqliklarni aniqlash.',
    icon: <FolderLock className="w-5 h-5" />,
  },
  {
    code: '05',
    title: 'Muassasalar va RBAC matritsasi',
    desc: 'Super Administrator tomonidan muassasalarni boshqarish, rollar bo‘yicha ruxsatlar jadvalini sozlash va foydalanuvchi hisoblarini nazorat qilish.',
    icon: <FolderKanban className="w-5 h-5" />,
  },
  {
    code: '06',
    title: 'Audit jurnallari va eksport',
    desc: 'Har bir o‘quvchi profili ko‘rilishi (accessPurpose bilan), hujjat yuklash va qaror o‘zgarishlarini o‘zgarmas jurnalga yozish hamda CSV/JSON eksport.',
    icon: <Activity className="w-5 h-5" />,
  },
  {
    code: '07',
    title: 'Hisobotlar va analitika',
    desc: 'Muassasalar faolligi, hodisa so‘rovlari taqsimoti, tasdiqlash holatlari va audit statistikasi bo‘yicha interaktiv grafiklar.',
    icon: <BarChart3 className="w-5 h-5" />,
  },
];

export const FeaturesPage: React.FC<{ onNavigate: (path: string) => void }> = ({ onNavigate }) => {
  return (
    <div className="py-14 lg:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-semibold text-[#2878C7] mb-2">Asosiy imkoniyatlar</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#123B70] tracking-tight mb-4">
            Har bir bo‘lim uchun yaxlit boshqaruv modullari
          </h1>
          <p className="text-base text-[#4A607A] leading-relaxed">
            QALQON KIDS hujjat qabul qilishdan tortib ichki auditgacha bo‘lgan barcha
            jarayonlarni yagona tizimga birlashtiradi.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {MODULES.map((mod) => (
            <div
              key={mod.code}
              className="bg-white border border-[#DCE7F3] rounded-xl p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="font-mono-tabular text-xs font-semibold text-[#2878C7]">
                    Modul {mod.code}
                  </span>
                  <div className="w-9 h-9 rounded-lg bg-[#EAF2FA] text-[#123B70] flex items-center justify-center">
                    {mod.icon}
                  </div>
                </div>
                <h2 className="text-lg font-bold text-[#123B70] mb-2">{mod.title}</h2>
                <p className="text-sm text-[#4A607A] leading-relaxed">{mod.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-12 text-center">
          <button
            type="button"
            onClick={() => onNavigate('/login')}
            className="px-6 py-3 bg-[#123B70] hover:bg-[#0D2C54] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
          >
            Modullarni ishchi muhitda ko‘rish
          </button>
        </div>
      </div>
    </div>
  );
};
