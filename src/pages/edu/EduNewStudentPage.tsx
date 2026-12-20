import React, { useEffect, useState } from 'react';
import { ArrowLeft, Image as ImageIcon, ShieldCheck, UserPlus } from 'lucide-react';
import { DocumentDropzone, type SelectedUploadFile } from '../../components/DocumentDropzone.tsx';
import { SafeImage } from '../../components/SafeImage.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest, uploadJsonWithProgress } from '../../lib/api.ts';
import type { Institution, StudentProfile } from '../../types.ts';

interface EduNewStudentPageProps {
  onNavigate: (path: string) => void;
  onSuccessToast: (msg: string) => void;
}

const SYNTHETIC_PORTRAITS = [
  {
    label: 'Sun’iy namuna №1',
    url: '/src/assets/images/synthetic_student_portrait_one_1797579415992.jpg',
  },
  {
    label: 'Sun’iy namuna №2',
    url: '/src/assets/images/synthetic_student_portrait_two_1797579419570.jpg',
  },
  {
    label: 'Sun’iy namuna №3',
    url: '/src/assets/images/synthetic_student_portrait_three_1797579418514.jpg',
  },
  {
    label: 'Sun’iy namuna №4',
    url: '/src/assets/images/synthetic_student_portrait_four_1797579419416.jpg',
  },
];

