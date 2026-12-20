import type { StudentProfile } from '../types.ts';

// 10 unique portraits are used by stu-2001..stu-2010 in seedData.ts.
// The remaining 6 unique bundled portraits are assigned strictly 1-to-1 to stu-2011..stu-2016
// so NO portrait is ever reused across multiple people.
const EXTRA_UNIQUE_PORTRAITS: Record<number, string> = {
  0: '/src/assets/images/synthetic_child_eleven_1797786334620.jpg', // stu-2011 (M)
  1: '/src/assets/images/synthetic_child_twelve_1797786332073.jpg', // stu-2012 (F)
  2: '/src/assets/images/synthetic_child_thirteen_1797786334383.jpg', // stu-2013 (M)
  3: '/src/assets/images/synthetic_child_fourteen_1797786335243.jpg', // stu-2014 (F)
  4: '/src/assets/images/synthetic_child_fifteen_1797786334104.jpg', // stu-2015 (M)
  5: '/src/assets/images/synthetic_child_sixteen_1797786336421.jpg', // stu-2016 (F)
};

const SURNAMES = [
  { m: 'Karimov', f: 'Karimova' },
  { m: 'Rahimov', f: 'Rahimova' },
  { m: 'Toşmatov', f: 'Toşmatova' },
  { m: 'Alimov', f: 'Alimova' },
  { m: 'Ergaşev', f: 'Ergaşeva' },
  { m: 'Nazarov', f: 'Nazarova' },
  { m: 'Usmonov', f: 'Usmonova' },
  { m: 'Sobirov', f: 'Sobirova' },
  { m: 'Yusupov', f: 'Yusupova' },
  { m: 'Qodirov', f: 'Qodirova' },
  { m: 'Rustamov', f: 'Rustamova' },
  { m: 'Ismoilov', f: 'Ismoilova' },
  { m: 'Mirzayev', f: 'Mirzayeva' },
  { m: 'Xolmatov', f: 'Xolmatova' },
  { m: 'Saidov', f: 'Saidova' },
  { m: 'Mahmudov', f: 'Mahmudova' },
  { m: 'Sultonov', f: 'Sultonova' },
  { m: 'Töxtayev', f: 'Töxtayeva' },
  { m: 'Ortiqov', f: 'Ortiqova' },
  { m: 'Mamatov', f: 'Mamatova' },
  { m: 'Şamsiyev', f: 'Şamsiyeva' },
  { m: 'Oripov', f: 'Oripova' },
  { m: 'Haydarov', f: 'Haydarova' },
  { m: 'Fayziyev', f: 'Fayziyeva' },
  { m: 'Boqiyev', f: 'Boqiyeva' },
  { m: 'Normatov', f: 'Normatova' },
  { m: 'Jumaniyozov', f: 'Jumaniyozova' },
  { m: 'Bozorov', f: 'Bozorova' },
  { m: 'Ğaniev', f: 'Ğanieva' },
  { m: 'Jalolov', f: 'Jalolova' },
];

const BOY_FIRST_NAMES = [
  'Azizbek', 'Behruzbek', 'Dostonbek', 'Eldorbek', 'Farrux',
  'Ğayrat', 'Humoyun', 'Ibrohim', 'Jamşid', 'Kamoliddin',
  'Lazizbek', 'Muhammadali', 'Nodirbek', 'Otabek', 'Pölatjon',
  'Quvonçbek', 'Ravşanbek', 'Samandar', 'Temurbek', 'Umidjon',
  'Valijon', 'Xurşidbek', 'Yahyobek', 'Zafarbek', 'Abduqodir',
  'Boburjon', 'Davronbek', 'Firdavs', 'Ilhomjon', 'Murodjon',
  'Nurmuhammad', 'Ozodbek', 'Sarvarbek', 'Şohjahon', 'Uluğbek',
  'Islombek', 'Akbarjon', 'Sanjarbek', 'Tohirjon', 'Bilolbek',
  'Komiljon', 'Asadbek', 'Mustafo', 'Bekzod', 'Şerzod',
];

