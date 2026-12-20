import React, { useRef, useState } from 'react';
import {
  FileImage,
  FileText,
  RefreshCw,
  Trash2,
  UploadCloud,
  AlertCircle,
} from 'lucide-react';

export interface SelectedUploadFile {
  file: File;
  name: string;
  mimeType: string;
  size: number;
  base64Data: string;
  previewDataUrl?: string;
  textSnippet?: string;
}

interface DocumentDropzoneProps {
  selectedFile: SelectedUploadFile | null;
  onFileSelected: (file: SelectedUploadFile | null) => void;
  maxSizeMb?: number;
  uploadProgress?: number | null;
  processingLabel?: string | null;
  disabled?: boolean;
  compact?: boolean;
  imagesOnly?: boolean;
  helperText?: string;
}

const ACCEPTED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/pdf',
  'text/plain',
]);

const IMAGE_ONLY_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const EXTENSION_MIME_MAP: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  pdf: 'application/pdf',
  txt: 'text/plain',
};

export const DocumentDropzone: React.FC<DocumentDropzoneProps> = ({
  selectedFile,
  onFileSelected,
  maxSizeMb = 8,
  uploadProgress = null,
  processingLabel = null,
  disabled = false,
  compact = false,
  imagesOnly = false,
  helperText,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const resolveMimeType = (file: File): string => {
    if (file.type === 'image/jpg') return 'image/jpeg';
    if (file.type && ACCEPTED_MIME_TYPES.has(file.type)) return file.type;
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    return EXTENSION_MIME_MAP[ext] || file.type || '';
  };

  const processFile = (file: File) => {
    setValidationError(null);
    const mimeType = resolveMimeType(file);
    const allowedSet = imagesOnly ? IMAGE_ONLY_MIME_TYPES : ACCEPTED_MIME_TYPES;
    if (!allowedSet.has(mimeType)) {
      setValidationError(
        imagesOnly
          ? 'Fayl turi qöllab-quvvatlanmaydi. Faqat JPG, JPEG, PNG yoki WebP tasvir yuklang.'
          : 'Fayl turi qöllab-quvvatlanmaydi. Faqat JPG, JPEG, PNG, WebP, PDF yoki TXT yuklang.',
      );
      return;
    }

    const maxBytes = maxSizeMb * 1024 * 1024;
    if (file.size === 0) {
      setValidationError('Tanlangan fayl böş.');
      return;
    }
    if (file.size > maxBytes) {
      setValidationError(`Fayl hajmi ${maxSizeMb} MB dan oşmasligi şart.`);
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => {
      setValidationError('Faylni öqişda xatolik yuz berdi.');
    };
    reader.onload = () => {
      const resultStr = String(reader.result || '');
      const base64Data = resultStr.includes(',') ? resultStr.split(',')[1] : resultStr;
      const isImage = mimeType.startsWith('image/');
      let textSnippet: string | undefined;
      if (mimeType === 'text/plain') {
        try {
          textSnippet = decodeURIComponent(escape(atob(base64Data))).slice(0, 300);
        } catch {
          textSnippet = undefined;
        }
      }

      onFileSelected({
        file,
        name: file.name,
        mimeType,
        size: file.size,
        base64Data,
        previewDataUrl: isImage ? resultStr : undefined,
        textSnippet,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
    if (disabled) return;
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const openFilePicker = () => {
    if (!disabled) {
      inputRef.current?.click();
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes >= 1024 * 1024) {
      return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    }
    return `${(bytes / 1024).toFixed(1)} KB`;
  };

  return (
    <div className="space-y-3">
      <input
        ref={inputRef}
        type="file"
        disabled={disabled}
        accept={
          imagesOnly
            ? '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp'
            : '.jpg,.jpeg,.png,.webp,.pdf,.txt,image/jpeg,image/png,image/webp,application/pdf,text/plain'
        }
        onChange={handleInputChange}
        className="hidden"
      />

      {!selectedFile ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled) setDragging(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setDragging(false);
          }}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-xl transition-colors text-center ${
            compact ? 'p-5' : 'p-7'
          } ${
            dragging
              ? 'border-[#2878C7] bg-[#EAF2FA]'
              : 'border-[#BFD6EE] bg-[#F6F9FD] hover:border-[#2878C7]'
          } ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
        >
          <div className="w-11 h-11 rounded-xl bg-white border border-[#DCE7F3] flex items-center justify-center mx-auto mb-3 text-[#2878C7]">
            <UploadCloud className="w-5 h-5" />
          </div>
          <p className="text-sm font-semibold text-[#123B70]">
            {imagesOnly
              ? 'Sun’iy tasvirni şu yerga sudrab taşlang'
              : 'Hujjat tasvirini şu yerga sudrab taşlang'}
          </p>
          <p className="text-xs text-[#4A607A] mt-1">
            {helperText ||
              (imagesOnly
                ? `Qöllab-quvvatlanadigan formatlar: JPG, JPEG, PNG, WebP (maksimal ${maxSizeMb} MB)`
                : `Qöllab-quvvatlanadigan formatlar: JPG, JPEG, PNG, WebP, PDF (maksimal ${maxSizeMb} MB)`)}
          </p>
          <button
            type="button"
            disabled={disabled}
            onClick={openFilePicker}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-white border border-[#D5E2F0] hover:border-[#2878C7] hover:bg-[#EAF2FA] text-xs font-semibold text-[#123B70] rounded-lg transition-colors cursor-pointer"
          >
            Faylni tanlaş
          </button>
        </div>
      ) : (
        <div className="border border-[#DCE7F3] rounded-xl bg-[#F6F9FD] p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              {selectedFile.previewDataUrl ? (
                <img
                  src={selectedFile.previewDataUrl}
                  alt={selectedFile.name}
                  className="w-20 h-20 object-cover rounded-lg border border-[#DCE7F3] bg-white shrink-0"
                />
              ) : (
                <div className="w-16 h-16 rounded-lg border border-[#DCE7F3] bg-white flex items-center justify-center shrink-0 text-[#2878C7]">
                  {selectedFile.mimeType === 'application/pdf' ? (
                    <FileText className="w-7 h-7" />
                  ) : (
                    <FileImage className="w-7 h-7" />
                  )}
                </div>
              )}
              <div className="min-w-0 space-y-1">
                <div className="text-sm font-semibold text-[#123B70] truncate">
                  {selectedFile.name}
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A607A] font-mono-tabular">
                  <span>{selectedFile.mimeType}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatSize(selectedFile.size)}</span>
                </div>
                {selectedFile.textSnippet && (
                  <p className="text-[11px] text-[#4A607A] line-clamp-2 font-mono-tabular">
                    {selectedFile.textSnippet}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={disabled}
                onClick={openFilePicker}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#D5E2F0] hover:border-[#2878C7] text-xs font-semibold text-[#123B70] rounded-lg cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Almaştiriş
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={() => {
                  setValidationError(null);
                  onFileSelected(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#F5C0C0] hover:bg-[#FDECEC] text-xs font-semibold text-[#B53232] rounded-lg cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Olib taşlaş
              </button>
            </div>
          </div>

          {uploadProgress !== null && (
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-xs text-[#123B70]">
                <span className="font-medium">
                  {processingLabel || 'Yopiq saqlaş omboriga yuklanmoqda...'}
                </span>
                <span className="font-mono-tabular font-semibold">{uploadProgress}%</span>
              </div>
              <div className="w-full h-2 bg-[#DCE7F3] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#2878C7] transition-all duration-200"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {validationError && (
        <div className="p-3 rounded-lg bg-[#FDECEC] border border-[#F5C0C0] text-xs text-[#B53232] flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{validationError}</span>
        </div>
      )}
    </div>
  );
};
