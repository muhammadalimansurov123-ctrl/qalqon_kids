import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';

interface PWAInstallButtonProps {
  variant?: 'light' | 'dark' | 'compact';
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'light',
  className = '',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const baseStyle =
    variant === 'dark'
      ? 'bg-[#1B4272] hover:bg-[#24538C] text-white border border-[#2D5E98]'
      : variant === 'compact'
        ? 'bg-[#EAF2FA] hover:bg-[#DCE9F7] text-[#123B70] border border-[#BFD6EE]'
        : 'bg-[#123B70] hover:bg-[#0D2C54] text-white border border-[#123B70]';

  const handleClick = () => {
    if (isInstallable) {
      void install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${baseStyle} ${className}`}
        title="Ilovani telefon yoki kompyuterga örnatiş"
      >
        {isIOS ? <Smartphone className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
        <span>Örnatiş</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 bg-[#0B1E38]/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md bg-white rounded-2xl border border-[#DCE7F3] shadow-xl p-6 space-y-4 text-[#172B45]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[#102C50]">
                  QALQON KIDS ilovasini örnatiş
                </h3>
                <p className="text-xs text-[#4A607A] mt-0.5">
                  Saytni telefon yoki kompyuter ekraniga alohida ilova sifatida joylaştiring.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1 rounded-lg text-[#4A607A] hover:bg-[#F1F5FA] cursor-pointer"
                aria-label="Yopiş"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <div className="space-y-2 text-xs leading-relaxed text-[#355378] bg-[#F6F9FD] border border-[#DCE7F3] rounded-xl p-4">
                <p className="font-semibold text-[#102C50]">iPhone / iPad (Safari):</p>
                <p>
                  1. Brauzerning pastki qismidagi <strong>Ulaşiş (Share)</strong> tugmasini bosing.
                </p>
                <p>
                  2. Menyudan <strong>«Böş ekranga qöşiş» (Add to Home Screen)</strong> bandini
                  tanlang.
                </p>
                <p>
                  3. Yuqoridagi <strong>«Qöşiş» (Add)</strong> tugmasini bosing.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 text-xs leading-relaxed text-[#355378] bg-[#F6F9FD] border border-[#DCE7F3] rounded-xl p-4">
                <p>
                  <strong>Android (Chrome):</strong> Yuqori öng burçakdagi{' '}
                  <strong>⋮ (Menyu)</strong> tugmasini bosing va{' '}
                  <strong>«Ilovani örnatiş»</strong> yoki <strong>«Böş ekranga qöşiş»</strong> ni
                  tanlang.
                </p>
                <p>
                  <strong>Kompyuter (Chrome / Edge):</strong> Manzil satrining öng tomonidagi{' '}
                  <strong>Örnatiş belgisi</strong>ni bosing va tasdiqlang.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 px-4 rounded-xl bg-[#123B70] hover:bg-[#0D2C54] text-white text-xs font-semibold cursor-pointer"
            >
              Tuşunarli
            </button>
          </div>
        </div>
      )}
    </>
  );
};
