import React, { useState } from 'react';
import { ArrowRight, Eye, EyeOff, Lock, ShieldCheck, User } from 'lucide-react';
import loginShieldClean from '../../assets/images/login_shield_clean_1797786208961.jpg';
import { BrandLogo } from '../../components/BrandLogo.tsx';
import { PWAInstallButton } from '../../components/PWAInstallButton.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { LANG_LABELS, type AppLang } from '../../lib/i18n.ts';

interface LoginPageProps {
  onNavigate: (path: string) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onNavigate }) => {
  const { loginWithCredentials } = useAuth();
  const { lang, setLang } = useLanguage();
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedLogin = login.trim();
    if (!cleanedLogin || !password) {
      setError('Login va parolni kiriting.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await loginWithCredentials(cleanedLogin, password);
      onNavigate('/le/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login yoki parol notöğri.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-2 bg-white">
      {/* Left Half: Full-bleed cleaned 3D shield visual (no badge overlay) */}
      <div className="relative min-h-[300px] lg:min-h-screen w-full bg-[#EAF2FA] overflow-hidden">
        <img
          src={loginShieldClean}
          alt="QALQON KIDS raqamli himoya qalqoni"
          className="w-full h-full object-cover object-center block"
        />
      </div>

      {/* Right Half: Clean Login + Password Entry */}
      <div className="relative flex flex-col justify-between min-h-[calc(100vh-300px)] lg:min-h-screen px-6 sm:px-12 lg:px-16 py-8 bg-white">
        <div className="flex items-center justify-between gap-3">
          <BrandLogo variant="light" size="md" />
          <div className="flex items-center gap-2">
            <PWAInstallButton variant="compact" />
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
          </div>
        </div>

        <div className="w-full max-w-md mx-auto py-10 space-y-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-[#102C50]">Kiriş</h1>
            <p className="text-sm text-[#4A607A] mt-1.5 leading-relaxed">
              Içki işlar xodimi uçun yopiq tizim. Davom etiş uçun şaxsiy login va
              parolingizni kiriting.
            </p>
          </div>

          {error && (
            <div className="p-3.5 rounded-lg bg-[#FDECEC] border border-[#F5C0C0] text-sm text-[#B53232]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="officer-login"
                className="block text-xs font-semibold text-[#123B70] mb-1.5"
              >
                Login
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#6B829E] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="officer-login"
                  type="text"
                  autoComplete="username"
                  autoFocus
                  required
                  value={login}
                  onChange={(e) => setLogin(e.target.value)}
                  placeholder="Masalan: police@qalqon.demo"
                  className="w-full pl-10 pr-4 py-3 text-sm border border-[#BFD6EE] bg-[#F6F9FD] rounded-xl focus:outline-none focus:border-[#2878C7] focus:bg-white transition-colors"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="officer-password"
                className="block text-xs font-semibold text-[#123B70] mb-1.5"
              >
                Parol
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#6B829E] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="officer-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Parolni kiriting"
                  className="w-full pl-10 pr-11 py-3 text-sm border border-[#BFD6EE] bg-[#F6F9FD] rounded-xl focus:outline-none focus:border-[#2878C7] focus:bg-white transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label={showPassword ? 'Parolni yaşiriş' : 'Parolni körsatiş'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#6B829E] hover:text-[#123B70] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 bg-[#123B70] hover:bg-[#0D2C54] disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              <Lock className="w-4 h-4" />
              <span>{loading ? 'Tekşirilmoqda...' : 'Kiriş'}</span>
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          <div className="pt-4 border-t border-[#EAF2FA] flex flex-wrap items-center justify-between gap-3 text-xs text-[#4A607A]">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#16A37A] shrink-0" />
              <span>
                Demo:{' '}
                <code className="font-mono-tabular font-semibold text-[#123B70]">
                  police@qalqon.demo
                </code>
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setLogin('police@qalqon.demo');
                setPassword('QalqonDemo2026!');
                setError(null);
              }}
              className="text-[#2878C7] hover:underline font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              Demo maʼlumotlarni töldiriş
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 text-xs text-[#6B829E]">
          <span>© 2026 QALQON KIDS (Demo)</span>
          <button
            type="button"
            onClick={() => onNavigate('/contact')}
            className="text-[#4A607A] hover:text-[#123B70] underline underline-offset-4 cursor-pointer"
          >
            Aloqa
          </button>
        </div>
      </div>
    </div>
  );
};
