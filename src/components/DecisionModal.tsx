import React, { useEffect, useState } from 'react';
import {
  FileSearch,
  FolderPlus,
  Gavel,
  HeartHandshake,
  Search,
  Users,
  X,
} from 'lucide-react';
import { SafeImage } from './SafeImage.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { apiRequest } from '../lib/api.ts';
import {
  OFFICER_DECISION_TYPE_LABELS_UZ,
  type OfficerDecisionRecord,
  type OfficerDecisionType,
} from '../types.ts';

interface TargetStudent {
  id: string;
  studentCode: string;
  fullName: string;
  institutionName: string;
  photoUrl?: string;
}

interface DecisionModalProps {
  open: boolean;
  onClose: () => void;
  student: TargetStudent | null;
  initialType?: OfficerDecisionType;
  analysisId?: string;
  onCreated: (decision: OfficerDecisionRecord) => void;
}

const DECISION_OPTIONS: Array<{
  type: OfficerDecisionType;
  desc: string;
  icon: React.ReactNode;
  accent: string;
}> = [
  {
    type: 'MISSING_SEARCH',
    desc: 'Voyaga yetmaganni hududiy va respublika qidiruviga eʼlon qiliş (Demo).',
    icon: <Search className="w-4 h-4" />,
    accent: 'border-[#E9A23B] bg-[#FDF5E7] text-[#7D4F09]',
  },
  {
    type: 'CASE_OPENING',
    desc: 'Rasmiy tergovga qadar tekşiruv / iş hujjatini oçiş va raqamlaş (Demo).',
    icon: <FolderPlus className="w-4 h-4" />,
    accent: 'border-[#D97777] bg-[#FDECEC] text-[#8E2424]',
  },
  {
    type: 'GUARDIAN_NOTIFY',
    desc: 'Ota-ona yoki qonuniy vasiyga xabar beriş va topşiriş dalolatnomasini tuziş.',
    icon: <Users className="w-4 h-4" />,
    accent: 'border-[#16A37A] bg-[#E8F7F2] text-[#0F5D46]',
  },
  {
    type: 'PROTECTION_REFERRAL',
    desc: 'Vasiylik va ijtimoiy-huquqiy himoya organlari nazoratiga yönaltiriş.',
    icon: <HeartHandshake className="w-4 h-4" />,
    accent: 'border-[#2878C7] bg-[#EAF2FA] text-[#123B70]',
  },
  {
    type: 'ADDITIONAL_CHECK',
    desc: 'Tuğilganlik guvohnomasi, maktab va yaşaş joyi maʼlumotlarini qayta tekşiriş.',
    icon: <FileSearch className="w-4 h-4" />,
    accent: 'border-[#64748B] bg-[#F1F5F9] text-[#334155]',
  },
];

export const DecisionModal: React.FC<DecisionModalProps> = ({
  open,
  onClose,
  student,
  initialType = 'MISSING_SEARCH',
  analysisId,
  onCreated,
}) => {
  const { session } = useAuth();
  const [decisionType, setDecisionType] = useState<OfficerDecisionType>(initialType);
  const [legalBasis, setLegalBasis] = useState('HUQ-2026-7710');
  const [summary, setSummary] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setDecisionType(initialType);
      setError(null);
      setSummary('');
    }
  }, [open, initialType, student?.id]);

  if (!open || !student) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.token) return;
    if (legalBasis.trim().length < 3 || summary.trim().length < 5) {
      setError('Huquqiy asos raqami va qaror mazmunini töliq kiriting.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const res = await apiRequest<{ item: OfficerDecisionRecord }>('/api/le/decisions', {
        method: 'POST',
        token: session.token,
        body: {
          studentId: student.id,
          decisionType,
          legalBasis: legalBasis.trim(),
          summary: summary.trim(),
          analysisId,
        },
      });
      onCreated(res.item);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Qarorni saqlaşda xatolik.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0B1E38]/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white rounded-2xl border border-[#DCE7F3] shadow-xl overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#DCE7F3] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 text-base font-bold text-[#102C50]">
            <Gavel className="w-5 h-5 text-[#2878C7]" />
            <span>Şaxs böyiça qaror çiqariş</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#4A607A] hover:bg-[#F1F5FA] cursor-pointer"
            aria-label="Yopiş"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto">
          <div className="flex items-center gap-3.5 p-3.5 rounded-xl bg-[#F6F9FD] border border-[#DCE7F3]">
            <div className="w-12 h-12 rounded-lg overflow-hidden border border-[#DCE7F3] bg-white shrink-0">
              <SafeImage
                src={student.photoUrl || ''}
                alt={student.fullName}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#102C50] truncate">{student.fullName}</div>
              <div className="text-xs font-mono-tabular text-[#2878C7]">{student.studentCode}</div>
              <div className="text-[11px] text-[#4A607A] truncate">{student.institutionName}</div>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-[#FDECEC] border border-[#F5C0C0] text-xs text-[#B53232]">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <label className="block text-xs font-bold text-[#123B70]">
              Qaror turini tanlang (5 ta yönaliş)
            </label>
            <div className="grid grid-cols-1 gap-2">
              {DECISION_OPTIONS.map((opt) => {
                const active = decisionType === opt.type;
                return (
                  <button
                    key={opt.type}
                    type="button"
                    onClick={() => setDecisionType(opt.type)}
                    className={`text-left p-3 rounded-xl border transition-colors flex items-start gap-3 cursor-pointer ${
                      active
                        ? `${opt.accent} ring-2 ring-[#2878C7]/40`
                        : 'border-[#DCE7F3] bg-white hover:bg-[#F6F9FD] text-[#172B45]'
                    }`}
                  >
                    <span className="mt-0.5 shrink-0">{opt.icon}</span>
                    <div>
                      <div className="text-xs font-bold">
                        {OFFICER_DECISION_TYPE_LABELS_UZ[opt.type]}
                      </div>
                      <div className="text-[11px] opacity-85 mt-0.5">{opt.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#172B45] mb-1">
                Huquqiy asos / Ruxsatnoma raqami *
              </label>
              <input
                type="text"
                required
                value={legalBasis}
                onChange={(e) => setLegalBasis(e.target.value)}
                placeholder="HUQ-2026-7710"
                className="w-full px-3.5 py-2 text-sm font-mono-tabular border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
              />
            </div>
            <div className="text-xs text-[#4A607A] flex items-end pb-1">
              Har bir qaror audit jurnalida xodim nomi va vaqt tamğasi bilan saqlanadi.
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#172B45] mb-1">
              Qaror mazmuni va xizmat izohi *
            </label>
            <textarea
              rows={3}
              required
              minLength={5}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Masalan: Murojaat va tuğilganlik guvohnomasi asosida qidiruvga beriş qarori rasmiylaştirildi (Demo)..."
              className="w-full px-3.5 py-2 text-sm border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#EAF2FA]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-[#4A607A] border border-[#D5E2F0] rounded-lg hover:bg-[#F6F9FD] cursor-pointer"
            >
              Bekor qiliş
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-xs font-semibold bg-[#123B70] hover:bg-[#0D2C54] disabled:opacity-60 text-white rounded-lg cursor-pointer"
            >
              {saving ? 'Saqlanmoqda...' : 'Qarorni rasmiylaştiriş'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
