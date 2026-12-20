import React, { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  Building2,
  ChevronRight,
  ClipboardCheck,
  FileCheck2,
  FileSpreadsheet,
  FolderKanban,
  Gavel,
  GraduationCap,
  History,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  ScanFace,
  Search,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo.tsx';
import { PWAInstallButton } from './PWAInstallButton.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { LANG_LABELS, type AppLang } from '../lib/i18n.ts';
import { ROLE_LABELS_UZ, type UserRole } from '../types.ts';

interface AppShellProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  globalSearch: string;
  onGlobalSearchChange: (q: string) => void;
  recentNotifications: Array<{ id: string; text: string; time: string }>;
  children: React.ReactNode;
}

interface NavItem {
  label: string;
  path: string;
  icon: React.ReactNode;
  roles: UserRole[];
  section: 'EDU' | 'LE' | 'VERIFY' | 'ADMIN';
}

const SECTION_LABELS: Record<NavItem['section'], string> = {
  EDU: 'Taʼlim muassasasi kabineti',
  LE: 'Huquq-tartibot kabineti',
  ADMIN: 'Boşqaruv va audit',
  VERIFY: 'Hujjat tekşiruvi (OCR)',
};

const SIDEBAR_ITEMS: NavItem[] = [
  // Education Cabinet
  {
    label: 'Maktab boşqaruv paneli',
    path: '/edu/dashboard',
    icon: <GraduationCap className="w-4 h-4" />,
    roles: ['EDUCATION_ADMIN', 'SUPER_ADMIN'],
    section: 'EDU',
  },
  {
    label: 'Öquvçilar röyxati',
    path: '/edu/students',
    icon: <Users className="w-4 h-4" />,
    roles: ['EDUCATION_ADMIN', 'SUPER_ADMIN'],
    section: 'EDU',
  },
  {
    label: 'Öquvçi qöşiş',
    path: '/edu/students/new',
    icon: <UserPlus className="w-4 h-4" />,
    roles: ['EDUCATION_ADMIN', 'SUPER_ADMIN'],
    section: 'EDU',
  },
  {
    label: 'Hujjatlar boşqaruvi',
    path: '/edu/documents',
    icon: <FileCheck2 className="w-4 h-4" />,
    roles: ['EDUCATION_ADMIN'],
    section: 'EDU',
  },
  {
    label: 'Yuklaş tarixi',
    path: '/edu/uploads',
    icon: <Upload className="w-4 h-4" />,
    roles: ['EDUCATION_ADMIN', 'SUPER_ADMIN'],
    section: 'EDU',
  },

  // Law Enforcement Cabinet (Separated Officer Modules)
  {
    label: 'Boşqaruv paneli',
    path: '/le/dashboard',
    icon: <ShieldAlert className="w-4 h-4" />,
    roles: ['LAW_ENFORCEMENT', 'SUPER_ADMIN'],
    section: 'LE',
  },
  {
    label: 'Yuz orqali qidiriş (AI)',
    path: '/le/demo-face-analysis',
    icon: <ScanFace className="w-4 h-4" />,
    roles: ['LAW_ENFORCEMENT', 'SUPER_ADMIN'],
    section: 'LE',
  },
  {
    label: 'Bolalar bazasi',
    path: '/le/children',
    icon: <Users className="w-4 h-4" />,
    roles: ['SUPER_ADMIN'],
    section: 'LE',
  },
  {
    label: 'Tuğilganlik guvohnomalari',
    path: '/le/certificates',
    icon: <FileCheck2 className="w-4 h-4" />,
    roles: ['SUPER_ADMIN'],
    section: 'LE',
  },
  {
    label: 'Qarorlar va işlar',
    path: '/le/decisions',
    icon: <Gavel className="w-4 h-4" />,
    roles: ['LAW_ENFORCEMENT', 'SUPER_ADMIN'],
    section: 'LE',
  },
  {
    label: 'Hodisalar tarixi',
    path: '/le/inquiries',
    icon: <FolderKanban className="w-4 h-4" />,
    roles: ['LAW_ENFORCEMENT', 'SUPER_ADMIN', 'AUDITOR'],
    section: 'LE',
  },
  {
    label: 'Yangi hodisa sörovi',
    path: '/le/inquiries/new',
    icon: <PlusCircle className="w-4 h-4" />,
    roles: ['LAW_ENFORCEMENT', 'SUPER_ADMIN'],
    section: 'LE',
  },
  {
    label: 'Körib çiqiş natijalari',
    path: '/le/reviews',
    icon: <ClipboardCheck className="w-4 h-4" />,
    roles: ['LAW_ENFORCEMENT', 'SUPER_ADMIN', 'AUDITOR'],
    section: 'LE',
  },

  // Administration & Audit
  {
    label: 'Umumiy boşqaruv paneli',
    path: '/dashboard',
    icon: <LayoutDashboard className="w-4 h-4" />,
    roles: ['SUPER_ADMIN', 'AUDITOR', 'OFFICER'],
    section: 'ADMIN',
  },
  {
    label: 'Muassasalar boşqaruvi',
    path: '/admin/institutions',
    icon: <Building2 className="w-4 h-4" />,
    roles: ['SUPER_ADMIN'],
    section: 'ADMIN',
  },
  {
    label: 'Foydalanuvçilar',
    path: '/users',
    icon: <Users className="w-4 h-4" />,
    roles: ['SUPER_ADMIN'],
    section: 'ADMIN',
  },
  {
    label: 'Ruxsatlar matritsasi',
    path: '/admin/permissions',
    icon: <KeyRound className="w-4 h-4" />,
    roles: ['SUPER_ADMIN'],
    section: 'ADMIN',
  },
  {
    label: 'Audit jurnallari',
    path: '/audit',
    icon: <Activity className="w-4 h-4" />,
    roles: ['SUPER_ADMIN', 'AUDITOR'],
    section: 'ADMIN',
  },
  {
    label: 'Hisobotlar va eksport',
    path: '/reports',
    icon: <BarChart3 className="w-4 h-4" />,
    roles: ['EDUCATION_ADMIN', 'LAW_ENFORCEMENT', 'SUPER_ADMIN', 'AUDITOR', 'OFFICER'],
    section: 'ADMIN',
  },
  {
    label: 'Tizim sozlamalari',
    path: '/settings',
    icon: <Settings className="w-4 h-4" />,
    roles: ['SUPER_ADMIN'],
    section: 'ADMIN',
  },
  {
    label: 'Maʼmuriyat markazi',
    path: '/admin',
    icon: <Shield className="w-4 h-4" />,
    roles: ['SUPER_ADMIN'],
    section: 'ADMIN',
  },

  // Document Verification & OCR Workflow
  {
    label: 'Tasdiqlaş sörovlari',
    path: '/verification',
    icon: <ShieldCheck className="w-4 h-4" />,
    roles: ['SUPER_ADMIN', 'OFFICER', 'AUDITOR'],
    section: 'VERIFY',
  },
  {
    label: 'Yangi hujjat tasdiqlaş',
    path: '/verification/new',
    icon: <FileSpreadsheet className="w-4 h-4" />,
    roles: ['SUPER_ADMIN', 'OFFICER'],
    section: 'VERIFY',
  },
  {
    label: 'Tasdiqlaş tarixi',
    path: '/verification/history',
    icon: <History className="w-4 h-4" />,
    roles: ['SUPER_ADMIN', 'OFFICER', 'AUDITOR'],
    section: 'VERIFY',
  },
  {
    label: 'Hujjatlar ombori',
    path: '/documents',
    icon: <FileCheck2 className="w-4 h-4" />,
    roles: ['SUPER_ADMIN', 'OFFICER', 'AUDITOR'],
    section: 'VERIFY',
  },
  {
    label: 'Işlar boşqaruvi',
    path: '/cases',
    icon: <FolderKanban className="w-4 h-4" />,
    roles: ['SUPER_ADMIN', 'OFFICER', 'AUDITOR'],
    section: 'VERIFY',
  },
];