const GIRL_FIRST_NAMES = [
  'Asila', 'Barno', 'Dilnoza', 'Ezoza', 'Farzona',
  'Gulsanam', 'Hulkar', 'Iroda', 'Jasmina', 'Kamola',
  'Laylo', 'Maftuna', 'Nigina', 'Orzigul', 'Parizoda',
  'Qunduz', 'Ruxşona', 'Sabina', 'Tamara', 'Umida',
  'Vazira', 'Xadiça', 'Yulduz', 'Zarina', 'Amina',
  'Durdona', 'Feruza', 'Gulbahor', 'Mohira', 'Nafisa',
  'Nilufar', 'Oydin', 'Şahzoda', 'Şirin', 'Zilola',
  'Malika', 'Nozima', 'Sitora', 'Dinara', 'Munisa',
  'Kumuş', 'Robiya', 'Soliha', 'Zuhra', 'Lobar',
];

const FATHER_FIRST_NAMES = [
  'Akmal', 'Baxtiyor', 'Davron', 'Erkin', 'Farhod',
  'Ğolib', 'Hayot', 'Ilhom', 'Jamol', 'Komil',
  'Mansur', 'Nodir', 'Olim', 'Qobil', 'Rustam',
  'Sanjar', 'Şavkat', 'Tohir', 'Uluğbek', 'Xurşid',
  'Zokir', 'Abduvali', 'Bahodir', 'Dilşod', 'Şerzod',
];

const FATHER_PATRONYMICS = [
  'Alişeroviç', 'Baxtiyoroviç', 'Davronoviç', 'Erkinoviç', 'Farhodoviç',
  'Ilhomoviç', 'Karimoviç', 'Mansuroviç', 'Murodoviç', 'Normatoviç',
  'Olimoviç', 'Qosimoviç', 'Rustamoviç', 'Şavkatoviç', 'Toşmatoviç',
];

const MOTHER_FIRST_NAMES = [
  'Dilbar', 'Dildora', 'Feruza', 'Gulçehra', 'Gözal',
  'Hilola', 'Laylo', 'Matluba', 'Munira', 'Nasiba',
  'Nigora', 'Nodira', 'Saodat', 'Şoira', 'Zuhra',
  'Barno', 'Kamola', 'Malika', 'Nargiza', 'Ra’no',
];

const MOTHER_PATRONYMICS = [
  'Abdullayevna', 'Alişerovna', 'Bahodirovna', 'Erkinovna', 'Ilhomovna',
  'Karimovna', 'Mansurovna', 'Normatovna', 'Odilovna', 'Qosimovna',
  'Raximovna', 'Şavkatovna', 'Sobirovna', 'Tursunovna', 'Xurşidovna',
];

const LOCATIONS = [
  { region: 'Toşkent şahri', district: 'Çilonzor tumani', series: 'I-TN', mahalla: 'Qatortol', street: 'Bunyodkor köçasi', fhdYo: 'Çilonzor tumani FHDYo bölimi', phonePrefix: '90' },
  { region: 'Toşkent şahri', district: 'Yunusobod tumani', series: 'I-TN', mahalla: 'Oqtepa', street: 'Amir Temur şoh köçasi', fhdYo: 'Yunusobod tumani FHDYo bölimi', phonePrefix: '91' },
  { region: 'Toşkent şahri', district: 'Mirzo Uluğbek tumani', series: 'I-TN', mahalla: 'Darxon', street: 'Buyuk Ipak Yöli köçasi', fhdYo: 'Mirzo Uluğbek tumani FHDYo bölimi', phonePrefix: '93' },
  { region: 'Toşkent şahri', district: 'Sergeli tumani', series: 'I-TN', mahalla: 'Yangi Sergeli', street: 'Şokirariq köçasi', fhdYo: 'Sergeli tumani FHDYo bölimi', phonePrefix: '94' },
  { region: 'Samarqand viloyati', district: 'Samarqand şahri', series: 'I-SM', mahalla: 'Boğişamol', street: 'Registon köçasi', fhdYo: 'Samarqand şahar 2-son FHDYo bölimi', phonePrefix: '95' },
  { region: 'Samarqand viloyati', district: 'Urgut tumani', series: 'I-SM', mahalla: 'Navoiy', street: 'Mustaqillik köçasi', fhdYo: 'Urgut tumani FHDYo bölimi', phonePrefix: '97' },
  { region: 'Farğona viloyati', district: 'Farğona şahri', series: 'I-FG', mahalla: 'Qirguli', street: 'Al-Farğoniy köçasi', fhdYo: 'Farğona şahar 1-son FHDYo bölimi', phonePrefix: '99' },
  { region: 'Andijon viloyati', district: 'Andijon şahri', series: 'I-AN', mahalla: 'Boburşoh', street: 'Navoiy şoh köçasi', fhdYo: 'Andijon şahar FHDYo bölimi', phonePrefix: '90' },
  { region: 'Namangan viloyati', district: 'Namangan şahri', series: 'I-NM', mahalla: 'Gözal', street: 'Boburşoh köçasi', fhdYo: 'Namangan şahar FHDYo bölimi', phonePrefix: '91' },
  { region: 'Buxoro viloyati', district: 'Buxoro şahri', series: 'I-BH', mahalla: 'Labihovuz', street: 'Bahouddin Naqşband köçasi', fhdYo: 'Buxoro şahar FHDYo bölimi', phonePrefix: '93' },
  { region: 'Xorazm viloyati', district: 'Urganç şahri', series: 'I-XR', mahalla: 'Al-Xorazmiy', street: 'Pahlavon Mahmud köçasi', fhdYo: 'Urganç şahar FHDYo bölimi', phonePrefix: '94' },
  { region: 'Qaşqadaryo viloyati', district: 'Qarşi şahri', series: 'I-QD', mahalla: 'Geolog', street: 'Islom Karimov köçasi', fhdYo: 'Qarşi şahar FHDYo bölimi', phonePrefix: '97' },
];

