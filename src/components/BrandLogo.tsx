import React from 'react';

interface BrandLogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'light',
  size = 'md',
  showWordmark = true,
}) => {
  const boxClass =
    size === 'sm' ? 'w-8 h-8 rounded-lg' : size === 'lg' ? 'w-12 h-12 rounded-xl' : 'w-9 h-9 rounded-lg';
  const textColor = variant === 'dark' ? 'text-white' : 'text-[#123B70]';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <span
        className={`${boxClass} bg-[#020617] border border-[#1E3A5F]/60 flex items-center justify-center overflow-hidden shrink-0`}
      >
        <img
          src="/assets/aistudio/image_441cb036.png"
          alt="QALQON KIDS logotipi"
          className="w-full h-full object-contain scale-110"
        />
      </span>
      {showWordmark && (
        <span
          className={`font-bold tracking-tight ${
            size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-lg'
          } ${textColor} whitespace-nowrap shrink-0`}
        >
          QALQON KIDS
        </span>
      )}
    </span>
  );
};
