import React, { useEffect, useState } from 'react';
import { ClipboardCheck, ScanFace } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import {
  INQUIRY_DECISION_LABELS_UZ,
  type DemoFaceAnalysisResult,
  type InquiryReview,
} from '../../types.ts';

interface ReviewWithRef extends InquiryReview {
  incidentRef: string;
  legalAuthNumber: string;
  inquiryStatus: string;
}

interface LeReviewsPageProps {
  onNavigate: (path: string) => void;
}

export const LeReviewsPage: React.FC<LeReviewsPageProps> = ({ onNavigate }) => {
  const { session } = useAuth();
  const [inquiryReviews, setInquiryReviews] = useState<ReviewWithRef[]>([]);
  const [faceReviews, setFaceReviews] = useState<DemoFaceAnalysisResult[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!session?.token) return;
    setLoading(true);
    void apiRequest<{
      inquiryReviews: ReviewWithRef[];
      faceReviews: DemoFaceAnalysisResult[];
    }>('/api/le/reviews', { token: session.token })
      .then((res) => {
        setInquiryReviews(res.inquiryReviews);
        setFaceReviews(res.faceReviews);
      })
      .finally(() => setLoading(false));
  }, [session?.token]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#102C50] flex items-center gap-2">
          <ClipboardCheck className="w-6 h-6 text-[#2878C7]" />
          Körib çiqiş natijalari
        </h1>
        <p className="text-sm text-[#4A607A] mt-0.5">
          Hodisa sörovlari böyiça inspektor xulosalari va demo tasvir tekşiruvi qarorlari.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#DCE7F3] rounded-xl p-6 space-y-4">
          <h2 className="text-base font-bold text-[#102C50]">
            Hodisa sörovlari qarorlari ({inquiryReviews.length})
          </h2>
          {loading ? (
            <p className="text-xs text-[#4A607A]">Yuklanmoqda...</p>
          ) : inquiryReviews.length === 0 ? (
            <p className="text-xs text-[#4A607A]">Qarorlar mavjud emas.</p>
          ) : (
            <div className="space-y-3">
              {inquiryReviews.map((r) => (
                <div
                  key={r.id}
                  className="p-4 rounded-lg border border-[#DCE7F3] bg-[#F9FBFE] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigate(`/le/inquiries/${r.inquiryId}`)}
                      className="font-mono-tabular text-xs font-bold text-[#2878C7] hover:underline cursor-pointer"
                    >
                      {r.incidentRef} ({r.legalAuthNumber})
                    </button>
                    <span className="text-[11px] font-mono-tabular text-[#6B829E]">
                      {new Date(r.createdAt).toLocaleDateString('uz-UZ')}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-[#102C50]">
                    {INQUIRY_DECISION_LABELS_UZ[r.decision]}
                  </div>
                  <p className="text-xs text-[#4A607A] leading-relaxed">{r.notes}</p>
                  <div className="text-[11px] text-[#6B829E]">Masʼul: {r.reviewerName}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-[#DCE7F3] rounded-xl p-6 space-y-4">
          <h2 className="text-base font-bold text-[#102C50] flex items-center gap-2">
            <ScanFace className="w-4 h-4 text-[#2878C7]" />
            Demo tasvir tekşiruvi qarorlari ({faceReviews.length})
          </h2>
          {loading ? (
            <p className="text-xs text-[#4A607A]">Yuklanmoqda...</p>
          ) : faceReviews.length === 0 ? (
            <p className="text-xs text-[#4A607A]">Demo tasvir qarorlari mavjud emas.</p>
          ) : (
            <div className="space-y-3">
              {faceReviews.map((f) => (
                <div
                  key={f.id}
                  className="p-4 rounded-lg border border-[#DCE7F3] bg-[#F9FBFE] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#102C50]">{f.fileName}</span>
                    <span className="text-[11px] font-mono-tabular text-[#6B829E]">
                      {new Date(f.createdAt).toLocaleDateString('uz-UZ')}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-[#2878C7]">
                    {f.reviewDecision || 'Qaror kutilmoqda'}
                  </div>
                  {f.reviewNote && <p className="text-xs text-[#4A607A]">{f.reviewNote}</p>}
                  <div className="text-[11px] text-[#6B829E]">
                    Tahlilçi: {f.analyzedByName}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
