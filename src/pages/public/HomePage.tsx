import React from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  FileSearch,
  FolderLock,
  GraduationCap,
  Lock,
  Scale,
  ShieldCheck,
  Siren,
  UserCheck,
} from 'lucide-react';
import { BrandLogo } from '../../components/BrandLogo.tsx';
import { SafeImage } from '../../components/SafeImage.tsx';

interface HomePageProps {
  onNavigate: (path: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onNavigate }) => {
  return (
    <div>
      {/* 1. Hero Section */}
      <section className="bg-white border-b border-[#DCE7F3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <div className="mb-4">
                <BrandLogo variant="light" size="lg" />
              </div>
              <p className="text-xs font-semibold tracking-wide text-[#2878C7] mb-2">
                Raqamli himoya. Ishonchli kelajak.
              </p>
              <h1 className="text-3xl sm:text-5xl font-bold text-[#123B70] tracking-tight leading-[1.12] [text-wrap:balance] mb-4">
                QALQON KIDS
              </h1>
              <p className="text-lg sm:text-xl font-semibold text-[#172B45] leading-snug mb-3">
                Bolalar ma'lumotlari xavfsizligi va raqamli identifikatsiya uchun yagona platforma.
              </p>
              <p className="text-sm sm:text-base text-[#4A607A] leading-relaxed max-w-xl mb-8">
                Vakolatli ta’lim muassasalari va huquq-tartibot idoralarini qat’iy ruxsatnomalar,
                rolga asoslangan kirish (RBAC) va to‘liq audit nazorati ostida bog‘lovchi
                namoyish (demo) platformasi.
              </p>

              <div className="flex flex-wrap items-center gap-3 mb-8">
                <button
                  type="button"
                  onClick={() => onNavigate('/login')}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#123B70] hover:bg-[#0D2C54] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Platformaga kirish</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/about')}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#EAF2FA] hover:bg-[#DCE9F7] text-[#123B70] text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Loyiha haqida
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#4A607A] pt-5 border-t border-[#EAF2FA]">
                <span>Fiktiv demo ma’lumotlari</span>
                <span aria-hidden="true">·</span>
                <span>4 ta himoyalangan rol kabineti</span>
                <span aria-hidden="true">·</span>
                <span>Har bir kirish auditda qayd etiladi</span>
              </div>
            </div>

            <div className="lg:col-span-6 flex">
              <div className="relative w-full rounded-xl overflow-hidden border border-[#DCE7F3] bg-[#EAF2FA] flex flex-col justify-between">
                <div className="relative flex-1 min-h-[280px] sm:min-h-[340px]">
                  <SafeImage
                    src="/src/assets/images/hero_digital_shield_1797575189739.jpg"
                    alt="QALQON KIDS raqamli himoya qalqoni"
                    className="w-full h-full object-cover"
                    fallbackTitle="Raqamli himoya arxitekturasi"
                  />
                  {/* Subtle animated geometric shield overlay */}
                  <div className="pointer-events-none absolute top-4 right-4 bg-white/95 backdrop-blur border border-[#DCE7F3] rounded-lg px-3.5 py-2.5 flex items-center gap-3 animate-shield-float">
                    <div className="w-8 h-8 rounded-md bg-[#123B70] text-white flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div className="text-left">
                      <div className="text-xs font-semibold text-[#123B70]">
                        Ikki tomonlama yopiq kabinet
                      </div>
                      <div className="text-[11px] text-[#4A607A]">
                        Ta’lim muassasasi va huquq-tartibot ajratilgan
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4-column Demo Statistics Strip */}
          <div className="mt-12 pt-8 border-t border-[#EAF2FA]">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xs font-semibold tracking-wide text-[#4A607A]">
                Platforma ko‘rsatkichlari (Namuna / Demo ma’lumotlari)
              </h2>
              <span className="text-xs text-[#6B829E]">Sun’iy va fiktiv ko‘rgazma muhiti</span>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Foydalanuvchi rollari', value: '4 kabinet', note: 'Ta’lim · Huquq-tartibot · Admin · Auditor' },
                { label: 'Muassasalar izolyatsiyasi', value: '100%', note: 'Har bir maktab faqat o‘z yozuvlarini ko‘radi' },
                { label: 'Audit jurnali qamrovi', value: 'Har bir kirish', note: 'Huquqiy asos va maqsad yoziladi' },
                { label: 'OCR va yuz tahlili', value: 'Demo + AI', note: 'Haqiqiy biometrik qidiruv amalga oshirilmaydi' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="bg-[#F6F9FD] border border-[#DCE7F3] rounded-xl p-5"
                >
                  <div className="text-2xl sm:text-3xl font-bold text-[#123B70] tabular-nums">
                    {stat.value}
                  </div>
                  <div className="text-sm font-medium text-[#172B45] mt-1">{stat.label}</div>
                  <div className="text-xs text-[#4A607A] mt-0.5">{stat.note}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Educational Institution & Law Enforcement Modules Showcase */}
      <section className="py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#123B70] tracking-tight [text-wrap:balance] mb-3">
              Vakolatli idoralar uchun alohida himoyalangan modullar
            </h2>
            <p className="text-base text-[#4A607A] leading-relaxed">
              QALQON KIDS tashqi maktab yoki politsiya ma’lumotlar bazalariga ulanmaydi. Barcha
              namoyish jarayonlari sun’iy o‘quvchi portretlari va fiktiv yozuvlar asosida qat’iy
              huquqiy chegaralar ichida ishlaydi.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Educational Institution Module */}
            <div className="bg-white border border-[#DCE7F3] rounded-xl p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div className="w-11 h-11 rounded-lg bg-[#EAF2FA] text-[#123B70] flex items-center justify-center shrink-0">
                    <GraduationCap className="w-6 h-6" />
                  </div>
                  <span className="text-xs font-semibold text-[#2878C7]">
                    Ta’lim muassasasi moduli
                  </span>
                </div>
                <h3 className="text-xl font-bold text-[#123B70] mb-3">
                  Maktab ma’muriyati va o‘quvchilar reyestri kabineti
                </h3>
                <p className="text-sm text-[#4A607A] leading-relaxed mb-5">
                  Har bir ta’lim muassasasi faqat o‘ziga biriktirilgan fiktiv o‘quvchi profillarini
                  kiritadi, sun’iy portret va tasdiqlovchi hujjatlarni yuklaydi hamda maktab xodimlari
                  huquqlarini boshqaradi.
                </p>
                <ul className="space-y-2 text-xs text-[#172B45] mb-6">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#16A37A] shrink-0" />
                    <span>O‘z muassasasi doirasidagi yopiq o‘quvchi profillari</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#16A37A] shrink-0" />
                    <span>Hujjatlar va yuklash tarixi bo‘yicha aniq nazorat</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#16A37A] shrink-0" />
                    <span>Har bir profil ochilishi audit jurnaliga maqsadi bilan yoziladi</span>
                  </li>
                </ul>
              </div>
              <div className="pt-4 border-t border-[#EAF2FA] flex items-center justify-between text-xs">
                <span className="font-mono-tabular text-[#4A607A]">edu@qalqon.demo</span>
                <button
                  type="button"
                  onClick={() => onNavigate('/login')}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#123B70] hover:text-[#2878C7] cursor-pointer"
                >
                  <span>Kabinetga kirish</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Law Enforcement Restricted Access Module */}
            <div className="bg-white border border-[#DCE7F3] rounded-xl p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div className="w-11 h-11 rounded-lg bg-[#102C50] text-white flex items-center justify-center shrink-0">
                    <Siren className="w-6 h-6" />
                  </div>
                  <span className="text-xs font-semibold text-[#2878C7]">
                    Huquq-tartibot cheklangan kirish moduli
                  </span>
                </div>
                <h3 className="text-xl font-bold text-[#123B70] mb-3">
                  Huquqiy asosga bog‘langan hodisa so‘rovlari va demo tahlil
                </h3>
                <p className="text-sm text-[#4A607A] leading-relaxed mb-5">
                  Huquq-tartibot xodimi faol hodisa so‘rovi va rasmiy ruxsatnoma raqamisiz o‘quvchi
                  yozuvlariga kira olmaydi. Demo yuz tahlili bo‘limi esa faqat sun’iy test to‘plamida
                  ishlaydi.
                </p>
                <ul className="space-y-2 text-xs text-[#172B45] mb-6">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#16A37A] shrink-0" />
                    <span>Qonuniy ruxsatnoma raqami va hodisa sababi majburiy</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#16A37A] shrink-0" />
                    <span>Demo yuz tahlili — haqiqiy biometrik qidiruv amalga oshirilmaydi</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#16A37A] shrink-0" />
                    <span>Inson nazorati asosida tekshiruv qarorini rasmiylashtirish</span>
                  </li>
                </ul>
              </div>
              <div className="pt-4 border-t border-[#EAF2FA] flex items-center justify-between text-xs">
                <span className="font-mono-tabular text-[#4A607A]">police@qalqon.demo</span>
                <button
                  type="button"
                  onClick={() => onNavigate('/login')}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#123B70] hover:text-[#2878C7] cursor-pointer"
                >
                  <span>Kabinetga kirish</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Primary Feature Card: OCR */}
            <div className="lg:col-span-7 bg-white border border-[#DCE7F3] rounded-xl p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="text-xs font-semibold text-[#2878C7] mb-2">
                  01. AI-yordamchi OCR va maydon tekshiruvi
                </div>
                <h3 className="text-xl font-bold text-[#123B70] mb-3">
                  Hujjat tasviridan ma’lumot ajratish va solishtirish
                </h3>
                <p className="text-sm text-[#4A607A] leading-relaxed mb-6">
                  Yuklangan guvohnoma yoki shaxsni tasdiqlovchi hujjat rasmidan ko‘rinadigan
                  maydonlar o‘qiladi, yetishmayotgan yoki xira ma’lumotlar ajratib ko‘rsatiladi.
                  Yakuniy tasdiqlash qarorini esa faqat mas’ul xodim qabul qiladi.
                </p>
              </div>
              <div className="relative rounded-lg overflow-hidden border border-[#DCE7F3] h-64 bg-[#F6F9FD]">
                <SafeImage
                  src="/src/assets/images/doc_verification_workflow_1797575191631.jpg"
                  alt="Hujjatlarni optik tekshirish jarayoni"
                  className="w-full h-full object-cover"
                  fallbackTitle="OCR Hujjat Tahlili"
                />
                <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-[#2878C7]/60 animate-scan-beam" />
              </div>
            </div>

            {/* Secondary Stacked Features */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              <div className="bg-white border border-[#DCE7F3] rounded-xl p-6 flex-1">
                <div className="w-10 h-10 rounded-lg bg-[#EAF2FA] text-[#123B70] flex items-center justify-center mb-4">
                  <FolderLock className="w-5 h-5" />
                </div>
                <div className="text-xs font-semibold text-[#2878C7] mb-1">
                  02. Yopiq hujjatlar va RBAC matritsasi
                </div>
                <h3 className="text-lg font-bold text-[#123B70] mb-2">
                  Super Admin va Ichki Auditor nazorati
                </h3>
                <p className="text-sm text-[#4A607A] leading-relaxed">
                  Super Administrator muassasalar va rollar ruxsatlarini sozlaydi, Ichki Auditor
                  esa barcha kirish tarixi va hisobotlarni o‘zgartirish huquqisiz tekshiradi.
                </p>
              </div>

              <div className="bg-white border border-[#DCE7F3] rounded-xl p-6 flex-1">
                <div className="w-10 h-10 rounded-lg bg-[#EAF2FA] text-[#123B70] flex items-center justify-center mb-4">
                  <Scale className="w-5 h-5" />
                </div>
                <div className="text-xs font-semibold text-[#2878C7] mb-1">
                  03. Qat’iy biometrik va axloqiy cheklovlar
                </div>
                <h3 className="text-lg font-bold text-[#123B70] mb-2">
                  Diskriminatsiyasiz va xavfsiz namoyish modeli
                </h3>
                <p className="text-sm text-[#4A607A] leading-relaxed">
                  Tizim bolalarni hech qachon toifalamaydi, xulq-atvor bashorati yoki xavf ballari
                  tuzmaydi hamda haqiqiy kameralar yoki biometrik identifikatsiyadan foydalanmaydi.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. How It Works */}
      <section className="py-16 bg-white border-y border-[#DCE7F3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#123B70] tracking-tight mb-3">
              Ishlash tartibi
            </h2>
            <p className="text-base text-[#4A607A]">
              Har bir so‘rov yaratilishidan yakuniy qaror qabul qilinishigacha to‘liq hujjatlashtiriladi.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                step: '01',
                title: 'So‘rov va huquqiy asos',
                desc: 'Vakolatli xodim shaxsni tasdiqlash so‘rovini qonuniy ruxsatnoma raqami bilan kiritadi.',
                icon: <UserCheck className="w-5 h-5" />,
              },
              {
                step: '02',
                title: 'Hujjatni yopiq yuklash',
                desc: 'Tasdiqlovchi hujjat fayl turi va hajmi tekshirilib, yopiq saqlash bo‘limiga yuklanadi.',
                icon: <Lock className="w-5 h-5" />,
              },
              {
                step: '03',
                title: 'AI yordamchi tahlili',
                desc: 'OCR matn maydonlari, sifat ko‘rsatkichi va muddat bo‘yicha tafovutlarni ajratib beradi.',
                icon: <FileSearch className="w-5 h-5" />,
              },
              {
                step: '04',
                title: 'Xodim qarori va audit',
                desc: 'Mas’ul xodim natijani ko‘rib chiqib qaror qabul qiladi, tizim esa audit jurnaliga yozadi.',
                icon: <CheckCircle2 className="w-5 h-5" />,
              },
            ].map((item) => (
              <div
                key={item.step}
                className="bg-[#F6F9FD] border border-[#DCE7F3] rounded-xl p-6"
              >
                <div className="flex items-center justify-between mb-4">
                  <span className="font-mono-tabular text-xs font-semibold text-[#2878C7]">
                    {item.step}-bosqich
                  </span>
                  <div className="w-9 h-9 rounded-lg bg-white border border-[#DCE7F3] text-[#123B70] flex items-center justify-center">
                    {item.icon}
                  </div>
                </div>
                <h3 className="text-base font-bold text-[#123B70] mb-2">{item.title}</h3>
                <p className="text-sm text-[#4A607A] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Security & Final CTA */}
      <section className="py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-[#123B70] rounded-2xl overflow-hidden text-white grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-7 p-8 sm:p-12 flex flex-col justify-center">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight [text-wrap:balance] mb-4">
                Bolalar ma’lumotlari xavfsizligi — birinchi darajali ustuvorlik
              </h2>
              <p className="text-sm sm:text-base text-[#C7D9F0] leading-relaxed mb-8 max-w-xl">
                Server tomonidagi kalitlar himoyasi, o‘zgartirib bo‘lmaydigan audit jurnallari,
                minimal ma’lumot yig‘ish siyosati va demo muhitning to‘liq ajratilishi bilan
                ishonchli ish jarayonini sinab ko‘ring.
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('/login')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-[#123B70] hover:bg-[#EAF2FA] text-sm font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  Demo muhitga kirish
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/security')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#3B6DB0] text-white hover:bg-[#1B4A88] text-sm font-medium rounded-lg transition-colors cursor-pointer"
                >
                  Xavfsizlik arxitekturasi
                </button>
              </div>
            </div>
            <div className="lg:col-span-5 min-h-[240px]">
              <SafeImage
                src="/src/assets/images/security_vault_architecture_1797575191930.jpg"
                alt="Shifrlangan ma'lumotlar ombori arxitekturasi"
                className="w-full h-full object-cover"
                fallbackTitle="Xavfsizlik arxitekturasi"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
