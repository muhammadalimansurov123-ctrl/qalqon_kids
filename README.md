# QALQON KIDS

**Raqamli himoya. Ishonchli kelajak.**  
*AI-Powered Identity Verification & Child Data Protection Platform*

QALQON KIDS — vakolatli muassasalar xodimlari uchun shaxsni tasdiqlash so‘rovlarini qabul qilish, hujjatlarni AI yordamida OCR tahlil qilish, ishlarni tartibli yuritish va bolalar ma’lumotlarini qonuniy himoya qilish uchun mo‘ljallangan institutsional raqamli platforma.

## Asosiy tamoyillar va xavfsizlik chegaralari
- **Inson nazorati majburiy**: Sun’iy intellekt (Gemini OCR) faqat matn ajratish, maydon to‘liqligini tekshirish va tafovutlar haqida ogohlantirish beradi. Yakuniy qarorni faqat vakolatli xodim qabul qiladi.
- **Axloqiy cheklovlar**: Tizim bolalarni hech qachon huquqbuzar sifatida toifalamaydi, xulq-atvor bashorati yoki xavf ballarini yaratmaydi, yuzni tanish (face search) va ommaviy shaxs qidiruvini amalga oshirmaydi.
- **Demo rejim ajratilishi**: Demo rejimida faqat sun’iy fiktiv ma’lumotlar ishlatiladi; haqiqiy bolalar ma’lumotlarini demo muhitiga kiritish taqiqlanadi.

## O‘rnatish va ishga tushirish
1. Bog‘liqliklarni o‘rnating:
   ```bash
   npm install
   ```
2. `.env.example` asosida muhit o‘zgaruvchilarini sozlang (`GEMINI_API_KEY`, `SESSION_SECRET`).
3. Ishlab chiqish serverini ishga tushiring:
   ```bash
   npm run dev
   ```
4. Tekshiruv va yig‘ish:
   ```bash
   npm run lint
   npm run build
   ```

## Demo hisoblar (Faqat sinov uchun)
Barcha demo hisoblar uchun namuna parol: `QalqonDemo2026!`
- **Super Administrator**: `admin@qalqon.demo`
- **Tasdiqlash xodimi (Officer)**: `officer@qalqon.demo`
- **Ichki auditor (Auditor)**: `auditor@qalqon.demo`

Ikki bosqichli tasdiqlash (2FA) yoqilganda namuna kodi: `482910`.

## Xavfsizlik va ishlab chiqarishga chiqarish tekshiruv ro‘yxati
- [ ] `GEMINI_API_KEY` va `SESSION_SECRET` server muhitida o‘rnatilgan.
- [ ] `firestore.rules` ishlab chiqarish loyihasiga joylashtirilgan va audit qilingan.
- [ ] Hujjatlar ombori xususiy saqlash (private storage) bilan ulangan, ommaviy URL lar mavjud emas.
- [ ] O‘zbekiston Respublikasi shaxsga doir ma’lumotlar to‘g‘risidagi qonunchiligi bo‘yicha huquqiy ko‘rik o‘tkazilgan.