const CLASS_SECTIONS = ['A', 'B', 'V'];

export const INITIAL_HOME_ADDRESSES: Record<string, string> = {
  'stu-2001': 'Toşkent şahri, Çilonzor tumani, Qatortol mahallasi, 14-uy, 28-xonadon (Namuna)',
  'stu-2002': 'Toşkent şahri, Yunusobod tumani, 4-mavze, 11-uy, 42-xonadon (Namuna)',
  'stu-2003': 'Samarqand viloyati, Urgut tumani, Navoiy mahallasi, 52-uy (Namuna)',
  'stu-2004': 'Farğona viloyati, Farğona şahri, Al-Farğoniy köçasi, 7-uy, 15-xonadon (Namuna)',
  'stu-2005': 'Samarqand viloyati, Samarqand şahri, Boğişamol mahallasi, 23-uy (Namuna)',
  'stu-2006': 'Buxoro viloyati, Buxoro şahri, B. Naqşband köçasi, 9-uy, 18-xonadon (Namuna)',
  'stu-2007': 'Andijon viloyati, Andijon şahri, Boburşoh köçasi, 31-uy, 6-xonadon (Namuna)',
  'stu-2008': 'Xorazm viloyati, Urganç şahri, Al-Xorazmiy köçasi, 16-uy (Namuna)',
  'stu-2009': 'Namangan viloyati, Namangan şahri, Gözal mahallasi, 40-uy, 12-xonadon (Namuna)',
  'stu-2010': 'Toşkent şahri, Mirzo Uluğbek tumani, Darxon mahallasi, 5-uy, 33-xonadon (Namuna)',
};

function pad(num: number, len = 2): string {
  return String(num).padStart(len, '0');
}

