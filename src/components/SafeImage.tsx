import React, { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { fetchProtectedBlob } from '../lib/api.ts';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = '',
  fallbackTitle = 'QALQON KIDS',
}) => {
  const { session } = useAuth();
  const [resolvedSrc, setResolvedSrc] = useState<string>(src);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);

    if (!src) {
      setFailed(true);
      return;
    }

    // Protected backend image endpoints require Bearer auth header
    if (src.startsWith('/api/')) {
      if (!session?.token) {
        setFailed(true);
        return;
      }

      let active = true;
      let createdUrl: string | null = null;

      void fetchProtectedBlob(src, session.token)
        .then(({ blob }) => {
          if (!active) return;
          createdUrl = URL.createObjectURL(blob);
          setResolvedSrc(createdUrl);
          setFailed(false);
        })
        .catch(() => {
          if (active) setFailed(true);
        });

      return () => {
        active = false;
        if (createdUrl) {
          URL.revokeObjectURL(createdUrl);
        }
      };
    }

    setResolvedSrc(src);
  }, [src, session?.token]);

  if (failed || !resolvedSrc) {
    const cleanAlt = alt.replace(/\([^)]*\)/g, '').trim();
    const initials = cleanAlt
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('');
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#EAF2FA] to-[#D5E5F6] text-[#123B70] select-none ${className}`}
        role="img"
        aria-label={alt}
        title={fallbackTitle}
      >
        {initials ? (
          <span className="font-bold tracking-tight text-[#123B70] text-sm">{initials}</span>
        ) : (
          <ShieldCheck className="w-5 h-5 text-[#2878C7]" />
        )}
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
