import React from 'react';
import { ArrowRight, Building2, CheckCircle2, Shield } from 'lucide-react';
import { SafeImage } from '../../components/SafeImage.tsx';

export const AboutPage: React.FC<{ onNavigate: (path: string) => void }> = ({ onNavigate }) => {
  return (
    <div className="py-14 lg:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center">
            <p className="text-xs font-semibold text-[#2878C7] mb-2">Platforma haqida</p>
            <h1 className="text-3xl sm:text-4xl font-bold text-[#123B70] tracking-tight [text-wrap:balance] mb-4">
              Vakolatli muassasalar uchun shaffof va qonuniy raqamli ish oqimi
            </h1>
            <p className="text-base text-[#4A607A] leading-relaxed mb-6">
              QALQON KIDS — vakolatli ta’lim muassasalari, huquq-tartibot organlari va ichki
              audit xodimlari o‘rtasida bolalar ma’lumotlarini qonuniy ruxsatnoma va qat’iy
              rol chegaralari asosida boshqarish uchun yaratilgan raqamli platforma.
            </p>
            <div className="space-y-3 text-sm text-[#172B45]">
              {[
                'Ta’lim muassasalari uchun alohida maktab kabineti va yopiq o‘quvchi reyestri',
                'Huquq-tartibot xodimlari uchun faqat rasmiy ruxsatnoma raqami bilan ochiladigan hodisa so‘rovlari',
                'Hujjatlar sifatini va maydonlar to‘liqligini AI-OCR yordamida tezkor tekshirish',
                'Har bir profil ko‘rilishi va qaror harakatini o‘zgarmas audit jurnalida qayd etish',
              ].map((point) => (
                <div key={point} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#16A37A] mt-0.5 shrink-0" />
                  <span>{point}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl overflow-hidden border border-[#DCE7F3] bg-white">
            <SafeImage
              src="/src/assets/images/doc_verification_workflow_1797575191631.jpg"
              alt="QALQON KIDS hujjat tekshirish jarayoni"
              className="w-full h-full object-cover min-h-[280px]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: <Building2 className="w-5 h-5" />,
              title: 'Muassasalar o‘rtasida izolyatsiya',
              desc: 'Ta’lim muassasasi ma’muri faqat o‘z maktabi o‘quvchilarini ko‘radi; huquq-tartibot xodimi esa faol so‘rovsiz o‘quvchi bazasiga kira olmaydi.',
            },
            {
              icon: <Shield className="w-5 h-5" />,
              title: 'Inson markazli qaror',
              desc: 'Sun’iy intellekt OCR va demo yuz tahlili faqat ko‘rgazma va yordamchi rol o‘ynaydi; haqiqiy biometrik qidiruv amalga oshirilmaydi.',
            },
            {
              icon: <CheckCircle2 className="w-5 h-5" />,
              title: 'Qonuniy asos majburiyligi',
              desc: 'Har bir hodisa so‘rovi rasmiy ruxsatnoma raqamiga bog‘lanadi va barcha ko‘rishlar audit jurnaliga maqsadi bilan yoziladi.',
            },
          ].map((card) => (
            <div key={card.title} className="bg-white border border-[#DCE7F3] rounded-xl p-6">
              <div className="w-10 h-10 rounded-lg bg-[#EAF2FA] text-[#123B70] flex items-center justify-center mb-4">
                {card.icon}
              </div>
              <h2 className="text-lg font-bold text-[#123B70] mb-2">{card.title}</h2>
              <p className="text-sm text-[#4A607A] leading-relaxed">{card.desc}</p>
            </div>
          ))}
        </div>

        <div className="bg-[#EAF2FA] border border-[#BFD6EE] rounded-xl p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <h2 className="text-xl font-bold text-[#123B70] mb-1">
              Platformani demo rejimida sinab ko‘rishga tayyormisiz?
            </h2>
            <p className="text-sm text-[#4A607A]">
              Ta’lim muassasasi, Huquq-tartibot, Super Admin va Ichki Auditor kabinetlarini sinab ko‘ring.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/login')}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#123B70] hover:bg-[#0D2C54] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Platformaga kirish
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
