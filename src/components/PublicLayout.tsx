import React from 'react';
import { ArrowRight, Shield } from 'lucide-react';
import { BrandLogo } from './BrandLogo.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { LANG_LABELS, type AppLang } from '../lib/i18n.ts';

interface PublicLayoutProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  children: React.ReactNode;
}

export const PublicLayout: React.FC<PublicLayoutProps> = ({
  onNavigate,
  children,
}) => {
  const { session } = useAuth();
  const { lang, setLang, t } = useLanguage();

  const handleLink = (path: string) => {
    onNavigate(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F9FD] text-[#172B45]">
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#DCE7F3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => handleLink('/')}
            className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2878C7] rounded-lg py-1 cursor-pointer"
            aria-label="QALQON KIDS boş sahifa"
          >
            <BrandLogo variant="light" size="md" />
          </button>

          <div className="flex items-center gap-3 shrink-0">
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

            {session && (
              <button
                type="button"
                onClick={() => handleLink('/le/dashboard')}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#123B70] hover:bg-[#0D2C54] text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{t.publicNav.openCabinet}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col">{children}</main>

      <footer className="bg-[#123B70] text-white border-t border-[#1E4E8C]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#C7D9F0]">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#60A5FA] shrink-0" />
            <span>© 2026 QALQON KIDS — Içki işlar xodimlari uçun yopiq tizim (Demo).</span>
          </div>
          <button
            type="button"
            onClick={() => handleLink('/contact')}
            className="text-[#C7D9F0] hover:text-white underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0"
          >
            {t.publicNav.contact}
          </button>
        </div>
      </footer>
    </div>
  );
};
