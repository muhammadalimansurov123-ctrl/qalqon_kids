export type AppLang = 'uz' | 'ru' | 'en';

export const LANG_LABELS: Record<AppLang, string> = {
  uz: 'ÖZB',
  ru: 'РУС',
  en: 'ENG',
};

export const LANG_NAMES: Record<AppLang, string> = {
  uz: 'Özbekça',
  ru: 'Русский',
  en: 'English',
};

export const TRANSLATIONS: Record<
  AppLang,
  {
    common: {
      loading: string;
      close: string;
      search: string;
      backToHome: string;
      logout: string;
      settings: string;
      demoModeBanner: string;
      roleLabel: string;
      notifications: string;
      noNotifications: string;
      storageAdapter: string;
      institution: string;
    };
    sections: Record<'EDU' | 'LE' | 'VERIFY' | 'ADMIN', string>;
    navByPath: Record<string, string>;
    publicNav: {
      home: string;
      about: string;
      features: string;
      security: string;
      contact: string;
      login: string;
      openCabinet: string;
    };
    comparison: {
      kicker: string;
      title: string;
      consoleTitle: string;
      consoleSubtitle: string;
      leftPanelTitle: string;
      leftPlaceholder: string;
      rightPanelTitle: string;
      rightPlaceholder: string;
      uploadBtn: string;
      openCameraBtn: string;
      capturePhotoBtn: string;
      closeCameraBtn: string;
      searchBtn: string;
      searchingBtn: string;
      matchLevel: string;
      inquiryLabel: string;
      noInquiryOption: string;
      fieldFullName: string;
      fieldCodeClass: string;
      fieldInstitution: string;
      statusLabel: string;
      methodLabel: string;
      lastMatchLabel: string;
      statusIdle: string;
      statusCameraActive: string;
      statusImageReady: string;
      statusAnalyzing: string;
      statusFound: string;
      statusReviewNeeded: string;
      methodGemini: string;
      methodExact: string;
      methodFallback: string;
      cameraError: string;
      foundBannerTitle: string;
      foundBannerDesc: string;
      noMatchBannerTitle: string;
      confirmedMatchBadge: string;
      closestTraitsBadge: string;
      traitsLabel: string;
      openInquiryBtn: string;
      datasetTitle: string;
      datasetDesc: string;
      datasetPlaceholder: string;
      decisionTitle: string;
      decisionPlaceholder: string;
      approveBtn: string;
      flagBtn: string;
      noMatchBtn: string;
      historyTitle: string;
    };
    reports: {
      title: string;
      subtitle: string;
      demoNotice: string;
      exportCsv: string;
      exportJson: string;
      exportPdf: string;
      kpiStudents: string;
      kpiInquiries: string;
      kpiVerifications: string;
      kpiInstitutions: string;
      chartInquiries: string;
      chartInstitutions: string;
      chartDocs: string;
      chartCases: string;
      auditStatsTitle: string;
      monthlyTitle: string;
    };
    audit: {
      title: string;
      subtitle: string;
      appendOnly: string;
      exportCsv: string;
      exportJson: string;
      exportPdf: string;
      searchPlaceholder: string;
      allEvents: string;
      empty: string;
      colTime: string;
      colEvent: string;
      colActor: string;
      colRecord: string;
      colPurpose: string;
      colDescription: string;
    };
  }