function getDefaultHome(role?: UserRole): string {
  if (role === 'EDUCATION_ADMIN') return '/edu/dashboard';
  if (role === 'LAW_ENFORCEMENT') return '/le/dashboard';
  return '/dashboard';
}

function getBreadcrumbs(path: string, role?: UserRole): Array<{ label: string; path: string }> {
  const homePath = getDefaultHome(role);
  const crumbs: Array<{ label: string; path: string }> = [
    { label: 'QALQON KIDS', path: homePath },
  ];

  if (path === '/dashboard') {
    crumbs.push({ label: 'Boşqaruv paneli', path: '/dashboard' });
  } else if (path === '/edu/dashboard') {
    crumbs.push({ label: 'Taʼlim muassasasi paneli', path: '/edu/dashboard' });
  } else if (path === '/edu/students') {
    crumbs.push({ label: 'Taʼlim kabineti', path: '/edu/dashboard' });
    crumbs.push({ label: 'Öquvçilar röyxati', path: '/edu/students' });
  } else if (path === '/edu/students/new') {
    crumbs.push({ label: 'Öquvçilar', path: '/edu/students' });
    crumbs.push({ label: 'Öquvçi qöşiş', path: '/edu/students/new' });
  } else if (path.startsWith('/edu/students/')) {
    crumbs.push({ label: 'Öquvçilar', path: '/edu/students' });
    crumbs.push({ label: 'Öquvçi profili', path });
  } else if (path === '/edu/documents') {
    crumbs.push({ label: 'Taʼlim kabineti', path: '/edu/dashboard' });
    crumbs.push({ label: 'Hujjatlar boşqaruvi', path: '/edu/documents' });
  } else if (path === '/edu/uploads') {
    crumbs.push({ label: 'Taʼlim kabineti', path: '/edu/dashboard' });
    crumbs.push({ label: 'Yuklaş tarixi', path: '/edu/uploads' });
  } else if (path === '/le/dashboard') {
    crumbs.push({ label: 'Huquq-tartibot paneli', path: '/le/dashboard' });
  } else if (path === '/le/inquiries') {
    crumbs.push({ label: 'Huquq-tartibot', path: '/le/dashboard' });
    crumbs.push({ label: 'Hodisalar tarixi', path: '/le/inquiries' });
  } else if (path === '/le/inquiries/new') {
    crumbs.push({ label: 'Hodisalar', path: '/le/inquiries' });
    crumbs.push({ label: 'Yangi hodisa sörovi', path: '/le/inquiries/new' });
  } else if (path.startsWith('/le/inquiries/')) {
    crumbs.push({ label: 'Hodisalar', path: '/le/inquiries' });
    crumbs.push({ label: 'Sörov tafsilotlari', path });
  } else if (path === '/le/demo-face-analysis') {
    crumbs.push({ label: 'Huquq-tartibot', path: '/le/dashboard' });
    crumbs.push({ label: 'Yuz orqali qidiriş (AI)', path });
  } else if (path === '/le/children') {
    crumbs.push({ label: 'Huquq-tartibot', path: '/le/dashboard' });
    crumbs.push({ label: 'Bolalar bazasi', path });
  } else if (path === '/le/certificates') {
    crumbs.push({ label: 'Huquq-tartibot', path: '/le/dashboard' });
    crumbs.push({ label: 'Tuğilganlik guvohnomalari', path });
  } else if (path === '/le/decisions') {
    crumbs.push({ label: 'Huquq-tartibot', path: '/le/dashboard' });
    crumbs.push({ label: 'Qarorlar va işlar', path });
  } else if (path === '/le/reviews') {
    crumbs.push({ label: 'Huquq-tartibot', path: '/le/dashboard' });
    crumbs.push({ label: 'Körib çiqiş natijalari', path });
  } else if (path === '/admin/institutions') {
    crumbs.push({ label: 'Maʼmuriyat', path: '/admin' });
    crumbs.push({ label: 'Muassasalar', path });
  } else if (path === '/admin/permissions') {
    crumbs.push({ label: 'Maʼmuriyat', path: '/admin' });
    crumbs.push({ label: 'Ruxsatlar matritsasi', path });
  } else if (path === '/verification') {
    crumbs.push({ label: 'Tasdiqlaş sörovlari', path: '/verification' });
  } else if (path === '/verification/new') {
    crumbs.push({ label: 'Tasdiqlaş', path: '/verification' });
    crumbs.push({ label: 'Yangi sörov', path: '/verification/new' });
  } else if (path === '/verification/history') {
    crumbs.push({ label: 'Tasdiqlaş', path: '/verification' });
    crumbs.push({ label: 'Tarix', path: '/verification/history' });
  } else if (path.startsWith('/verification/')) {
    crumbs.push({ label: 'Tasdiqlaş', path: '/verification' });
    crumbs.push({ label: 'Sörov tafsilotlari', path });
  } else if (path === '/documents') {
    crumbs.push({ label: 'Hujjatlar ombori', path: '/documents' });
  } else if (path === '/cases') {
    crumbs.push({ label: 'Işlar boşqaruvi', path: '/cases' });
  } else if (path.startsWith('/cases/')) {
    crumbs.push({ label: 'Işlar', path: '/cases' });
    crumbs.push({ label: 'Iş tafsilotlari', path });
  } else if (path === '/reports') {
    crumbs.push({ label: 'Hisobotlar va tahlil', path: '/reports' });
  } else if (path === '/audit') {
    crumbs.push({ label: 'Audit jurnallari', path: '/audit' });
  } else if (path === '/users') {
    crumbs.push({ label: 'Foydalanuvçilar', path: '/users' });
  } else if (path === '/settings') {
    crumbs.push({ label: 'Sozlamalar', path: '/settings' });
  } else if (path === '/admin') {
    crumbs.push({ label: 'Maʼmuriyat', path: '/admin' });
  }
  return crumbs;
}