export function buildExtraSyntheticStudents(): StudentProfile[] {
  const result: StudentProfile[] = [];
  // Generate 90 additional unique synthetic child records: stu-2011 .. stu-2100 (total = 100)
  for (let i = 0; i < 90; i++) {
    const seq = 11 + i; // 11..100
    const isMale = i % 2 === 0;
    const gender: 'M' | 'F' = isMale ? 'M' : 'F';
    const pairIdx = Math.floor(i / 2);

    const surnameEntry = SURNAMES[(i * 7 + 3) % SURNAMES.length];
    const surname = isMale ? surnameEntry.m : surnameEntry.f;
    const firstName = isMale
      ? BOY_FIRST_NAMES[pairIdx % BOY_FIRST_NAMES.length]
      : GIRL_FIRST_NAMES[pairIdx % GIRL_FIRST_NAMES.length];

    const fatherFirst = FATHER_FIRST_NAMES[(i * 5 + 2) % FATHER_FIRST_NAMES.length];
    const fatherPat = FATHER_PATRONYMICS[(i * 3 + 1) % FATHER_PATRONYMICS.length];
    const motherFirst = MOTHER_FIRST_NAMES[(i * 5 + 4) % MOTHER_FIRST_NAMES.length];
    const motherPat = MOTHER_PATRONYMICS[(i * 3 + 2) % MOTHER_PATRONYMICS.length];

    const fatherFullName = `${surnameEntry.m} ${fatherFirst} ${fatherPat}`;
    const motherFullName = `${surnameEntry.f} ${motherFirst} ${motherPat}`;
    const certFullName = isMale
      ? `${surname} ${firstName} ${fatherFirst} öğli`
      : `${surname} ${firstName} ${fatherFirst} qizi`;

    const loc = LOCATIONS[i % LOCATIONS.length];
    const birthYear = 2009 + (i % 11); // ages ~7..17
    const birthMonth = 1 + ((i * 3 + 1) % 12);
    const birthDay = 1 + ((i * 7 + 4) % 27);
    const dateOfBirth = `${birthYear}-${pad(birthMonth)}-${pad(birthDay)}`;

    const issueDateObj = new Date(Date.UTC(birthYear, birthMonth - 1, birthDay + 10));
    const issueDate = issueDateObj.toISOString().slice(0, 10);

    const grade = Math.max(1, Math.min(11, 2026 - birthYear - 6));
    const section = CLASS_SECTIONS[i % CLASS_SECTIONS.length];
    const className = `${grade}-${section} sinf`;

    const houseNum = 4 + ((i * 9) % 86);
    const aptNum = 1 + ((i * 5) % 64);
    const homeAddress =
      i % 3 === 0
        ? `${loc.region}, ${loc.district}, ${loc.mahalla} mahallasi, ${loc.street}, ${houseNum}-uy (Namuna)`
        : `${loc.region}, ${loc.district}, ${loc.mahalla} mahallasi, ${loc.street}, ${houseNum}-uy, ${aptNum}-xonadon (Namuna)`;

    const phoneMid = String(110 + ((i * 17) % 870));
    const phoneA = pad((12 + i * 7) % 90 + 10);
    const phoneB = pad((23 + i * 11) % 90 + 10);
    const guardianContact = `Ota-ona aloqasi (Namuna): +998 ${loc.phonePrefix} ${phoneMid}-${phoneA}-${phoneB}`;

    const isSchool1 = i % 2 === 0;
    const institutionId = isSchool1 ? 'inst-school-1' : 'inst-school-2';
    const institutionName = isSchool1
      ? '34-umumiy örta ta’lim maktabi (Demo)'
      : '12-ixtisoslaştirilgan davlat maktabi (Demo)';

    const photoUrl = EXTRA_UNIQUE_PORTRAITS[i];

    const seriesDigits = String(104200 + seq * 7391).slice(0, 7).padStart(7, '0');
    const actNum = String(1000 + seq * 37);
    const pinflPrefix = isMale ? '5' : '6';
    const pinflMock = `${pinflPrefix}${pad(birthDay)}${pad(birthMonth)}${String(birthYear).slice(-2)}${String(10000 + seq * 13).slice(0, 5)}${String(seq % 10)}${String((seq * 3) % 10)}`;

    result.push({
      id: `stu-${2000 + seq}`,
      studentCode: `STD-2026-${1000 + seq}`,
      fullName: `${firstName} ${surname} (Namuna)`,
      dateOfBirth,
      institutionId,
      institutionName,
      className,
      homeAddress,
      guardianContact,
      photoUrl,
      birthCertificate: {
        seriesNumber: `${loc.series} № ${seriesDigits}`,
        fullName: certFullName,
        dateOfBirth,
        birthPlace: `${loc.region}, ${loc.district}`,
        homeAddress,
        gender,
        nationality: 'Özbek',
        fatherName: fatherFullName,
        motherName: motherFullName,
        fhdYoOffice: loc.fhdYo,
        issueDate,
        registryActNumber: `${birthYear}-${actNum}`,
        pinflMock,
      },
      status: i % 11 === 0 ? 'PENDING_REVIEW' : 'ACTIVE',
      notes: 'Sun’iy namuna profili. Maktab elektron reyestrida faol.',
      isDemo: true,
      createdByUid: isSchool1 ? 'user-demo-edu' : 'user-demo-admin',
      createdByName: isSchool1 ? 'Şahnoza Mirzayeva (Demo)' : 'Malika Karimova (Demo)',
      createdAt: `2026-${pad(1 + (i % 12))}-${pad(1 + (i % 25))}T09:00:00.000Z`,
      updatedAt: `2026-12-${pad(1 + (i % 17))}T12:00:00.000Z`,
    });
  }
  return result;
}
