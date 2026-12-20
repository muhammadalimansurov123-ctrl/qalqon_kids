import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, PlusCircle, Search, ShieldCheck } from 'lucide-react';
import { DocumentDropzone, type SelectedUploadFile } from '../../components/DocumentDropzone.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest, uploadJsonWithProgress } from '../../lib/api.ts';
import type { IncidentInquiry, Institution, StaffUser } from '../../types.ts';

interface LookupCandidate {
  id: string;
  studentCode: string;
  fullName: string;
  className: string;
  institutionId: string;
  institutionName: string;
}

interface LeNewInquiryPageProps {
  onNavigate: (path: string) => void;
  onSuccessToast: (msg: string) => void;
}

export const LeNewInquiryPage: React.FC<LeNewInquiryPageProps> = ({
  onNavigate,
  onSuccessToast,
}) => {
  const { session } = useAuth();
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [officers, setOfficers] = useState<StaffUser[]>([]);

  const params = new URLSearchParams(window.location.search);
  const [incidentRef, setIncidentRef] = useState(
    `INC-2026-${String(Math.floor(420 + Math.random() * 550))}`,
  );
  const [legalAuthNumber, setLegalAuthNumber] = useState(
    params.get('legalAuthNumber') || 'HUQ-2026-8120',
  );
  const [purpose, setPurpose] = useState('');
  const [description, setDescription] = useState('');
  const [incidentDate, setIncidentDate] = useState('2026-12-17');
  const [institutionId, setInstitutionId] = useState(
    params.get('institutionId') || 'inst-school-1',
  );
  const [authorizedStudentCode, setAuthorizedStudentCode] = useState(
    params.get('studentCode') || 'STD-2026-1001',
  );
  const [assignedOfficerUid, setAssignedOfficerUid] = useState(session?.user.uid || '');

  const [studentSearchQuery, setStudentSearchQuery] = useState('');
  const [studentSearchResults, setStudentSearchResults] = useState<LookupCandidate[] | null>(null);
  const [searchingStudent, setSearchingStudent] = useState(false);

  const [testImage, setTestImage] = useState<SelectedUploadFile | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!session?.token) return;
    void Promise.all([
      apiRequest<{ items: Institution[] }>('/api/institutions', { token: session.token }),
      apiRequest<{ items: StaffUser[] }>('/api/users', { token: session.token }),
    ])
      .then(([instRes, usrRes]) => {
        setInstitutions(instRes.items.filter((i) => i.type === 'SCHOOL'));
        setOfficers(
          usrRes.items.filter(
            (u) => u.role === 'LAW_ENFORCEMENT' || u.role === 'SUPER_ADMIN',
          ),
        );
      })
      .catch(() => {
        // Fallback silently if restricted
      });
  }, [session?.token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.token) return;
    setError(null);
    setSubmitting(true);
    if (testImage) setUploadProgress(15);

    try {
      const res = await uploadJsonWithProgress<{ item: IncidentInquiry }>('/api/inquiries', {
        token: session.token,
        body: {
          incidentRef,
          legalAuthNumber,
          purpose,
          description,
          incidentDate,
          institutionId,
          authorizedStudentCode: authorizedStudentCode.trim() || undefined,
          assignedOfficerUid: assignedOfficerUid || session.user.uid,
          imageFileName: testImage?.name,
          imageMimeType: testImage?.mimeType,
          imageBase64Data: testImage?.base64Data,
        },
        onProgress: setUploadProgress,
      });
      onSuccessToast(`${res.item.incidentRef} hodisa sörovi röyxatdan ötkazildi.`);
      onNavigate(`/le/inquiries/${res.item.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Hodisa sörovini yaratişda xatolik.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookupCode = async () => {
    const q = (studentSearchQuery || authorizedStudentCode).trim();
    if (!session?.token || q.length < 2) return;
    setSearchingStudent(true);
    setError(null);
    try {
      const res = await apiRequest<{ items: LookupCandidate[] }>('/api/le/student-lookup', {
        method: 'POST',
        token: session.token,
        body: {
          query: q,
          legalAuthNumber: legalAuthNumber.trim() || 'HUQ-2026-LOOKUP',
        },
      });
      setStudentSearchResults(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Öquvçini tekşirişda xatolik.');
    } finally {
      setSearchingStudent(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <button
          type="button"
          onClick={() => onNavigate('/le/inquiries')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2878C7] hover:underline mb-2 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Hodisalar tarixiga qaytiş
        </button>
        <h1 className="text-2xl font-bold text-[#102C50]">Yangi hodisa sörovi yaratiş</h1>
        <p className="text-sm text-[#4A607A] mt-0.5">
          Vakolatli körib çiqiş uçun rasmiy huquqiy asos raqami va murojaat maqsadini kiriting.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-[#FDECEC] border border-[#F5C0C0] text-sm text-[#B53232]">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-[#DCE7F3] rounded-xl p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#172B45] mb-1.5">
                Hodisa murojaat raqami
              </label>
              <input
                type="text"
                required
                value={incidentRef}
                onChange={(e) => setIncidentRef(e.target.value)}
                className="w-full px-3.5 py-2 text-sm font-mono-tabular border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#172B45] mb-1.5">
                Huquqiy asos / ruxsatnoma raqami
              </label>
              <input
                type="text"
                required
                value={legalAuthNumber}
                onChange={(e) => setLegalAuthNumber(e.target.value)}
                placeholder="HUQ-2026-..."
                className="w-full px-3.5 py-2 text-sm font-mono-tabular border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#172B45] mb-1.5">
                Hodisa sanasi
              </label>
              <input
                type="date"
                required
                value={incidentDate}
                onChange={(e) => setIncidentDate(e.target.value)}
                className="w-full px-3.5 py-2 text-sm font-mono-tabular border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#172B45] mb-1.5">
                Masʼul inspektor
              </label>
              <select
                value={assignedOfficerUid}
                onChange={(e) => setAssignedOfficerUid(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-[#D5E2F0] rounded-lg bg-white focus:outline-none focus:border-[#2878C7]"
              >
                {officers.length === 0 ? (
                  <option value={session?.user.uid || ''}>{session?.user.fullName}</option>
                ) : (
                  officers.map((o) => (
                    <option key={o.uid} value={o.uid}>
                      {o.fullName}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#172B45] mb-1.5">
              Tekşiruv maqsadi
            </label>
            <input
              type="text"
              required
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="Masalan: Qonuniy vakil murojaati böyiça öquvçi kartasini tekşiriş"
              className="w-full px-3.5 py-2 text-sm border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#172B45] mb-1.5">
              Hodisa tavsifi va asos
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Sörov tafsilotlari (faqat demo namuna maʼlumotlari)..."
              className="w-full px-3.5 py-2 text-sm border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
            />
          </div>

          <div className="space-y-3 pt-2 border-t border-[#EAF2FA]">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#172B45] mb-1.5">
                  Tegişli demo muassasa
                </label>
                <select
                  value={institutionId}
                  onChange={(e) => setInstitutionId(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-[#D5E2F0] rounded-lg bg-white"
                >
                  {institutions.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172B45] mb-1.5">
                  Ruxsatli fiktiv öquvçi kodi (ixtiyoriy)
                </label>
                <input
                  type="text"
                  value={authorizedStudentCode}
                  onChange={(e) => setAuthorizedStudentCode(e.target.value)}
                  placeholder="STD-2026-1001"
                  className="w-full px-3.5 py-2 text-sm font-mono-tabular border border-[#D5E2F0] rounded-lg"
                />
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-[#F6F9FD] border border-[#DCE7F3] space-y-2.5">
              <div className="text-xs font-semibold text-[#123B70]">
                Şaxsni F.I.Ş. yoki kodi böyiça bazadan tekşiriş va tanlaş:
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={studentSearchQuery}
                  onChange={(e) => setStudentSearchQuery(e.target.value)}
                  placeholder="Öquvçi F.I.Ş. yoki kodini kiriting..."
                  className="flex-1 px-3 py-1.5 text-xs bg-white border border-[#D5E2F0] rounded-lg"
                />
                <button
                  type="button"
                  disabled={searchingStudent}
                  onClick={() => void handleLookupCode()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EAF2FA] hover:bg-[#DCE9F7] text-[#123B70] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5" />
                  {searchingStudent ? 'Qidirilmoqda...' : 'Bazadan topiş'}
                </button>
              </div>

              {studentSearchResults !== null && (
                <div className="space-y-1.5 pt-1">
                  {studentSearchResults.length === 0 ? (
                    <p className="text-[11px] text-[#4A607A]">Mos şaxs topilmadi.</p>
                  ) : (
                    studentSearchResults.map((cand) => (
                      <button
                        key={cand.id}
                        type="button"
                        onClick={() => {
                          setAuthorizedStudentCode(cand.studentCode);
                          setInstitutionId(cand.institutionId);
                          setStudentSearchResults(null);
                        }}
                        className="w-full text-left p-2.5 rounded-lg bg-white border border-[#BFD6EE] hover:border-[#2878C7] flex items-center justify-between gap-2 text-xs cursor-pointer"
                      >
                        <div>
                          <span className="font-bold text-[#102C50]">{cand.fullName}</span>
                          <span className="text-[#4A607A] block text-[11px]">
                            {cand.studentCode} · {cand.institutionName} ({cand.className})
                          </span>
                        </div>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#16A37A] shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Bazada bor · Tanlaş
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/le/inquiries')}
              className="px-4 py-2.5 rounded-lg border border-[#D5E2F0] text-xs font-semibold text-[#4A607A] cursor-pointer"
            >
              Bekor qiliş
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#123B70] hover:bg-[#0D2C54] text-white text-xs font-semibold cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              {submitting ? 'Saqlanmoqda...' : 'Sörovni röyxatga oliş'}
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-[#DCE7F3] rounded-xl p-6 space-y-4">
            <h2 className="text-sm font-bold text-[#102C50]">Sunʼiy sinov tasvirini yuklaş (ixtiyoriy)</h2>
            <DocumentDropzone
              selectedFile={testImage}
              onFileSelected={setTestImage}
              imagesOnly
              compact
              uploadProgress={submitting && testImage ? uploadProgress : null}
              disabled={submitting}
              helperText="Faqat sunʼiy test rasmlari (JPG, PNG, WebP). Haqiqiy şaxslar suratini yuklamang."
            />
            <div className="p-3 rounded-lg bg-[#EAF2FA] text-xs text-[#123B70] flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-[#2878C7] shrink-0 mt-0.5" />
              <span>
                Sörov yaratilişi bilan audit jurnaliga huquqiy asos raqami bilan yozuv kiritiladi.
              </span>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
