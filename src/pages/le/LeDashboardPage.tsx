import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  FolderOpen,
  PlusCircle,
  RefreshCw,
  ScanFace,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { BirthCertificateCard } from '../../components/BirthCertificateCard.tsx';
import { SafeImage } from '../../components/SafeImage.tsx';
import { InquiryStatusBadge } from '../../components/StatusIndicator.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import type { BirthCertificateRecord, IncidentInquiry } from '../../types.ts';

interface LookupResultItem {
  id: string;
  studentCode: string;
  fullName: string;
  dateOfBirth?: string;
  className: string;
  institutionId: string;
  institutionName: string;
  homeAddress?: string;
  guardianContact?: string;
  birthCertificate?: BirthCertificateRecord;
  status: string;
  photoUrl?: string;
  registeredMessage: string;
}

interface LeDashboardPageProps {
  onNavigate: (path: string) => void;
}

export const LeDashboardPage: React.FC<LeDashboardPageProps> = ({ onNavigate }) => {
  const { session } = useAuth();
  const [inquiries, setInquiries] = useState<IncidentInquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupAuthRef, setLookupAuthRef] = useState('HUQ-2026-8120');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupResults, setLookupResults] = useState<LookupResultItem[] | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const loadInquiries = async () => {
    if (!session?.token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{ items: IncidentInquiry[] }>('/api/inquiries', {
        token: session.token,
      });
      setInquiries(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Hodisa sörovlarini yuklaşda xatolik.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadInquiries();
  }, [session?.token]);

  const handleLookupStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.token || lookupQuery.trim().length < 2) return;
    setLookupLoading(true);
    setLookupError(null);
    try {
      const res = await apiRequest<{
        found: boolean;
        count: number;
        items: LookupResultItem[];
      }>('/api/le/student-lookup', {
        method: 'POST',
        token: session.token,
        body: {
          query: lookupQuery.trim(),
          legalAuthNumber: lookupAuthRef.trim(),
        },
      });
      setLookupResults(res.items);
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : 'Qidiruvda xatolik yuz berdi.');
    } finally {
      setLookupLoading(false);
    }
  };

  const openCount = inquiries.filter((i) =>
    ['NEW', 'UNDER_REVIEW', 'WAITING_FOR_INFORMATION'].includes(i.status),
  ).length;
  const completedCount = inquiries.filter((i) => ['COMPLETED', 'CLOSED'].includes(i.status)).length;
  const totalReviews = inquiries.reduce((acc, i) => acc + i.reviews.length, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#102C50]">
            Huquq-tartibot xodimi çeklangan paneli
          </h1>
          <p className="text-sm text-[#4A607A] mt-0.5">
            Hujjatlaştirilgan hodisa sörovlari, huquqiy asoslar va demo tasvir tekşiruvi.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadInquiries()}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-white border border-[#D5E2F0] rounded-lg text-xs font-semibold text-[#123B70] hover:bg-[#F6F9FD] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Yangilaş
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/le/inquiries/new')}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#123B70] hover:bg-[#0D2C54] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            Yangi hodisa sörovi
          </button>
        </div>
      </div>

      {/* Strict Access Policy Notice */}
      <div className="bg-[#EAF2FA] border border-[#BFD6EE] rounded-xl p-4 flex items-start gap-3 text-xs text-[#123B70]">
        <ShieldCheck className="w-4 h-4 text-[#2878C7] shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold">Ruxsatga asoslangan kiriş siyosati:</span> Huquq-tartibot
          kabineti umumiy maktab reyestriga töğridan-töğri kira olmaydi. Öquvçi yozuvini köriş
          faqat faol hodisa sörovi va huquqiy asos raqami orqali oçiladi va har bir köriş audit
          jurnalida qayd etiladi.
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-[#FDECEC] border border-[#F5C0C0] text-sm text-[#B53232]">
          {error}
        </div>
      )}

      {/* Lawful Student Presence Lookup */}
      <div className="bg-white border border-[#DCE7F3] rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#102C50] flex items-center gap-2">
              <Search className="w-4 h-4 text-[#2878C7]" />
              Huquqiy asosli şaxs tekşiruvi (Bazada bor-yöqligini qidiriş)
            </h2>
            <p className="text-xs text-[#4A607A] mt-0.5">
              Taʼlim muassasalari tomonidan qöşilgan öquvçilarning reyestrda mavjudligini F.I.Ş.
              yoki kodi orqali tekşiring (barça qidiruvlar auditga yoziladi).
            </p>
          </div>
        </div>

        <form onSubmit={handleLookupStudent} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6">
            <label className="block text-[11px] font-semibold text-[#172B45] mb-1">
              F.I.Ş., sinf yoki fiktiv ID kodi
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={lookupQuery}
              onChange={(e) => setLookupQuery(e.target.value)}
              placeholder="Masalan: Jasurbek yoki STD-2026-..."
              className="w-full px-3.5 py-2 text-sm border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-[11px] font-semibold text-[#172B45] mb-1">
              Huquqiy asos raqami
            </label>
            <input
              type="text"
              required
              minLength={3}
              value={lookupAuthRef}
              onChange={(e) => setLookupAuthRef(e.target.value)}
              placeholder="HUQ-2026-..."
              className="w-full px-3.5 py-2 text-sm font-mono-tabular border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
            />
          </div>
          <div className="md:col-span-3 flex items-end">
            <button
              type="submit"
              disabled={lookupLoading}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#123B70] hover:bg-[#0D2C54] disabled:opacity-60 text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              {lookupLoading ? 'Tekşirilmoqda...' : 'Bazadan tekşiriş'}
            </button>
          </div>
        </form>

        {lookupError && (
          <div className="p-3 rounded-lg bg-[#FDECEC] border border-[#F5C0C0] text-xs text-[#B53232]">
            {lookupError}
          </div>
        )}

        {lookupResults !== null && (
          <div className="pt-2 space-y-3">
            {lookupResults.length === 0 ? (
              <div className="p-4 rounded-lg bg-[#F6F9FD] border border-[#DCE7F3] text-xs text-[#4A607A]">
                Uşbu sörov böyiça faol taʼlim muassasasi reyestrida mos şaxs topilmadi.
              </div>
            ) : (
              <>
                <div className="p-3 rounded-lg bg-[#E8F7F2] border border-[#B6E6D6] text-xs text-[#127A5B] flex items-center gap-2 font-semibold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    Qidiruv natijasi: {lookupResults.length} ta şaxs taʼlim muassasasi bazasida
                    mavjud (Qöşilgan).
                  </span>
                </div>
                <div className="space-y-4">
                  {lookupResults.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 sm:p-5 rounded-xl border border-[#DCE7F3] bg-[#F9FBFE] space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-14 h-14 rounded-lg overflow-hidden border border-[#DCE7F3] bg-white shrink-0">
                            <SafeImage
                              src={item.photoUrl || ''}
                              alt={item.fullName}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-[#102C50] truncate">
                              {item.fullName}
                            </div>
                            <div className="text-xs font-mono-tabular text-[#2878C7]">
                              {item.studentCode} · {item.className}
                              {item.dateOfBirth ? ` · ${item.dateOfBirth}` : ''}
                            </div>
                            <div className="text-[11px] text-[#4A607A] truncate">
                              {item.institutionName}
                            </div>
                            <div className="text-[11px] font-semibold text-[#16A37A] mt-0.5">
                              {item.registeredMessage}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onNavigate(
                              `/le/inquiries/new?studentCode=${encodeURIComponent(item.studentCode)}&institutionId=${encodeURIComponent(item.institutionId)}&legalAuthNumber=${encodeURIComponent(lookupAuthRef)}`,
                            )
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#EAF2FA] hover:bg-[#DCE9F7] text-[#123B70] text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <span>Sörov oçiş</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs pt-3 border-t border-[#DCE7F3]">
                        <div>
                          <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#6B829E]">
                            Yaşaş manzili
                          </span>
                          <span className="font-medium text-[#102C50]">
                            {item.homeAddress || item.birthCertificate?.homeAddress || 'Körsatilmagan'}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#6B829E]">
                            Otasining F.I.Ş.
                          </span>
                          <span className="font-medium text-[#102C50]">
                            {item.birthCertificate?.fatherName || 'Körsatilmagan'}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#6B829E]">
                            Onasining F.I.Ş.
                          </span>
                          <span className="font-medium text-[#102C50]">
                            {item.birthCertificate?.motherName || 'Körsatilmagan'}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#6B829E]">
                            Telefon raqami
                          </span>
                          <span className="font-mono-tabular font-semibold text-[#123B70]">
                            {item.guardianContact || 'Körsatilmagan'}
                          </span>
                        </div>
                      </div>

                      {item.birthCertificate && (
                        <BirthCertificateCard
                          certificate={item.birthCertificate}
                          studentCode={item.studentCode}
                          photoUrl={item.photoUrl}
                          institutionName={item.institutionName}
                          homeAddress={item.homeAddress}
                          guardianContact={item.guardianContact}
                        />
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#DCE7F3] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#4A607A]">
            <span>Jami demo sörovlar</span>
            <ClipboardList className="w-4 h-4 text-[#2878C7]" />
          </div>
          <div className="text-3xl font-bold text-[#102C50] font-mono-tabular mt-2">
            {inquiries.length}
          </div>
          <div className="text-xs text-[#6B829E] mt-1">Huquqiy asos bilan rasmiylaştirilgan</div>
        </div>

        <div className="bg-white border border-[#DCE7F3] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#4A607A]">
            <span>Oçiq sörovlar</span>
            <FolderOpen className="w-4 h-4 text-[#E9A23B]" />
          </div>
          <div className="text-3xl font-bold text-[#102C50] font-mono-tabular mt-2">
            {openCount}
          </div>
          <div className="text-xs text-[#6B829E] mt-1">Jarayondagi tekşiruvlar</div>
        </div>

        <div className="bg-white border border-[#DCE7F3] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#4A607A]">
            <span>Yakunlangan tekşiruvlar</span>
            <CheckCircle2 className="w-4 h-4 text-[#16A37A]" />
          </div>
          <div className="text-3xl font-bold text-[#102C50] font-mono-tabular mt-2">
            {completedCount}
          </div>
          <div className="text-xs text-[#6B829E] mt-1">Qaror qabul qilingan</div>
        </div>

        <div className="bg-white border border-[#DCE7F3] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#4A607A]">
            <span>Kiritilgan qarorlar</span>
            <ShieldAlert className="w-4 h-4 text-[#123B70]" />
          </div>
          <div className="text-3xl font-bold text-[#102C50] font-mono-tabular mt-2">
            {totalReviews}
          </div>
          <div className="text-xs text-[#6B829E] mt-1">Inspektor xulosalari</div>
        </div>
      </div>

      {/* Quick Actions & Recent Inquiries */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-white border border-[#DCE7F3] rounded-xl p-6 space-y-3">
          <h2 className="text-base font-bold text-[#102C50]">Tezkor harakatlar</h2>
          <button
            type="button"
            onClick={() => onNavigate('/le/inquiries/new')}
            className="w-full flex items-center gap-3 p-3.5 rounded-lg bg-[#123B70] hover:bg-[#0D2C54] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <PlusCircle className="w-4 h-4 shrink-0" />
            Yangi hodisa sörovi oçiş
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/le/demo-face-analysis')}
            className="w-full flex items-center gap-3 p-3.5 rounded-lg bg-[#EAF2FA] hover:bg-[#DCE9F7] text-[#123B70] text-xs font-semibold transition-colors cursor-pointer"
          >
            <ScanFace className="w-4 h-4 text-[#2878C7] shrink-0" />
            Yuz orqali qidiriş (AI)
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/le/decisions')}
            className="w-full flex items-center gap-3 p-3.5 rounded-lg border border-[#D5E2F0] hover:bg-[#F6F9FD] text-[#123B70] text-xs font-semibold transition-colors cursor-pointer"
          >
            <ClipboardList className="w-4 h-4 text-[#2878C7] shrink-0" />
            Qarorlar va işlar
          </button>
        </div>

        <div className="lg:col-span-8 bg-white border border-[#DCE7F3] rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#102C50]">Sönggi hodisa sörovlari</h2>
            <button
              type="button"
              onClick={() => onNavigate('/le/inquiries')}
              className="text-xs font-semibold text-[#2878C7] hover:underline cursor-pointer"
            >
              Barçasini köriş
            </button>
          </div>

          <div className="space-y-3">
            {inquiries.slice(0, 5).map((inq) => (
              <button
                key={inq.id}
                type="button"
                onClick={() => onNavigate(`/le/inquiries/${inq.id}`)}
                className="w-full text-left p-4 rounded-lg border border-[#EAF2FA] hover:border-[#2878C7] hover:bg-[#F6F9FD] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-tabular text-xs font-bold text-[#123B70]">
                      {inq.incidentRef}
                    </span>
                    <span className="text-[11px] font-mono-tabular text-[#4A607A]">
                      Ruxsatnoma: {inq.legalAuthNumber}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-[#172B45] mt-1 line-clamp-1">
                    {inq.purpose}
                  </div>
                  <div className="text-xs text-[#6B829E] mt-0.5">
                    Sana: {inq.incidentDate} · Masʼul: {inq.assignedOfficerName}
                  </div>
                </div>
                <InquiryStatusBadge status={inq.status} />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
