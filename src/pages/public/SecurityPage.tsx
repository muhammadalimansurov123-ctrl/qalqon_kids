import React from 'react';
import { Ban, KeyRound, Lock, ShieldAlert, ShieldCheck } from 'lucide-react';
import { SafeImage } from '../../components/SafeImage.tsx';

export const SecurityPage: React.FC = () => {
  return (
    <div className="py-14 lg:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-semibold text-[#2878C7] mb-2">Xavfsizlik va maxfiylik</p>
            <h1 className="text-3xl sm:text-4xl font-bold text-[#123B70] tracking-tight [text-wrap:balance] mb-4">
              Bolalar ma’lumotlarini himoya qilishning qat’iy huquqiy va texnik standartlari
            </h1>
            <p className="text-base text-[#4A607A] leading-relaxed">
              Platforma O‘zbekiston Respublikasining shaxsga doir va biometrik ma’lumotlarga
              oid talablari hamda ma’lumotlarni minimallashtirish tamoyillariga muvofiq
              loyihalashtirilgan.
            </p>
          </div>
          <div className="lg:col-span-6 rounded-xl overflow-hidden border border-[#DCE7F3] bg-white">
            <SafeImage
              src="/src/assets/images/security_vault_architecture_1797575191930.jpg"
              alt="QALQON KIDS xavfsizlik qatlamlari"
              className="w-full h-full object-cover min-h-[260px]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[
            {
              icon: <KeyRound className="w-5 h-5" />,
              title: 'Server tomonidagi autentifikatsiya va RBAC',
              items: [
                'Parollar serverda scrypt kriptografik xeshlash bilan saqlanadi.',
                'Har bir API so‘rovi imzolangan sessiya tokeni va rol vakolatini tekshiradi.',
                'Kirish urinishlari tezligi cheklanadi (rate limiting) va auditga yoziladi.',
              ],
            },
            {
              icon: <Lock className="w-5 h-5" />,
              title: 'Yopiq saqlash va API kalitlar xavfsizligi',
              items: [
                'Gemini API kalitlari faqat server muhitida saqlanadi va brauzerga uzatilmaydi.',
                'Yuklangan hujjatlar ommaviy URL manzillari orqali ochilmaydi.',
                'Fayl turlari (JPG, PNG, WEBP, PDF, TXT) va maksimal hajm qat’iy cheklanadi.',
              ],
            },
            {
              icon: <Ban className="w-5 h-5" />,
              title: 'Qat’iy taqiqlangan funksiyalar',
              items: [
                'Haqiqiy yuzni tanish (facial recognition), biometrik vektorlar yoki CCTV tarmoqlariga ulanish mavjud emas.',
                'Demo yuz tahlili bo‘limi faqat oldindan belgilangan sun’iy test to‘plamida ko‘rgazma natijalar beradi.',
                'Bolalarni jinoyatchilikka moyillik yoki xulq-atvor bo‘yicha baholash qat’iyan taqiqlanadi.',
              ],
            },
            {
              icon: <ShieldAlert className="w-5 h-5" />,
              title: 'Demo ma’lumotlar bazasi va izolyatsiya',
              items: [
                'Demo muhitida PostgreSQL DDL sxemasi bilan mos Demo DB Adapter ishlaydi; haqiqiy bolalar ma’lumotlari saqlanmaydi.',
                'Tashqi maktab yoki huquq-tartibot bazalariga ulanish mavjud emas.',
                'Har bir o‘quvchi profiliga kirish albatta foydalanish maqsadi bilan audit jurnaliga yoziladi.',
              ],
            },
          ].map((block) => (
            <div key={block.title} className="bg-white border border-[#DCE7F3] rounded-xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-9 h-9 rounded-lg bg-[#EAF2FA] text-[#123B70] flex items-center justify-center">
                  {block.icon}
                </div>
                <h2 className="text-lg font-bold text-[#123B70]">{block.title}</h2>
              </div>
              <ul className="space-y-2.5 text-sm text-[#4A607A]">
                {block.items.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#2878C7] mt-0.5 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
