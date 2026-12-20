import React, { useEffect, useState } from 'react';
import { FileCheck2, Printer, Search } from 'lucide-react';
import {
  BirthCertificateCard,
  BirthCertificateModal,
} from '../../components/BirthCertificateCard.tsx';
import { SafeImage } from '../../components/SafeImage.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import type { BirthCertificateRecord } from '../../types.ts';

interface CertificateEntry {
  studentId: string;
  studentCode: string;
  fullName: string;
  className: string;
  institutionName: string;
  photoUrl?: string;
  guardianContact: string;
  birthCertificate: BirthCertificateRecord;
}

export const LeCertificatesPage: React.FC = () => {
  const { session } = useAuth();
  const [items, setItems] = useState<CertificateEntry[]>([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<CertificateEntry | null>(null);
  const [modalItem, setModalItem] = useState<CertificateEntry | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!session?.token) return;
    setLoading(true);
    void apiRequest<{ items: CertificateEntry[] }>(
      `/api/le/certificates?q=${encodeURIComponent(search.trim())}`,
      { token: session.token },
    )
      .then((res) => {
        setItems(res.items);
        setSelected((prev) =>
          prev && res.items.some((x) => x.studentId === prev.studentId)
            ? prev
            : res.items[0] || null,
        );
      })
      .finally(() => setLoading(false));
  }, [session?.token, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#102C50] flex items-center gap-2.5">
            <FileCheck2 className="w-6 h-6 text-[#16A37A]" />
            <span>Tug‘ilganlik guvohnomalari (Demo)</span>
          </h1>
          <p className="text-sm text-[#4A607A] mt-0.5">
            Har bir yozuvga biriktirilgan sun’iy FHDYo guvohnomalari reyestri va chop etish moduli.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#6B829E] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Seriya, F.I.Sh., tug‘ilgan joy..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left List */}
        <div className="lg:col-span-5 bg-white border border-[#DCE7F3] rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-[#EAF2FA] text-xs font-bold text-[#123B70]">
            Guvohnomalar ro‘yxati ({items.length})
          </div>
          {loading ? (
            <div className="p-8 text-center text-xs text-[#4A607A]">Yuklanmoqda...</div>
          ) : items.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#4A607A]">Topilmadi.</div>
          ) : (
            <div className="divide-y divide-[#EAF2FA] max-h-[600px] overflow-y-auto">
              {items.map((entry) => {
                const active = selected?.studentId === entry.studentId;
                return (
                  <button
                    key={entry.studentId}
                    type="button"
                    onClick={() => setSelected(entry)}
                    className={`w-full text-left p-3.5 flex items-center gap-3 transition-colors cursor-pointer ${
                      active ? 'bg-[#EAF2FA]' : 'hover:bg-[#F6F9FD]'
                    }`}
                  >
                    <div className="w-11 h-11 rounded-lg overflow-hidden border border-[#DCE7F3] bg-white shrink-0">
                      <SafeImage
                        src={entry.photoUrl || ''}
                        alt={entry.fullName}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-[#102C50] truncate">
                        {entry.birthCertificate.fullName}
                      </div>
                      <div className="text-[11px] font-mono-tabular text-[#16A37A] font-semibold">
                        {entry.birthCertificate.seriesNumber}
                      </div>
                      <div className="text-[11px] text-[#6B829E] truncate">
                        {entry.birthCertificate.dateOfBirth} · {entry.birthCertificate.birthPlace}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Preview Card */}
        <div className="lg:col-span-7 space-y-3">
          {selected ? (
            <>
              <BirthCertificateCard
                certificate={selected.birthCertificate}
                studentCode={selected.studentCode}
                photoUrl={selected.photoUrl}
                institutionName={selected.institutionName}
              />
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#DCE7F3] rounded-xl p-4 text-xs text-[#4A607A]">
                <div>{selected.guardianContact}</div>
                <button
                  type="button"
                  onClick={() => setModalItem(selected)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#123B70] hover:bg-[#0D2C54] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Kattalashtirib chop etish
                </button>
              </div>
            </>
          ) : (
            <div className="bg-white border border-[#DCE7F3] rounded-xl p-10 text-center text-sm text-[#4A607A]">
              Chap ro‘yxatdan tug‘ilganlik guvohnomasini tanlang.
            </div>
          )}
        </div>
      </div>

      <BirthCertificateModal
        open={Boolean(modalItem)}
        onClose={() => setModalItem(null)}
        certificate={modalItem?.birthCertificate || null}
        studentCode={modalItem?.studentCode}
        photoUrl={modalItem?.photoUrl}
        institutionName={modalItem?.institutionName}
      />
    </div>
  );
};