export const EduNewStudentPage: React.FC<EduNewStudentPageProps> = ({
  onNavigate,
  onSuccessToast,
}) => {
  const { session } = useAuth();
  const [schools, setSchools] = useState<Institution[]>([]);
  const [fullName, setFullName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('2013-05-15');
  const [institutionId, setInstitutionId] = useState(
    session?.user.institutionId || 'inst-school-1',
  );
  const [className, setClassName] = useState('7-A sinf');
  const [studentCode, setStudentCode] = useState(
    `STD-2026-${String(Math.floor(3000 + Math.random() * 6000))}`,
  );
  const [guardianContact, setGuardianContact] = useState(
    'Ota-ona aloqasi (Namuna): +998 90 000-00-00',
  );
  const [notes, setNotes] = useState('');
  const [presetPhotoUrl, setPresetPhotoUrl] = useState(SYNTHETIC_PORTRAITS[0].url);
  const [uploadedPhoto, setUploadedPhoto] = useState<SelectedUploadFile | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!session?.token) return;
    void apiRequest<{ items: Institution[] }>('/api/institutions', { token: session.token }).then(
      (res) => {
        const list = res.items.filter((i) => i.type === 'SCHOOL');
        setSchools(list);
        if (session.user.institutionId) {
          setInstitutionId(session.user.institutionId);
        } else if (list[0]) {
          setInstitutionId(list[0].id);
        }
      },
    );
  }, [session?.token, session?.user.institutionId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.token) return;
    setError(null);
    setSubmitting(true);
    setUploadProgress(uploadedPhoto ? 10 : 0);

    try {
      const payload = {
        fullName,
        dateOfBirth,
        institutionId,
        className,
        studentCode,
        guardianContact,
        notes,
        presetPhotoUrl: uploadedPhoto ? undefined : presetPhotoUrl,
        photoFileName: uploadedPhoto?.name,
        photoMimeType: uploadedPhoto?.mimeType,
        photoBase64Data: uploadedPhoto?.base64Data,
      };

      const res = await uploadJsonWithProgress<{ item: StudentProfile }>('/api/students', {
        token: session.token,
        body: payload,
        onProgress: setUploadProgress,
      });
      onSuccessToast(`${res.item.studentCode} sun’iy o‘quvchi profili yaratildi.`);
      onNavigate(`/edu/students/${res.item.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'O‘quvchi profilini yaratishda xatolik.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => onNavigate('/edu/students')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2878C7] hover:underline mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            O‘quvchilar ro‘yxatiga qaytish
          </button>
          <h1 className="text-2xl font-bold text-[#102C50]">Yangi demo o‘quvchi qo‘shish</h1>
          <p className="text-sm text-[#4A607A] mt-0.5">
            Faqat sun’iy o‘quvchi surati va namuna ma’lumotlarini kiriting. Haqiqiy bolalar
            ma’lumotlarini kiritmang.
          </p>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-[#FDECEC] border border-[#F5C0C0] text-sm text-[#B53232]">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-[#DCE7F3] rounded-xl p-6 space-y-4">
          <h2 className="text-base font-bold text-[#102C50]">Asosiy o‘quvchi ma’lumotlari</h2>

          <div>
            <label className="block text-xs font-semibold text-[#172B45] mb-1.5">
              To‘liq ism-sharif (F.I.Sh.)
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Masalan: Jasurbek Alisherov (Namuna)"
              className="w-full px-3.5 py-2 text-sm border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#172B45] mb-1.5">
                Fiktiv o‘quvchi kodi (ID)
              </label>
              <input
                type="text"
                required
                value={studentCode}
                onChange={(e) => setStudentCode(e.target.value)}
                className="w-full px-3.5 py-2 text-sm font-mono-tabular border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#172B45] mb-1.5">
                Tug‘ilgan sana
              </label>
              <input
                type="date"
                required
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="w-full px-3.5 py-2 text-sm font-mono-tabular border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#172B45] mb-1.5">
                Ta’lim muassasasi (Maktab)
              </label>
              <select
                value={institutionId}
                disabled={session?.user.role === 'EDUCATION_ADMIN'}
                onChange={(e) => setInstitutionId(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-[#D5E2F0] rounded-lg bg-white disabled:bg-[#F6F9FD] focus:outline-none focus:border-[#2878C7]"
              >
                {schools.map((sch) => (
                  <option key={sch.id} value={sch.id}>
                    {sch.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#172B45] mb-1.5">
                Sinf
              </label>
              <input
                type="text"
                required
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                placeholder="Masalan: 8-A sinf"
                className="w-full px-3.5 py-2 text-sm border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#172B45] mb-1.5">
              Vasiy / ota-ona aloqa ma’lumoti (Namuna)
            </label>
            <input
              type="text"
              required
              value={guardianContact}
              onChange={(e) => setGuardianContact(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#172B45] mb-1.5">
              Qo‘shimcha eslatma
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Sun’iy demo profili bo‘yicha izoh..."
              className="w-full px-3.5 py-2 text-sm border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/edu/students')}
              className="px-4 py-2.5 rounded-lg border border-[#D5E2F0] text-xs font-semibold text-[#4A607A] hover:bg-[#F6F9FD] cursor-pointer"
            >
              Bekor qilish
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#123B70] hover:bg-[#0D2C54] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              {submitting ? 'Saqlanmoqda...' : 'Profilni yaratish'}
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-[#DCE7F3] rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#102C50]">
              <ImageIcon className="w-4 h-4 text-[#2878C7]" />
              <span>Sun’iy o‘quvchi surati (Demo)</span>
            </div>

            <DocumentDropzone
              selectedFile={uploadedPhoto}
              onFileSelected={(next) => setUploadedPhoto(next)}
              imagesOnly
              compact
              uploadProgress={submitting && uploadedPhoto ? uploadProgress : null}
              disabled={submitting}
              helperText="JPG, JPEG, PNG yoki WebP formatdagi sun’iy portret yuklang (maks. 8 MB)."
            />

            {!uploadedPhoto && (
              <div>
                <p className="text-xs font-semibold text-[#4A607A] mb-2">
                  Yoki tayyor sun’iy demo portretlardan birini tanlang:
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {SYNTHETIC_PORTRAITS.map((p) => (
                    <button
                      key={p.url}
                      type="button"
                      onClick={() => setPresetPhotoUrl(p.url)}
                      className={`rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                        presetPhotoUrl === p.url
                          ? 'border-[#2878C7] ring-2 ring-[#2878C7]/25'
                          : 'border-[#DCE7F3] opacity-80 hover:opacity-100'
                      }`}
                    >
                      <SafeImage
                        src={p.url}
                        alt={p.label}
                        className="w-full h-16 object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="p-3 rounded-lg bg-[#EAF2FA] text-xs text-[#123B70] flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#2878C7]" />
              <span>
                Yuklangan surat yopiq saqlash omboriga joylanadi va profil yaratilishi audit
                jurnalida qayd etiladi.
              </span>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
