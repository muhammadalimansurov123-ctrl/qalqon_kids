import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  CheckCircle2,
  FileCheck2,
  Flag,
  Gavel,
  ImagePlus,
  Printer,
  ScanFace,
  Search,
  ShieldAlert,
  VideoOff,
  XCircle,
} from 'lucide-react';
import { BirthCertificateCard, BirthCertificateModal } from '../../components/BirthCertificateCard.tsx';
import { DecisionModal } from '../../components/DecisionModal.tsx';
import { SafeImage } from '../../components/SafeImage.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import {
  OFFICER_DECISION_TYPE_LABELS_UZ,
  type DemoFaceAnalysisResult,
  type DemoFaceCandidate,
  type IncidentInquiry,
  type OfficerDecisionType,
} from '../../types.ts';

interface QueryImageFile {
  name: string;
  mimeType: string;
  size: number;
  base64Data: string;
  previewDataUrl: string;
}

interface LeDemoFaceAnalysisPageProps {
  onNavigate?: (path: string) => void;
  onSuccessToast: (msg: string) => void;
}

const REQUIRED_DISCLAIMER =
  'Bu natija sunʼiy test maʼlumotlariga asoslangan. Haqiqiy biometrik identifikatsiya amalga oşirilmaydi.';

function CircularGauge({ value, label }: { value: number; label: string }) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  const strokeColor =
    clamped >= 72 ? '#16A37A' : clamped >= 45 ? '#E9A23B' : '#64748B';

  return (
    <div className="flex flex-col items-center justify-center py-2">
      <div className="relative w-32 h-32 flex items-center justify-center">
        <svg className="w-32 h-32 -rotate-90" viewBox="0 0 112 112" aria-label={label}>
          <circle
            cx="56"
            cy="56"
            r={radius}
            fill="none"
            stroke="#1E3A5F"
            strokeWidth="8"
          />
          <circle
            cx="56"
            cy="56"
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-500 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold font-mono-tabular text-white">
            {clamped}%
          </span>
          <span className="text-[10px] font-mono-tabular text-[#8EB0D9] mt-0.5">
            0 — 100
          </span>
        </div>
      </div>
      <span className="text-[11px] font-bold tracking-wider uppercase text-[#C7D9F0] mt-1">
        {label}
      </span>
    </div>
  );
}

