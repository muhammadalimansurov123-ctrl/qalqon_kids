import React, { useEffect, useState } from 'react';
import { FileText, Lock, Maximize2, Minimize2 } from 'lucide-react';
import { fetchProtectedBlob } from '../lib/api.ts';

interface ProtectedDocumentPreviewProps {
  documentId: string;
  fileName: string;
  mimeType: string;
  token: string | null;
  previewText?: string;
}

export const ProtectedDocumentPreview: React.FC<ProtectedDocumentPreviewProps> = ({
  documentId,
  fileName,
  mimeType,
  token,
  previewText,
}) => {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [resolvedMime, setResolvedMime] = useState(mimeType);
  const [textContent, setTextContent] = useState<string | null>(previewText || null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;

    async function loadContent() {
      if (!token) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const { blob, mimeType: respMime } = await fetchProtectedBlob(
          `/api/documents/${documentId}/content`,
          token,
        );
        if (!active) return;
        setResolvedMime(respMime || mimeType);
        if (respMime.startsWith('text/')) {
          const text = await blob.text();
          if (active) setTextContent(text);
        } else {
          createdUrl = URL.createObjectURL(blob);
          setObjectUrl(createdUrl);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Hujjat tasvirini yuklab bölmadi.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadContent();
    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [documentId, mimeType, token]);

  if (loading) {
    return (
      <div className="p-6 rounded-xl bg-[#F6F9FD] border border-[#DCE7F3] text-xs text-[#4A607A] text-center">
        Himoyalangan hujjat tasviri yuklanmoqda...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 rounded-xl bg-[#FDECEC] border border-[#F5C0C0] text-xs text-[#B53232]">
        {error}
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-[#DCE7F3] bg-[#F6F9FD] overflow-hidden">
      <div className="px-3.5 py-2.5 bg-white border-b border-[#DCE7F3] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Lock className="w-3.5 h-3.5 text-[#2878C7] shrink-0" />
          <span className="text-xs font-semibold text-[#123B70] truncate">{fileName}</span>
        </div>
        {resolvedMime.startsWith('image/') && objectUrl && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#123B70] bg-[#EAF2FA] rounded-md hover:bg-[#DCE7F3] cursor-pointer"
          >
            {expanded ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
            {expanded ? 'Kiçraytiriş' : 'Kattalaştiriş'}
          </button>
        )}
      </div>

      {resolvedMime.startsWith('image/') && objectUrl ? (
        <div className="p-3 flex justify-center bg-[#EDF3FA]">
          <img
            src={objectUrl}
            alt={fileName}
            className={`rounded-lg border border-[#D5E2F0] bg-white object-contain transition-all ${
              expanded ? 'max-h-[560px] w-full' : 'max-h-72 w-auto'
            }`}
          />
        </div>
      ) : resolvedMime === 'application/pdf' && objectUrl ? (
        <div className="p-3 bg-[#EDF3FA]">
          <object
            data={objectUrl}
            type="application/pdf"
            className="w-full h-72 rounded-lg border border-[#D5E2F0] bg-white"
          >
            <div className="p-6 text-center text-xs text-[#4A607A] space-y-2">
              <FileText className="w-6 h-6 mx-auto text-[#2878C7]" />
              <p>Brauzerda PDF körinişi qöllab-quvvatlanmadi. Hujjatni yuklab olişingiz mumkin.</p>
            </div>
          </object>
        </div>
      ) : (
        <pre className="p-4 text-xs font-mono-tabular whitespace-pre-wrap max-h-64 overflow-y-auto text-[#172B45]">
          {textContent || 'Matnli köriniş mavjud emas.'}
        </pre>
      )}
    </div>
  );
};