> = {
  uz: {
    common: {
      loading: 'Yuklanmoqda...',
      close: 'Yopiş',
      search: 'Qidiriş',
      backToHome: 'Ommaviy boş sahifaga qaytiş',
      logout: 'Tizimdan çiqiş',
      settings: 'Tizim sozlamalari',
      demoModeBanner:
        'Barça öquvçi yozuvlari, hodisa sörovlari va tasvirlar sunʼiy namuna maʼlumotlari bölib, haqiqiy davlat bazalari bilan boğlanmagan.',
      roleLabel: 'Rol',
      notifications: 'Sönggi faoliyatlar',
      noNotifications: 'Yangi xabarlar yöq.',
      storageAdapter: 'Saqlaş adapteri',
      institution: 'Muassasa',
    },
    sections: {
      EDU: 'Taʼlim muassasasi kabineti',
      LE: 'Huquq-tartibot kabineti',
      ADMIN: 'Boşqaruv va audit',
      VERIFY: 'Hujjat tekşiruvi (OCR)',
    },
    navByPath: {
      '/edu/dashboard': 'Maktab boşqaruv paneli',
      '/edu/students': 'Öquvçilar röyxati',
      '/edu/students/new': 'Öquvçi qöşiş',
      '/edu/documents': 'Hujjatlar boşqaruvi',
      '/edu/uploads': 'Yuklaş tarixi',
      '/le/dashboard': 'Boşqaruv paneli',
      '/le/inquiries/new': 'Yangi hodisa sörovi',
      '/le/inquiries': 'Hodisalar tarixi',
      '/le/demo-face-analysis': 'Yuz orqali qidiriş (AI)',
      '/le/children': 'Bolalar bazasi',
      '/le/certificates': 'Tuğilganlik guvohnomalari',
      '/le/decisions': 'Qarorlar va işlar',
      '/le/reviews': 'Körib çiqiş natijalari',
      '/dashboard': 'Umumiy boşqaruv paneli',
      '/admin/institutions': 'Muassasalar boşqaruvi',
      '/users': 'Foydalanuvçilar',
      '/admin/permissions': 'Ruxsatlar matritsasi',
      '/audit': 'Audit jurnallari',
      '/reports': 'Hisobotlar va eksport',
      '/settings': 'Tizim sozlamalari',
      '/admin': 'Maʼmuriyat markazi',
      '/verification': 'Tasdiqlaş sörovlari',
      '/verification/new': 'Yangi hujjat tasdiqlaş',
      '/verification/history': 'Tasdiqlaş tarixi',
      '/documents': 'Hujjatlar ombori',
      '/cases': 'Işlar boşqaruvi',
    },
    publicNav: {
      home: 'Boş sahifa',
      about: 'Loyiha haqida',
      features: 'Imkoniyatlar',
      security: 'Xavfsizlik',
      contact: 'Aloqa',
      login: 'Tizimga kiriş',
      openCabinet: 'Kabinetga kiriş',
    },
    comparison: {
      kicker: 'DEMO REJIM · KÖP ŞAROITLI QIYOSLAŞ MODULI',
      title: 'SUNʼIY TASVIR QIYOSLAŞ VA TEKŞIRIŞ — DEMO',
      consoleTitle: 'TASVIR QIYOSLAŞ KONSOLI (DEMO)',
      consoleSubtitle:
        'Qirqilgan, kamera orqali olingan, yoruğligi turliça yoki boşqa rakursdagi sinov tasvirini muassasa demo bazasi bilan soliştiring',
      leftPanelTitle: 'MAʼLUMOTLAR BAZASIDAGI RASM',
      leftPlaceholder: 'Maʼlumotlar bazasidan natija kutilmoqda...',
      rightPanelTitle: 'QIDIRUVGA BERILGAN RASM',
      rightPlaceholder: 'Rasm joylaştiring yoki kamerani oçing...',
      uploadBtn: 'RASM JOYLAŞTIRIŞ',
      openCameraBtn: 'KAMERANI OÇIŞ',
      capturePhotoBtn: 'SURATGA OLIŞ',
      closeCameraBtn: 'KAMERANI YOPIŞ',
      searchBtn: 'QIDIRIŞ',
      searchingBtn: 'TAHLIL QILINMOQDA...',
      matchLevel: 'MOSLIK DARAJASI',
      inquiryLabel: 'Tegişli hodisa sörovi (ixtiyoriy)',
      noInquiryOption: 'Sörovga boğlamasdan sinaş',
      fieldFullName: 'F.I.Ş.:',
      fieldCodeClass: 'ID / Sinf:',
      fieldInstitution: 'Muassasa:',
      statusLabel: 'Holat:',
      methodLabel: 'Tahlil usuli:',
      lastMatchLabel: 'Sönggi moslik:',
      statusIdle: 'Kutiş rejimida (Tayyor)',
      statusCameraActive: 'Kamera faol — kadrni suratga oling',
      statusImageReady: 'Tasvir yuklandi — qidirişga tayyor',
      statusAnalyzing: 'Köp şaroitli AI tahlil bajarilmoqda...',
      statusFound: 'Bazada mos namuna aniqlandi (Demo)',
      statusReviewNeeded: 'Qölda tekşiriş talab etiladi',
      methodGemini: 'Köp şaroitli AI vizual qiyoslaş (Demo)',
      methodExact: 'Töliq fayl imzosi mosligi (Demo)',
      methodFallback: 'Demo namuna qiyoslaş rejimi',
      cameraError: 'Kameraga ruxsat berilmadi yoki kamera qurilmasi topilmadi.',
      foundBannerTitle: 'Uşbu şaxs taʼlim muassasasi bazasida mavjud (Qöşilgan — Demo)',
      foundBannerDesc:
        'Yuklangan yoki kameradan olingan test tasviri maktab reyestridagi öquvçi surati bilan mos keldi.',
      noMatchBannerTitle: 'Bazadagi profillar bilan aniq moslik topilmadi — eng yaqin öxşaş jihatlar körsatildi',
      confirmedMatchBadge: 'Bazada mavjud · AI moslik',
      closestTraitsBadge: 'Moslik topilmadi — eng yaqin öxşaş jihatlar',
      traitsLabel: 'Öxşaş jihatlar va farqlar:',
      openInquiryBtn: 'Sörov oçiş',
      datasetTitle: 'Sunʼiy test yozuvlari töplami',
      datasetDesc:
        'Taʼlim muassasalari tomonidan kiritilgan demo öquvçi yozuvlari (har qanday rakurs va şaroitda qiyoslaş uçun):',
      datasetPlaceholder: 'Ism yoki STD-... kodi böyiça qidiriş',
      decisionTitle: 'Vakolatli xodimning qölda körib çiqiş qarori',
      decisionPlaceholder: 'Demo tekşiruv natijasi böyiça xizmat izohi...',
      approveBtn: 'Sörov uçun maʼqullaş (Demo)',
      flagBtn: 'Qöşimça tekşiruvga yuboriş',
      noMatchBtn: 'Moslik tasdiqlanmadi',
      historyTitle: 'Oxirgi demo tahlillar tarixi',
    },
    reports: {
      title: 'Hisobotlar va analitika (DEMO)',
      subtitle:
        'Sunʼiy namuna maʼlumotlari asosida öquvçilar, hodisa sörovlari, muassasalar va audit faolligi',
      demoNotice:
        'Quyidagi barça statistik körsatkiçlar va grafiklar sunʼiy namuna maʼlumotlariga asoslangan. Haqiqiy bolalar yoki davlat organlari maʼlumotlari işlatilmagan.',
      exportCsv: 'CSV eksport',
      exportJson: 'JSON eksport',
      exportPdf: 'Rasmiy PDF bayonnoma',
      kpiStudents: 'Demo öquvçi profillari',
      kpiInquiries: 'Hodisa sörovlari (Inquiries)',
      kpiVerifications: 'Hujjat tasdiqlaş sörovlari',
      kpiInstitutions: 'Demo muassasalar',
      chartInquiries: 'Hodisa sörovlari holati taqsimoti',
      chartInstitutions: 'Muassasalar kesimidagi faollik',
      chartDocs: 'Hujjat tekşiruvi statistikasi',
      chartCases: 'Işlar (Cases) taqsimoti',
      auditStatsTitle: 'Audit hodisalari statistikasi',
      monthlyTitle: 'Oylik faollik jadvali (Demo)',
    },
    audit: {
      title: 'Audit jurnallari',
      subtitle:
        'Kirişlar, öquvçi profilini köriş sabablari, sörovlar va ruxsat özgarişlari',
      appendOnly: 'Faqat qöşiş rejimi (Append-only)',
      exportCsv: 'CSV eksport',
      exportJson: 'JSON eksport',
      exportPdf: 'Rasmiy PDF bayonnoma',
      searchPlaceholder: 'Foydalanuvçi, yozuv ID, kiriş maqsadi yoki tavsif...',
      allEvents: 'Barça hodisa turlari',
      empty: 'Audit yozuvlari topilmadi',
      colTime: 'Vaqt',
      colEvent: 'Hodisa turi',
      colActor: 'Foydalanuvçi',
      colRecord: 'Boğliq yozuv',
      colPurpose: 'Kiriş maqsadi',
      colDescription: 'Tavsif',
    },
  },
  ru: {
    common: {
      loading: 'Загрузка...',
      close: 'Закрыть',
      search: 'Поиск',
      backToHome: 'На главную страницу',
      logout: 'Выйти из системы',
      settings: 'Настройки системы',
      demoModeBanner:
        'Все профили учащихся, запросы и изображения являются синтетическими демо-данными и не связаны с реальными базами данных.',
      roleLabel: 'Роль',
      notifications: 'Последние действия',
      noNotifications: 'Новых уведомлений нет.',
      storageAdapter: 'Хранилище',
      institution: 'Учреждение',
    },
    sections: {
      EDU: 'Кабинет учебного заведения',
      LE: 'Кабинет правоохранительных органов',
      ADMIN: 'Управление и аудит',
      VERIFY: 'Проверка документов (OCR)',
    },
    navByPath: {
      '/edu/dashboard': 'Панель школы',
      '/edu/students': 'Список учащихся',
      '/edu/students/new': 'Добавить учащегося',
      '/edu/documents': 'Управление документами',
      '/edu/uploads': 'История загрузок',
      '/le/dashboard': 'Панель управления',
      '/le/inquiries/new': 'Новый запрос по инциденту',
      '/le/inquiries': 'История запросов',
      '/le/demo-face-analysis': 'Поиск по лицу (AI)',
      '/le/children': 'База детей',
      '/le/certificates': 'Свидетельства о рождении',
      '/le/decisions': 'Решения и дела',
      '/le/reviews': 'Результаты проверок',
      '/dashboard': 'Общая панель управления',
      '/admin/institutions': 'Учреждения',
      '/users': 'Пользователи',
      '/admin/permissions': 'Матрица прав доступа',
      '/audit': 'Журналы аудита',
      '/reports': 'Отчёты и экспорт',
      '/settings': 'Настройки системы',
      '/admin': 'Центр администрирования',
      '/verification': 'Запросы на проверку',
      '/verification/new': 'Новая проверка документа',
      '/verification/history': 'История проверок',
      '/documents': 'Архив документов',
      '/cases': 'Управление делами',
    },
    publicNav: {
      home: 'Главная',
      about: 'О проекте',
      features: 'Возможности',
      security: 'Безопасность',
      contact: 'Контакты',
      login: 'Войти',
      openCabinet: 'Открыть кабинет',
    },
    comparison: {
      kicker: 'ДЕМО-РЕЖИМ · МОДУЛЬ СРАВНЕНИЯ В ЛЮБЫХ УСЛОВИЯХ',
      title: 'АНАЛИЗ И СРАВНЕНИЕ ТЕСТОВЫХ ИЗОБРАЖЕНИЙ — ДЕМО',
      consoleTitle: 'КОНСОЛЬ СРАВНЕНИЯ ИЗОБРАЖЕНИЙ (ДЕМО)',
      consoleSubtitle:
        'Сравните обрезанный, снятый с камеры, затемнённый или повернутый тестовый снимок с демо-реестром учебного заведения',
      leftPanelTitle: 'СНИМОК В БАЗЕ ДАННЫХ',
      leftPlaceholder: 'Ожидание результата из базы данных...',
      rightPanelTitle: 'ИЗОБРАЖЕНИЕ ДЛЯ ПОИСКА',
      rightPlaceholder: 'Загрузите изображение или откройте камеру...',
      uploadBtn: 'ЗАГРУЗИТЬ ФОТО',
      openCameraBtn: 'ОТКРЫТЬ КАМЕРУ',
      capturePhotoBtn: 'СДЕЛАТЬ СНИМОК',
      closeCameraBtn: 'ЗАКРЫТЬ КАМЕРУ',
      searchBtn: 'ПОИСК',
      searchingBtn: 'ВЫПОЛНЯЕТСЯ АНАЛИЗ...',
      matchLevel: 'УРОВЕНЬ СОВПАДЕНИЯ',
      inquiryLabel: 'Связанный запрос (необязательно)',
      noInquiryOption: 'Тест без привязки к запросу',
      fieldFullName: 'Ф.И.О.:',
      fieldCodeClass: 'ID / Класс:',
      fieldInstitution: 'Учреждение:',
      statusLabel: 'Статус:',
      methodLabel: 'Метод анализа:',
      lastMatchLabel: 'Последнее совпадение:',
      statusIdle: 'Режим ожидания (Готов)',
      statusCameraActive: 'Камера активна — сделайте снимок кадра',
      statusImageReady: 'Снимок загружен — готов к поиску',
      statusAnalyzing: 'Выполняется многоусловное AI-сравнение...',
      statusFound: 'Найдено совпадение в базе (Демо)',
      statusReviewNeeded: 'Требуется ручная проверка инспектора',
      methodGemini: 'Многоусловное AI-сравнение (Демо)',
      methodExact: 'Точное совпадение файла (Демо)',
      methodFallback: 'Режим демо-симуляции',
      cameraError: 'Доступ к камере отклонён или устройство камеры не найдено.',
      foundBannerTitle: 'Данный профиль найден в базе учебного заведения (Демо)',
      foundBannerDesc:
        'Загруженный или снятый камерой тестовый снимок совпал с профилем учащегося в реестре школы.',
      noMatchBannerTitle: 'Точное совпадение в базе не найдено — показаны ближайшие схожие черты',
      confirmedMatchBadge: 'Найдено в базе · AI-совпадение',
      closestTraitsBadge: 'Совпадение не найдено — ближайшие черты',
      traitsLabel: 'Сходные черты и различия:',
      openInquiryBtn: 'Открыть запрос',
      datasetTitle: 'Коллекция синтетических записей',
      datasetDesc:
        'Демо-профили учащихся, добавленные учебными заведениями (для проверки в любых условиях съёмки):',
      datasetPlaceholder: 'Поиск по имени или коду STD-...',
      decisionTitle: 'Решение уполномоченного сотрудника (ручная проверка)',
      decisionPlaceholder: 'Служебный комментарий по результатам проверки...',
      approveBtn: 'Одобрить для запроса (Демо)',
      flagBtn: 'Направить на доп. проверку',
      noMatchBtn: 'Совпадение не подтверждено',
      historyTitle: 'История последних демо-проверок',
    },
    reports: {
      title: 'Отчёты и аналитика (ДЕМО)',
      subtitle:
        'Статистика по учащимся, запросам, учреждениям и аудиту на основе синтетических данных',
      demoNotice:
        'Все показатели и графики основаны на демонстрационных данных. Реальные персональные данные не используются.',
      exportCsv: 'Экспорт CSV',
      exportJson: 'Экспорт JSON',
      exportPdf: 'Официальный PDF отчёт',
      kpiStudents: 'Демо-профили учащихся',
      kpiInquiries: 'Запросы по инцидентам',
      kpiVerifications: 'Проверки документов',
      kpiInstitutions: 'Демо-учреждения',
      chartInquiries: 'Распределение статусов запросов',
      chartInstitutions: 'Активность по учреждениям',
      chartDocs: 'Статистика проверки документов',
      chartCases: 'Распределение дел (Cases)',
      auditStatsTitle: 'Статистика событий аудита',
      monthlyTitle: 'Помесячная активность (Демо)',
    },
    audit: {
      title: 'Журналы аудита',
      subtitle:
        'Входы в систему, основания просмотра профилей, запросы и изменения прав доступа',
      appendOnly: 'Только добавление (Append-only)',
      exportCsv: 'Экспорт CSV',
      exportJson: 'Экспорт JSON',
      exportPdf: 'Официальный PDF протокол',
      searchPlaceholder: 'Пользователь, ID записи, цель доступа или описание...',
      allEvents: 'Все типы событий',
      empty: 'Записи аудита не найдены',
      colTime: 'Время',
      colEvent: 'Событие',
      colActor: 'Пользователь',
      colRecord: 'Связанная запись',
      colPurpose: 'Цель доступа',
      colDescription: 'Описание',
    },
  },
  en: {
    common: {
      loading: 'Loading...',
      close: 'Close',
      search: 'Search',
      backToHome: 'Return to public site',
      logout: 'Sign out',
      settings: 'System settings',
      demoModeBanner:
        'All student records, inquiries, and images are synthetic demonstration data with no connection to real government databases.',
      roleLabel: 'Role',
      notifications: 'Recent activity',
      noNotifications: 'No new notifications.',
      storageAdapter: 'Storage adapter',
      institution: 'Institution',
    },
    sections: {
      EDU: 'Education Institution Cabinet',
      LE: 'Law Enforcement Cabinet',
      ADMIN: 'Administration & Audit',
      VERIFY: 'Document Verification (OCR)',
    },
    navByPath: {
      '/edu/dashboard': 'School Dashboard',
      '/edu/students': 'Student Registry',
      '/edu/students/new': 'Add Student',
      '/edu/documents': 'Documents Manager',
      '/edu/uploads': 'Upload History',
      '/le/dashboard': 'Officer Dashboard',
      '/le/inquiries/new': 'New Incident Inquiry',
      '/le/inquiries': 'Inquiry History',
      '/le/demo-face-analysis': 'Face Search (AI)',
      '/le/children': 'Children Registry',
      '/le/certificates': 'Birth Certificates',
      '/le/decisions': 'Decisions & Cases',
      '/le/reviews': 'Review Decisions',
      '/dashboard': 'Overview Dashboard',
      '/admin/institutions': 'Institutions',
      '/users': 'Users',
      '/admin/permissions': 'Permissions Matrix',
      '/audit': 'Audit Logs',
      '/reports': 'Reports & Export',
      '/settings': 'System Settings',
      '/admin': 'Admin Center',
      '/verification': 'Verification Requests',
      '/verification/new': 'New Verification',
      '/verification/history': 'Verification History',
      '/documents': 'Document Vault',
      '/cases': 'Case Management',
    },
    publicNav: {
      home: 'Home',
      about: 'About',
      features: 'Capabilities',
      security: 'Security',
      contact: 'Contact',
      login: 'Sign in',
      openCabinet: 'Open Workspace',
    },
    comparison: {
      kicker: 'DEMO MODE · CONDITION-INVARIANT VISUAL COMPARISON',
      title: 'SYNTHETIC IMAGE COMPARISON & REVIEW — DEMO',
      consoleTitle: 'VISUAL COMPARISON CONSOLE (DEMO)',
      consoleSubtitle:
        'Compare cropped, camera-captured, angled, or variable-lighting test images against the synthetic school demo registry',
      leftPanelTitle: 'REGISTRY REFERENCE IMAGE',
      leftPlaceholder: 'Awaiting result from registry...',
      rightPanelTitle: 'QUERY TEST IMAGE',
      rightPlaceholder: 'Upload an image or open camera...',
      uploadBtn: 'UPLOAD IMAGE',
      openCameraBtn: 'OPEN CAMERA',
      capturePhotoBtn: 'CAPTURE PHOTO',
      closeCameraBtn: 'CLOSE CAMERA',
      searchBtn: 'SEARCH',
      searchingBtn: 'ANALYZING...',
      matchLevel: 'SIMILARITY SCORE',
      inquiryLabel: 'Related incident inquiry (optional)',
      noInquiryOption: 'Run demo test without linking inquiry',
      fieldFullName: 'Full name:',
      fieldCodeClass: 'ID / Class:',
      fieldInstitution: 'Institution:',
      statusLabel: 'Status:',
      methodLabel: 'Method:',
      lastMatchLabel: 'Latest match:',
      statusIdle: 'Standby (Ready)',
      statusCameraActive: 'Camera active — capture frame to compare',
      statusImageReady: 'Image loaded — ready to compare',
      statusAnalyzing: 'Running multi-condition AI comparison...',
      statusFound: 'Matching demo record found',
      statusReviewNeeded: 'Manual inspector review required',
      methodGemini: 'Multi-Condition AI Visual Comparison (Demo)',
      methodExact: 'Exact File Signature Match (Demo)',
      methodFallback: 'Deterministic Demo Comparison',
      cameraError: 'Camera permission denied or no camera device detected.',
      foundBannerTitle: 'Person exists in Education Institution registry (Demo)',
      foundBannerDesc:
        'The uploaded or camera-captured test image matched a registered synthetic student profile.',
      noMatchBannerTitle: 'No exact match in registry — closest visual traits ranked below',
      confirmedMatchBadge: 'In Registry · AI Match',
      closestTraitsBadge: 'No Match — Closest Visual Traits',
      traitsLabel: 'Matching traits & differences:',
      openInquiryBtn: 'Open Inquiry',
      datasetTitle: 'Synthetic Test Dataset',
      datasetDesc:
        'Demo student profiles registered by schools (matched across angles, lighting, and crops):',
      datasetPlaceholder: 'Filter by name or STD-... code',
      decisionTitle: 'Authorized Officer Manual Review Decision',
      decisionPlaceholder: 'Official review note for audit trail...',
      approveBtn: 'Approve for Inquiry (Demo)',
      flagBtn: 'Flag for Further Review',
      noMatchBtn: 'Confirm No Match',
      historyTitle: 'Recent Demo Comparison Runs',
    },
    reports: {
      title: 'Reports & Analytics (DEMO)',
      subtitle:
        'Aggregated student, incident inquiry, institution, and audit metrics from synthetic sample records',
      demoNotice:
        'All figures and charts below are based on synthetic demonstration records. No real child or government data is used.',
      exportCsv: 'Export CSV',
      exportJson: 'Export JSON',
      exportPdf: 'Official PDF Report',
      kpiStudents: 'Demo Student Profiles',
      kpiInquiries: 'Incident Inquiries',
      kpiVerifications: 'Document Verifications',
      kpiInstitutions: 'Demo Institutions',
      chartInquiries: 'Inquiry Status Breakdown',
      chartInstitutions: 'Activity by Institution',
      chartDocs: 'Document Review Status',
      chartCases: 'Case Distribution',
      auditStatsTitle: 'Audit Event Breakdown',
      monthlyTitle: 'Monthly Activity Summary (Demo)',
    },
    audit: {
      title: 'Audit Logs',
      subtitle:
        'Sign-ins, student profile access justifications, inquiries, and permission changes',
      appendOnly: 'Append-only log',
      exportCsv: 'Export CSV',
      exportJson: 'Export JSON',
      exportPdf: 'Official PDF Protocol',
      searchPlaceholder: 'Actor, record ID, access purpose, or description...',
      allEvents: 'All event types',
      empty: 'No audit entries matched',
      colTime: 'Timestamp',
      colEvent: 'Event Type',
      colActor: 'Actor',
      colRecord: 'Related Record',
      colPurpose: 'Access Purpose',
      colDescription: 'Description',
    },
  },
};