export const LeDemoFaceAnalysisPage: React.FC<LeDemoFaceAnalysisPageProps> = ({
  onNavigate,
  onSuccessToast,
}) => {
  const { session } = useAuth();
  const { t } = useLanguage();
  const c = t.comparison;

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [datasetCount, setDatasetCount] = useState<number>(0);
  const [photoCount, setPhotoCount] = useState<number>(0);
  const [history, setHistory] = useState<DemoFaceAnalysisResult[]>([]);
  const [inquiries, setInquiries] = useState<IncidentInquiry[]>([]);
  const [selectedInquiryId, setSelectedInquiryId] = useState<string>('');
  const [selectedFile, setSelectedFile] = useState<QueryImageFile | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [running, setRunning] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [activeResult, setActiveResult] = useState<DemoFaceAnalysisResult | null>(null);
  const [inspectedCandidate, setInspectedCandidate] = useState<DemoFaceCandidate | null>(null);
  const [reviewNote, setReviewNote] = useState('');
  const [savingDecision, setSavingDecision] = useState(false);
  const [certModalOpen, setCertModalOpen] = useState(false);
  const [decisionModalOpen, setDecisionModalOpen] = useState(false);
  const [decisionInitialType, setDecisionInitialType] =
    useState<OfficerDecisionType>('MISSING_SEARCH');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!running) {
      setElapsedSec(0);
      return;
    }
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const loadWorkspace = async () => {
    if (!session?.token) return;
    try {
      const [faceRes, inqRes] = await Promise.all([
        apiRequest<{
          datasetCount?: number;
          photoCount?: number;
          dataset: DemoFaceCandidate[];
          history: DemoFaceAnalysisResult[];
        }>('/api/demo-face-analysis', { token: session.token }),
        apiRequest<{ items: IncidentInquiry[] }>('/api/inquiries', { token: session.token }),
      ]);
      setDatasetCount(faceRes.datasetCount ?? faceRes.dataset.length);
      setPhotoCount(faceRes.photoCount ?? faceRes.dataset.length);
      setHistory(faceRes.history);
      setInquiries(inqRes.items);
      if (!selectedInquiryId && inqRes.items[0]) {
        setSelectedInquiryId(inqRes.items[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo tahlil modulini yuklaşda xatolik.');
    }
  };

  useEffect(() => {
    void loadWorkspace();
  }, [session?.token]);

  useEffect(() => {
    if (activeResult?.candidates?.[0]) {
      setInspectedCandidate(activeResult.candidates[0]);
    } else {
      setInspectedCandidate(null);
    }
  }, [activeResult]);

  const handleFileSelect = (file: File) => {
    setError(null);
    const mime = file.type.toLowerCase() === 'image/jpg' ? 'image/jpeg' : file.type.toLowerCase();
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(mime)) {
      setError('Faqat JPG, JPEG, PNG yoki WebP formatidagi rasm yuklang.');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError('Tasvir hajmi 8 MB dan oşmasligi kerak.');
      return;
    }

    stopCamera();
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new Image();
      img.onload = () => {
        const maxSide = Math.max(img.width, img.height);
        // Keep compact exact files untouched for instant hash-match; downscale larger photos to <= 640px for fast AI vision
        if (file.size <= 250_000 && maxSide <= 720) {
          const base64Data = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
          setSelectedFile({
            name: file.name,
            mimeType: mime,
            size: file.size,
            base64Data,
            previewDataUrl: dataUrl,
          });
          return;
        }
        const scale = Math.min(1, 640 / maxSide);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          const base64Data = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
          setSelectedFile({
            name: file.name,
            mimeType: mime,
            size: file.size,
            base64Data,
            previewDataUrl: dataUrl,
          });
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const optimizedUrl = canvas.toDataURL('image/jpeg', 0.82);
        const optimizedB64 = optimizedUrl.split(',')[1] || '';
        setSelectedFile({
          name: file.name,
          mimeType: 'image/jpeg',
          size: Math.round((optimizedB64.length * 3) / 4),
          base64Data: optimizedB64,
          previewDataUrl: optimizedUrl,
        });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleOpenCamera = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError(c.cameraError);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => {});
        }
      });
    } catch {
      setError(c.cameraError);
      stopCamera();
    }
  };

  const handleCaptureFromCamera = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;
    const maxSide = Math.max(video.videoWidth, video.videoHeight);
    const scale = Math.min(1, 640 / maxSide);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
    canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.84);
    const base64Data = dataUrl.split(',')[1] || '';
    setSelectedFile({
      name: `camera_capture_${Date.now()}.jpg`,
      mimeType: 'image/jpeg',
      size: Math.round((base64Data.length * 3) / 4),
      base64Data,
      previewDataUrl: dataUrl,
    });
    stopCamera();
  };

  const handleRunSimulation = async () => {
    if (!session?.token || !selectedFile) return;
    setRunning(true);
    setError(null);
    try {
      const res = await apiRequest<{ result: DemoFaceAnalysisResult }>('/api/demo-face-analysis', {
        method: 'POST',
        token: session.token,
        body: {
          fileName: selectedFile.name,
          mimeType: selectedFile.mimeType,
          base64Data: selectedFile.base64Data,
          inquiryId: selectedInquiryId || undefined,
        },
      });
      setActiveResult(res.result);
      setHistory((prev) => [res.result, ...prev]);
      onSuccessToast('Tasvir qiyoslaş natijalari şakllantirildi (Demo rejim).');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo tahlilni bajarişda xatolik.');
    } finally {
      setRunning(false);
    }
  };

  const handleDecision = async (
    decision: 'ACCEPT_FOR_INQUIRY' | 'FLAG_FOR_REVIEW' | 'NO_MATCH_CONFIRMED',
  ) => {
    if (!session?.token || !activeResult) return;
    setSavingDecision(true);
    setError(null);
    try {
      const res = await apiRequest<{ result: DemoFaceAnalysisResult }>(
        `/api/demo-face-analysis/${activeResult.id}/decision`,
        {
          method: 'PATCH',
          token: session.token,
          body: {
            reviewDecision: decision,
            reviewNote:
              reviewNote.trim() || 'Inspektor tomonidan demo natija qölda körib çiqildi.',
            inquiryId: selectedInquiryId || activeResult.inquiryId,
          },
        },
      );
      setActiveResult(res.result);
      setHistory((prev) => prev.map((item) => (item.id === res.result.id ? res.result : item)));
      onSuccessToast('Qölda körib çiqiş qarori saqlandi va auditga yozildi.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Qarorni saqlaşda xatolik.');
    } finally {
      setSavingDecision(false);
    }
  };

  const topScore = inspectedCandidate?.simulatedConfidence ?? 0;
  const methodDisplay =
    activeResult?.analysisMethod === 'GEMINI_INVARIANT_VISION'
      ? c.methodGemini
      : activeResult?.analysisMethod === 'EXACT_HASH'
        ? c.methodExact
        : c.methodFallback;

  const statusDisplay = running
    ? c.statusAnalyzing
    : cameraActive
      ? c.statusCameraActive
      : activeResult
        ? activeResult.candidates.some((item) => item.isExactDemoAssetMatch)
          ? c.statusFound
          : c.statusReviewNeeded
        : selectedFile
          ? c.statusImageReady
          : c.statusIdle;

  return (
    <div className="space-y-6">
      <div>
        <div className="inline-flex items-center gap-2 text-xs font-bold text-[#2878C7] uppercase tracking-wider mb-1">
          <ScanFace className="w-4 h-4" />
          <span>{c.kicker}</span>
        </div>
        <h1 className="text-2xl font-bold text-[#102C50]">{c.title}</h1>
      </div>

      {/* Mandatory Exact Disclaimer Banner */}
      <div className="bg-[#FDF5E7] border border-[#F3D7A4] rounded-xl p-4 flex items-start gap-3 text-sm text-[#7D4F09]">
        <AlertTriangle className="w-5 h-5 text-[#E9A23B] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-bold text-[#102C50]">{REQUIRED_DISCLAIMER}</p>
          <p className="text-xs leading-relaxed">
            Uşbu bölim sunʼiy test rasmlari hamda taʼlim muassasalari kiritgan fiktiv demo profillar
            örtasida qiyoslaş jarayonini namoyiş etadi. Haqiqiy biometrik maʼlumotlar yiğilmaydi va
            taşqi davlat kameralari ulangan emas.
          </p>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-[#FDECEC] border border-[#F5C0C0] text-sm text-[#B53232]">
          {error}
        </div>
      )}

      {/* Side-by-Side Comparison Console (Clean QALQON KIDS Navy Edition) */}
      <section className="bg-[#0E2646] border border-[#1E4474] rounded-2xl p-6 text-white space-y-6">
        <div className="text-center border-b border-[#1E4474] pb-4">
          <h2 className="text-lg font-bold tracking-wide text-white">{c.consoleTitle}</h2>
          <p className="text-xs text-[#9BB9DF] mt-1 max-w-2xl mx-auto">{c.consoleSubtitle}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Panel: Matched Registry Student Image + Metadata */}
          <div className="lg:col-span-4 space-y-3">
            <div className="text-center text-xs font-bold tracking-wider text-[#C7D9F0] uppercase">
              {c.leftPanelTitle}
            </div>
            <div className="h-64 rounded-xl border border-[#2878C7]/60 bg-[#091B33] overflow-hidden flex items-center justify-center relative">
              {inspectedCandidate ? (
                <>
                  <SafeImage
                    src={inspectedCandidate.portraitUrl}
                    alt={inspectedCandidate.fullName}
                    className="w-full h-full object-cover"
                  />
                  {activeResult && inspectedCandidate.simulatedConfidence > 0 && (
                    <span
                      className={`absolute top-2.5 left-2.5 px-2.5 py-1 rounded-md text-[11px] font-semibold border backdrop-blur-sm ${
                        inspectedCandidate.isExactDemoAssetMatch
                          ? 'bg-[#0D3B2E]/90 border-[#16A37A] text-[#86EFAC]'
                          : 'bg-[#3D2A0D]/90 border-[#E9A23B] text-[#FCD34D]'
                      }`}
                    >
                      {inspectedCandidate.isExactDemoAssetMatch
                        ? c.confirmedMatchBadge
                        : c.closestTraitsBadge}
                    </span>
                  )}
                </>
              ) : (
                <p className="text-xs text-[#7B9EC7] px-6 text-center">{c.leftPlaceholder}</p>
              )}
            </div>
            <div className="rounded-xl border border-[#1E4474] bg-[#123057] p-3.5 space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#8EB0D9]">{c.fieldFullName}</span>
                <span className="font-semibold text-white truncate">
                  {inspectedCandidate?.fullName || '---'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#8EB0D9]">{c.fieldCodeClass}</span>
                <span className="font-mono-tabular text-[#7DD3FC] truncate">
                  {inspectedCandidate
                    ? `${inspectedCandidate.studentCode} · ${inspectedCandidate.className}`
                    : '---'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#8EB0D9]">{c.fieldInstitution}</span>
                <span className="text-[#E2ECF7] truncate max-w-[200px]">
                  {inspectedCandidate?.institutionName || '---'}
                </span>
              </div>
              {inspectedCandidate && (
                <>
                  <div className="flex items-start justify-between gap-2 pt-1 border-t border-[#1E4474]">
                    <span className="text-[#8EB0D9] shrink-0">Manzil:</span>
                    <span className="text-[#E2ECF7] text-right line-clamp-2">
                      {inspectedCandidate.homeAddress ||
                        inspectedCandidate.birthCertificate?.homeAddress ||
                        '---'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#8EB0D9] shrink-0">Otasi:</span>
                    <span className="text-[#E2ECF7] truncate max-w-[200px]">
                      {inspectedCandidate.birthCertificate?.fatherName || '---'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#8EB0D9] shrink-0">Onasi:</span>
                    <span className="text-[#E2ECF7] truncate max-w-[200px]">
                      {inspectedCandidate.birthCertificate?.motherName || '---'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#8EB0D9] shrink-0">Telefon:</span>
                    <span className="font-mono-tabular text-[#86EFAC] truncate max-w-[200px]">
                      {inspectedCandidate.guardianContact || '---'}
                    </span>
                  </div>
                </>
              )}
              {inspectedCandidate?.comparisonNote && (
                <div className="pt-2 mt-1.5 border-t border-[#1E4474]">
                  <div className="text-[11px] font-semibold text-[#9BB9DF] mb-0.5">
                    {c.traitsLabel}
                  </div>
                  <p className="text-[11px] leading-relaxed text-[#E2ECF7]">
                    {inspectedCandidate.comparisonNote}
                  </p>
                </div>
              )}
              {inspectedCandidate && (
                <div className="pt-2.5 mt-2 border-t border-[#1E4474] grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={!inspectedCandidate.birthCertificate}
                    onClick={() => setCertModalOpen(true)}
                    className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-[#16A37A]/20 border border-[#16A37A]/60 hover:bg-[#16A37A]/35 disabled:opacity-40 text-[#86EFAC] text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <FileCheck2 className="w-3.5 h-3.5" />
                    Guvohnoma
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDecisionInitialType('MISSING_SEARCH');
                      setDecisionModalOpen(true);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-[#2878C7] hover:bg-[#1F63A8] text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <Gavel className="w-3.5 h-3.5" />
                    Qaror çiqariş
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Center Panel: Controls + Circular Gauge */}
          <div className="lg:col-span-4 flex flex-col items-center justify-center space-y-3.5 pt-2">
            <div className="w-full">
              <label className="block text-[11px] font-semibold text-[#9BB9DF] mb-1">
                {c.inquiryLabel}
              </label>
              <select
                value={selectedInquiryId}
                onChange={(e) => setSelectedInquiryId(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#2B5385] rounded-lg bg-[#123057] text-white focus:outline-none focus:border-[#38BDF8]"
              >
                <option value="">{c.noInquiryOption}</option>
                {inquiries.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.incidentRef} — {i.legalAuthNumber}
                  </option>
                ))}
              </select>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFileSelect(f);
                e.target.value = '';
              }}
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={running}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-[#2878C7] bg-[#14396B] hover:bg-[#1B4A8A] text-white text-xs font-bold tracking-wide transition-colors cursor-pointer whitespace-nowrap"
            >
              <ImagePlus className="w-4 h-4 text-[#7DD3FC]" />
              {c.uploadBtn}
            </button>

            {!cameraActive ? (
              <button
                type="button"
                onClick={() => void handleOpenCamera()}
                disabled={running}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-[#2B5385] bg-[#123057] hover:bg-[#1A4378] text-white text-xs font-bold tracking-wide transition-colors cursor-pointer whitespace-nowrap"
              >
                <Camera className="w-4 h-4 text-[#7DD3FC]" />
                {c.openCameraBtn}
              </button>
            ) : (
              <div className="w-full grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleCaptureFromCamera}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#16A37A] hover:bg-[#128664] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  <Camera className="w-3.5 h-3.5" />
                  {c.capturePhotoBtn}
                </button>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-[#F5C0C0]/40 bg-[#4A1F28] hover:bg-[#622633] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  <VideoOff className="w-3.5 h-3.5" />
                  {c.closeCameraBtn}
                </button>
              </div>
            )}

            <button
              type="button"
              disabled={!selectedFile || running || cameraActive}
              onClick={() => void handleRunSimulation()}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#2878C7] hover:bg-[#1F63A8] disabled:opacity-45 text-white text-xs font-bold tracking-wide transition-colors cursor-pointer whitespace-nowrap"
            >
              <Search className="w-4 h-4" />
              {running ? `${c.searchingBtn}${elapsedSec > 0 ? ` (${elapsedSec}s)` : ''}` : c.searchBtn}
            </button>

            <CircularGauge value={topScore} label={c.matchLevel} />
          </div>

          {/* Right Panel: Query Image / Live Camera Viewfinder + Status Box */}
          <div className="lg:col-span-4 space-y-3">
            <div className="text-center text-xs font-bold tracking-wider text-[#86EFAC] uppercase">
              {c.rightPanelTitle}
            </div>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const f = e.dataTransfer.files?.[0];
                if (f) handleFileSelect(f);
              }}
              className={`h-64 rounded-xl border bg-[#091B33] overflow-hidden flex items-center justify-center relative transition-colors ${
                isDragging ? 'border-[#16A37A]' : 'border-[#16A37A]/70'
              }`}
            >
              {/* Clean Viewfinder Corner Brackets */}
              <span className="pointer-events-none absolute top-3 left-3 w-5 h-5 border-t-2 border-l-2 border-[#16A37A] rounded-tl-sm z-10" />
              <span className="pointer-events-none absolute top-3 right-3 w-5 h-5 border-t-2 border-r-2 border-[#16A37A] rounded-tr-sm z-10" />
              <span className="pointer-events-none absolute bottom-3 left-3 w-5 h-5 border-b-2 border-l-2 border-[#16A37A] rounded-bl-sm z-10" />
              <span className="pointer-events-none absolute bottom-3 right-3 w-5 h-5 border-b-2 border-r-2 border-[#16A37A] rounded-br-sm z-10" />

              {cameraActive ? (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
              ) : selectedFile?.previewDataUrl ? (
                <img
                  src={selectedFile.previewDataUrl}
                  alt={selectedFile.name}
                  className="w-full h-full object-contain bg-[#091B33]"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs text-[#7B9EC7] hover:text-white px-6 text-center cursor-pointer"
                >
                  {c.rightPlaceholder}
                </button>
              )}
            </div>

            <div className="rounded-xl border border-[#1E4474] bg-[#123057] p-3.5 space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#8EB0D9]">{c.statusLabel}</span>
                <span className="font-semibold text-[#86EFAC] truncate">{statusDisplay}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#8EB0D9]">{c.methodLabel}</span>
                <span className="text-white truncate">{methodDisplay}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#8EB0D9]">{c.lastMatchLabel}</span>
                <span className="font-mono-tabular text-[#7DD3FC] truncate">
                  {inspectedCandidate
                    ? `${inspectedCandidate.studentCode} (${inspectedCandidate.simulatedConfidence}%)`
                    : '---'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Full-width Search Results, General Information & Inline Birth Certificate (Registry stays hidden) */}
      <div className="space-y-6">
          {activeResult ? (
            <div className="bg-white border border-[#DCE7F3] rounded-xl p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#EAF2FA]">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#2878C7]">
                    DEMO SIMULYATSIYA NATIJALARI
                  </span>
                  <h2 className="text-lg font-bold text-[#102C50] mt-0.5">
                    Fayl: {activeResult.fileName}
                  </h2>
                </div>
                <span className="text-xs font-mono-tabular text-[#6B829E]">
                  {new Date(activeResult.createdAt).toLocaleString('uz-UZ')}
                </span>
              </div>

              {activeResult.analysisSummary && (
                <div className="p-3 rounded-lg bg-[#EAF2FA] border border-[#BFD6EE] text-xs text-[#123B70] flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 text-[#2878C7] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold">{activeResult.analysisSummary}</div>
                    <div className="text-[11px] text-[#4A607A] mt-0.5">
                      {activeResult.disclaimer}
                    </div>
                  </div>
                </div>
              )}

              {activeResult.candidates.some((item) => item.isExactDemoAssetMatch) ? (
                <div className="p-4 rounded-xl bg-[#E8F7F2] border border-[#B6E6D6] text-xs text-[#127A5B] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold block">{c.foundBannerTitle}</span>
                      <span className="text-[11px]">{c.foundBannerDesc}</span>
                    </div>
                  </div>
                  {onNavigate && (
                    <button
                      type="button"
                      onClick={() => {
                        const top = activeResult.candidates.find(
                          (item) => item.isExactDemoAssetMatch,
                        );
                        if (top) {
                          onNavigate(
                            `/le/inquiries/new?studentCode=${encodeURIComponent(top.studentCode)}&institutionId=${encodeURIComponent(top.institutionId || 'inst-school-1')}`,
                          );
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#123B70] hover:bg-[#0D2C54] text-white text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>{c.openInquiryBtn}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-[#FDF5E7] border border-[#F3D7A4] text-xs text-[#7D4F09] flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-[#E9A23B] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-[#102C50] block">{c.noMatchBannerTitle}</span>
                    <span className="text-[11px] leading-relaxed block mt-0.5">
                      {activeResult.analysisSummary}
                    </span>
                  </div>
                </div>
              )}

              {/* General Information & Inline Birth Certificate for Inspected/Matched Person */}
              {inspectedCandidate && (
                <div className="rounded-2xl border border-[#BFD6EE] bg-[#F6F9FD] p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#2878C7]">
                        Umumiy maʼlumotlar
                      </span>
                      <h3 className="text-base font-bold text-[#102C50]">
                        {inspectedCandidate.fullName} ({inspectedCandidate.studentCode})
                      </h3>
                    </div>
                    {inspectedCandidate.birthCertificate && (
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#D5E2F0] hover:bg-[#EAF2FA] text-[#123B70] text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        Çop etiş
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 bg-white border border-[#DCE7F3] rounded-xl p-4 text-xs">
                    <div className="sm:col-span-2">
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#6B829E]">
                        Yaşaş manzili
                      </span>
                      <span className="font-semibold text-[#102C50] mt-0.5 block">
                        {inspectedCandidate.homeAddress ||
                          inspectedCandidate.birthCertificate?.homeAddress ||
                          'Körsatilmagan'}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#6B829E]">
                        Tuğilgan sana / Sinf
                      </span>
                      <span className="font-mono-tabular font-semibold text-[#102C50] mt-0.5 block">
                        {inspectedCandidate.dateOfBirth || '---'} · {inspectedCandidate.className}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#6B829E]">
                        Ota-ona telefon raqami
                      </span>
                      <span className="font-mono-tabular font-bold text-[#127A5B] mt-0.5 block">
                        {inspectedCandidate.guardianContact || 'Körsatilmagan'}
                      </span>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#6B829E]">
                        Otasining F.I.Ş.
                      </span>
                      <span className="font-semibold text-[#102C50] mt-0.5 block">
                        {inspectedCandidate.birthCertificate?.fatherName || 'Körsatilmagan'}
                      </span>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#6B829E]">
                        Onasining F.I.Ş.
                      </span>
                      <span className="font-semibold text-[#102C50] mt-0.5 block">
                        {inspectedCandidate.birthCertificate?.motherName || 'Körsatilmagan'}
                      </span>
                    </div>
                  </div>

                  {inspectedCandidate.birthCertificate && (
                    <BirthCertificateCard
                      certificate={inspectedCandidate.birthCertificate}
                      studentCode={inspectedCandidate.studentCode}
                      photoUrl={inspectedCandidate.portraitUrl}
                      institutionName={inspectedCandidate.institutionName}
                      homeAddress={inspectedCandidate.homeAddress}
                      guardianContact={inspectedCandidate.guardianContact}
                    />
                  )}
                </div>
              )}

              {/* Simulated Candidates */}
              <div className="space-y-3">
                {activeResult.candidates.map((cand) => (
                  <button
                    type="button"
                    key={cand.candidateId}
                    onClick={() => setInspectedCandidate(cand)}
                    className={`w-full text-left p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer transition-colors ${
                      inspectedCandidate?.candidateId === cand.candidateId
                        ? 'ring-2 ring-[#2878C7]'
                        : ''
                    } ${
                      cand.isExactDemoAssetMatch
                        ? 'border-[#16A37A] bg-[#F2FBF8]'
                        : 'border-[#DCE7F3] bg-[#F9FBFE]'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-lg overflow-hidden border border-[#DCE7F3] shrink-0">
                        <SafeImage
                          src={cand.portraitUrl}
                          alt={cand.fullName}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-[#102C50]">{cand.fullName}</span>
                          {cand.isExactDemoAssetMatch && (
                            <span className="text-[11px] font-semibold text-[#127A5B]">
                              · Bazada mavjud
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-mono-tabular text-[#2878C7] mt-0.5">
                          {cand.studentCode} · {cand.className}
                        </div>
                        <div className="text-xs text-[#4A607A] mt-0.5">{cand.institutionName}</div>
                        {cand.comparisonNote && (
                          <div className="text-[11px] text-[#355378] mt-1">{cand.comparisonNote}</div>
                        )}
                      </div>
                    </div>

                    <div className="sm:text-right shrink-0">
                      <div className="text-[11px] font-medium text-[#6B829E]">
                        {c.matchLevel}
                      </div>
                      <div className="text-xl font-bold font-mono-tabular text-[#123B70]">
                        {cand.simulatedConfidence}%
                      </div>
                      <div
                        className={`text-[11px] font-medium ${
                          cand.isExactDemoAssetMatch ? 'text-[#127A5B]' : 'text-[#2878C7]'
                        }`}
                      >
                        {cand.matchLabel}
                      </div>
                    </div>
                  </button>
                ))}
              </div>

              {/* Manual Review Decision Interface */}
              <div className="pt-4 border-t border-[#DCE7F3] space-y-3">
                <h3 className="text-sm font-bold text-[#102C50]">{c.decisionTitle}</h3>
                <textarea
                  rows={2}
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  placeholder={c.decisionPlaceholder}
                  className="w-full px-3 py-2 text-xs border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
                />
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    disabled={savingDecision}
                    onClick={() => void handleDecision('ACCEPT_FOR_INQUIRY')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#16A37A] hover:bg-[#128664] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {c.approveBtn}
                  </button>
                  <button
                    type="button"
                    disabled={savingDecision}
                    onClick={() => void handleDecision('FLAG_FOR_REVIEW')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#E9A23B] hover:bg-[#D18D2A] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    {c.flagBtn}
                  </button>
                  <button
                    type="button"
                    disabled={savingDecision}
                    onClick={() => void handleDecision('NO_MATCH_CONFIRMED')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#F5C0C0] bg-[#FDECEC] hover:bg-[#FADADA] text-[#B53232] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    {c.noMatchBtn}
                  </button>
                </div>

                {activeResult.reviewDecision && (
                  <div className="p-3 rounded-lg bg-[#E8F7F2] border border-[#B6E6D6] text-xs text-[#127A5B]">
                    Saqlangan qaror: <strong>{activeResult.reviewDecision}</strong> ·{' '}
                    {activeResult.reviewedByName} ({activeResult.reviewNote})
                  </div>
                )}

                {inspectedCandidate && (
                  <div className="pt-4 mt-2 border-t border-[#DCE7F3] space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#123B70]">
                        Aniqlangan şaxs böyiça rasmiy qaror çiqariş (5 ta bölim)
                      </h4>
                      {inspectedCandidate.birthCertificate && (
                        <button
                          type="button"
                          onClick={() => setCertModalOpen(true)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#16A37A] hover:underline cursor-pointer"
                        >
                          <FileCheck2 className="w-3.5 h-3.5" />
                          Guvohnomani köriş ({inspectedCandidate.birthCertificate.seriesNumber})
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(
                        [
                          'MISSING_SEARCH',
                          'CASE_OPENING',
                          'GUARDIAN_NOTIFY',
                          'PROTECTION_REFERRAL',
                          'ADDITIONAL_CHECK',
                        ] as OfficerDecisionType[]
                      ).map((dt) => (
                        <button
                          key={dt}
                          type="button"
                          onClick={() => {
                            setDecisionInitialType(dt);
                            setDecisionModalOpen(true);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#BFD6EE] bg-[#F6F9FD] hover:bg-[#EAF2FA] text-[#123B70] text-[11px] font-semibold cursor-pointer"
                        >
                          <Gavel className="w-3 h-3 text-[#2878C7]" />
                          {OFFICER_DECISION_TYPE_LABELS_UZ[dt]}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white border border-[#DCE7F3] rounded-xl p-10 text-center space-y-2 text-sm text-[#4A607A]">
              <p>
                Yuqoridagi qiyoslaş konsoli orqali test tasvirini yuklang yoki kameradan surat olib{' '}
                <strong>«{c.searchBtn}»</strong> tugmasini bosing.
              </p>
              {datasetCount > 0 && (
                <p className="text-xs text-[#6B829E]">
                  Qidiruv serverdagi yaşirin bazadagi <strong>{datasetCount} ta</strong> yozuv
                  {photoCount > 0 && (
                    <>
                      {' '}
                      (<strong>{photoCount} ta</strong> noyob, takrorlanmagan surat)
                    </>
                  )}{' '}
                  böyiça bajariladi. Topilgan şaxsning umumiy maʼlumotlari, manzili, ota-onasi,
                  telefon raqami va tuğilganlik guvohnomasi şu yerda körsatiladi.
                </p>
              )}
            </div>
          )}

          {/* Previous Demo Runs */}
          {history.length > 0 && (
            <div className="bg-white border border-[#DCE7F3] rounded-xl p-6 space-y-3">
              <h3 className="text-sm font-bold text-[#102C50]">
                {c.historyTitle} ({history.length})
              </h3>
              <div className="space-y-2">
                {history.slice(0, 5).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveResult(item)}
                    className={`w-full text-left p-3 rounded-lg border text-xs flex items-center justify-between gap-3 cursor-pointer ${
                      activeResult?.id === item.id
                        ? 'border-[#2878C7] bg-[#EAF2FA]'
                        : 'border-[#DCE7F3] hover:bg-[#F6F9FD]'
                    }`}
                  >
                    <div>
                      <span className="font-semibold text-[#102C50]">{item.fileName}</span>
                      <span className="text-[#4A607A] block mt-0.5">
                        {item.reviewDecision || 'Qaror kutilmoqda'}
                      </span>
                    </div>
                    <span className="font-mono-tabular text-[#6B829E]">
                      {new Date(item.createdAt).toLocaleDateString('uz-UZ')}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
      </div>
      <BirthCertificateModal
        open={certModalOpen}
        onClose={() => setCertModalOpen(false)}
        certificate={inspectedCandidate?.birthCertificate || null}
        studentCode={inspectedCandidate?.studentCode}
        photoUrl={inspectedCandidate?.portraitUrl}
        institutionName={inspectedCandidate?.institutionName}
        homeAddress={inspectedCandidate?.homeAddress}
        guardianContact={inspectedCandidate?.guardianContact}
      />

      <DecisionModal
        open={decisionModalOpen}
        onClose={() => setDecisionModalOpen(false)}
        student={
          inspectedCandidate
            ? {
                id: inspectedCandidate.candidateId,
                studentCode: inspectedCandidate.studentCode,
                fullName: inspectedCandidate.fullName,
                institutionName: inspectedCandidate.institutionName,
                photoUrl: inspectedCandidate.portraitUrl,
              }
            : null
        }
        initialType={decisionInitialType}
        analysisId={activeResult?.id}
        onCreated={(dec) => {
          onSuccessToast(`Qaror rasmiylaştirildi: ${dec.decisionRef}`);
          if (onNavigate) onNavigate('/le/decisions');
        }}
      />
    </div>
  );
};