export const AppShell: React.FC<AppShellProps> = ({
  currentPath,
  onNavigate,
  globalSearch,
  onGlobalSearchChange,
  recentNotifications,
  children,
}) => {
  const { session, logout } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const user = session?.user;
  const visibleSections = useMemo(() => {
    if (!user) return [];
    const order: NavItem['section'][] =
      user.role === 'EDUCATION_ADMIN'
        ? ['EDU', 'ADMIN']
        : user.role === 'LAW_ENFORCEMENT'
          ? ['LE', 'ADMIN']
          : ['ADMIN', 'EDU', 'LE', 'VERIFY'];

    return order
      .map((sec) => ({
        section: sec,
        label: t.sections[sec] || SECTION_LABELS[sec],
        items: SIDEBAR_ITEMS.filter((item) => item.section === sec && item.roles.includes(user.role)).map((item) => ({
          ...item,
          label: t.navByPath[item.path] || item.label,
        })),
      }))
      .filter((group) => group.items.length > 0);
  }, [user, t]);

  const breadcrumbs = useMemo(() => getBreadcrumbs(currentPath, user?.role), [currentPath, user?.role]);

  const handleNav = (path: string) => {
    setSidebarOpen(false);
    onNavigate(path);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (user?.role === 'EDUCATION_ADMIN') {
      if (!currentPath.startsWith('/edu/students')) onNavigate('/edu/students');
      return;
    }
    if (user?.role === 'LAW_ENFORCEMENT') {
      if (!currentPath.startsWith('/le/inquiries')) onNavigate('/le/inquiries');
      return;
    }
    if (
      !currentPath.startsWith('/verification') &&
      !currentPath.startsWith('/documents') &&
      !currentPath.startsWith('/cases') &&
      !currentPath.startsWith('/edu/') &&
      !currentPath.startsWith('/le/')
    ) {
      onNavigate('/verification');
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F6F9FD] text-[#172B45]">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#102C50]/40 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Institutional Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#102C50] text-white flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#1E4474] shrink-0">
          <button
            type="button"
            onClick={() => handleNav(getDefaultHome(user?.role))}
            className="focus:outline-none cursor-pointer"
          >
            <BrandLogo variant="dark" size="sm" />
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-md text-[#C7D9F0] hover:text-white"
            aria-label="Yopiş"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Işçi menyu">
          {visibleSections.map((group) => (
            <div key={group.section}>
              <div className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#8EB0D9]">
                {group.label}
              </div>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const active =
                    currentPath === item.path ||
                    (item.path === '/edu/students' &&
                      currentPath.startsWith('/edu/students/') &&
                      currentPath !== '/edu/students/new') ||
                    (item.path === '/le/inquiries' &&
                      currentPath.startsWith('/le/inquiries/') &&
                      currentPath !== '/le/inquiries/new') ||
                    (item.path === '/verification' &&
                      currentPath.startsWith('/verification/') &&
                      currentPath !== '/verification/new' &&
                      currentPath !== '/verification/history') ||
                    (item.path === '/cases' && currentPath.startsWith('/cases/'));

                  return (
                    <button
                      key={item.path}
                      type="button"
                      onClick={() => handleNav(item.path)}
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs sm:text-[13px] font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#2878C7] text-white'
                          : 'text-[#C7D9F0] hover:bg-[#1A3F6E] hover:text-white'
                      }`}
                    >
                      <span className="shrink-0">{item.icon}</span>
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-[#1E4474] text-xs text-[#9BB9DF] space-y-2">
          {user?.institutionName && (
            <div className="text-[11px] text-[#C7D9F0] leading-snug bg-[#163864] rounded-lg px-2.5 py-2">
              <span className="block text-[10px] uppercase tracking-wide text-[#8EB0D9]">
                {t.common.institution}
              </span>
              <span className="font-medium text-white line-clamp-2">{user.institutionName}</span>
            </div>
          )}
          <div className="flex items-center justify-between">
            <span>{t.common.storageAdapter}:</span>
            <span className="font-medium text-white">
              {session?.mode === 'DEMO' ? 'Demo DB' : 'Cloud Firestore'}
            </span>
          </div>
          <PWAInstallButton variant="dark" className="w-full" />
          <button
            type="button"
            onClick={() => handleNav('/')}
            className="w-full text-left text-[#C7D9F0] hover:text-white underline underline-offset-4 cursor-pointer"
          >
            {t.common.backToHome}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#DCE7F3] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#123B70] hover:bg-[#EAF2FA]"
              aria-label="Menyu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <nav className="flex items-center gap-1.5 text-xs sm:text-sm text-[#4A607A] min-w-0" aria-label="Breadcrumb">
              {breadcrumbs.map((crumb, index) => (
                <React.Fragment key={`${index}:${crumb.path}`}>
                  {index > 0 && <ChevronRight className="w-3.5 h-3.5 shrink-0 text-[#9BB0C7]" />}
                  <button
                    type="button"
                    onClick={() => handleNav(crumb.path)}
                    className={`truncate cursor-pointer ${
                      index === breadcrumbs.length - 1
                        ? 'font-semibold text-[#123B70]'
                        : 'hover:text-[#123B70]'
                    }`}
                  >
                    {crumb.label}
                  </button>
                </React.Fragment>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <form onSubmit={handleSearchSubmit} className="hidden md:block relative">
              <Search className="w-4 h-4 text-[#6B829E] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => onGlobalSearchChange(e.target.value)}
                placeholder={
                  user?.role === 'EDUCATION_ADMIN'
                    ? 'Öquvçi ID yoki F.I.Ş. qidiriş...'
                    : user?.role === 'LAW_ENFORCEMENT'
                      ? 'Sörov yoki ruxsatnoma qidiriş...'
                      : 'Kod, F.I.Ş. yoki hujjat qidiriş...'
                }
                className="w-60 lg:w-72 pl-9 pr-3 py-1.5 text-sm bg-[#F6F9FD] border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7] focus:bg-white transition-colors"
              />
            </form>

            <div className="hidden sm:block">
              <PWAInstallButton variant="compact" />
            </div>

            {/* Language Switcher (UZ / RU / EN) */}
            <div
              className="inline-flex items-center p-0.5 rounded-lg bg-[#F1F5FA] border border-[#DCE7F3]"
              role="group"
              aria-label="Til tanlovi"
            >
              {(['uz', 'ru', 'en'] as AppLang[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`px-2 py-1 text-[11px] font-bold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    lang === code
                      ? 'bg-[#123B70] text-white'
                      : 'text-[#4A607A] hover:text-[#123B70]'
                  }`}
                >
                  {LANG_LABELS[code]}
                </button>
              ))}
            </div>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((p) => !p);
                  setProfileOpen(false);
                }}
                className="relative p-2 rounded-lg border border-[#DCE7F3] text-[#4A607A] hover:text-[#123B70] hover:bg-[#F6F9FD] cursor-pointer"
                aria-label={t.common.notifications}
              >
                <Bell className="w-4 h-4" />
                {recentNotifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#2878C7] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                    {Math.min(9, recentNotifications.length)}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-[#DCE7F3] rounded-xl shadow-lg p-3 z-50">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#EAF2FA]">
                    <span className="text-xs font-semibold text-[#123B70]">
                      {t.common.notifications}
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-[#4A607A] hover:text-[#123B70]"
                    >
                      {t.common.close}
                    </button>
                  </div>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {recentNotifications.length === 0 ? (
                      <p className="text-xs text-[#4A607A] py-3 text-center">
                        {t.common.noNotifications}
                      </p>
                    ) : (
                      recentNotifications.slice(0, 5).map((n) => (
                        <div key={n.id} className="p-2 rounded-lg bg-[#F6F9FD] text-xs">
                          <p className="text-[#172B45] leading-snug">{n.text}</p>
                          <span className="text-[11px] text-[#6B829E] font-mono-tabular mt-1 block">
                            {new Date(n.time).toLocaleString('uz-UZ')}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((p) => !p);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-lg border border-[#DCE7F3] hover:bg-[#F6F9FD] transition-colors cursor-pointer"
              >
                <div className="w-7 h-7 rounded-md bg-[#123B70] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                  {user?.fullName?.slice(0, 2).toUpperCase() || 'QK'}
                </div>
                <div className="hidden sm:block text-left">
                  <div className="text-xs font-semibold text-[#172B45] max-w-[140px] truncate">
                    {user?.fullName}
                  </div>
                  <div className="text-[11px] text-[#4A607A]">
                    {user ? ROLE_LABELS_UZ[user.role] : ''}
                  </div>
                </div>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white border border-[#DCE7F3] rounded-xl shadow-lg p-3 z-50">
                  <div className="pb-2.5 mb-2.5 border-b border-[#EAF2FA]">
                    <p className="text-sm font-semibold text-[#123B70] truncate">{user?.fullName}</p>
                    <p className="text-xs text-[#4A607A] truncate">{user?.email}</p>
                    <p className="text-xs text-[#2878C7] mt-1 font-medium">
                      {user ? ROLE_LABELS_UZ[user.role] : ''}
                    </p>
                  </div>
                  {user?.role === 'SUPER_ADMIN' && (
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        handleNav('/settings');
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-2 text-xs font-medium text-[#172B45] hover:bg-[#F6F9FD] rounded-lg cursor-pointer"
                    >
                      <Settings className="w-4 h-4 text-[#4A607A]" />
                      {t.common.settings}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      void logout().then(() => onNavigate('/login'));
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 text-xs font-medium text-[#B53232] hover:bg-[#FDECEC] rounded-lg cursor-pointer mt-1"
                  >
                    <LogOut className="w-4 h-4" />
                    {t.common.logout}
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Demo Mode Transparency Banner */}
        {session?.mode === 'DEMO' && (
          <div className="bg-[#EAF2FA] border-b border-[#D5E2F0] px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#123B70]">
            <span>
              <strong>DEMO:</strong> {t.common.demoModeBanner}
            </span>
            <span className="font-mono-tabular text-[#4A607A]">
              {t.common.roleLabel}: {user ? ROLE_LABELS_UZ[user.role] : ''}
            </span>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};
