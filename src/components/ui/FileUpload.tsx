import { useState, useRef, useCallback } from 'react';
import { Upload, FileText, Loader2, X, Download, RefreshCw } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import Button from './Button';

interface FileUploadProps {
  label?: string;
  currentUrl: string | null;
  currentFileName?: string;
  bucket: string;
  storagePath: string;
  acceptedTypes: string[];
  acceptExtensions: string;
  maxSizeMb: number;
  onUpload: (url: string) => void;
  onRemove?: () => void;
  isPublicBucket?: boolean;
}

export default function FileUpload({
  label,
  currentUrl,
  currentFileName,
  bucket,
  storagePath,
  acceptedTypes,
  acceptExtensions,
  maxSizeMb,
  onUpload,
  onRemove,
  isPublicBucket = false,
}: FileUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    async (file: File) => {
      setError('');

      if (!acceptedTypes.includes(file.type)) {
        setError(`Accepted formats: ${acceptExtensions}`);
        return;
      }
      if (file.size > maxSizeMb * 1024 * 1024) {
        setError(`File size must be under ${maxSizeMb} MB.`);
        return;
      }

      setUploading(true);

      const ext = file.name.split('.').pop();
      const filePath = `${storagePath}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(filePath, file, { upsert: true });

      if (uploadError) {
        setError('Upload failed. Please try again.');
        setUploading(false);
        return;
      }

      if (isPublicBucket) {
        const {
          data: { publicUrl },
        } = supabase.storage.from(bucket).getPublicUrl(filePath);
        onUpload(`${publicUrl}?t=${Date.now()}`);
      } else {
        onUpload(filePath);
      }

      setUploading(false);
    },
    [bucket, storagePath, acceptedTypes, acceptExtensions, maxSizeMb, onUpload, isPublicBucket]
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const handleDownload = async () => {
    if (!currentUrl) return;

    if (isPublicBucket) {
      window.open(currentUrl, '_blank');
      return;
    }

    const { data, error: dlError } = await supabase.storage
      .from(bucket)
      .createSignedUrl(currentUrl, 60);

    if (!dlError && data?.signedUrl) {
      window.open(data.signedUrl, '_blank');
    }
  };

  return (
    <div className="w-full">
      {label && (
        <label className="block text-sm font-medium text-neutral-700 mb-1.5">
          {label}
        </label>
      )}

      {currentUrl ? (
        <div className="flex items-center gap-4 p-4 rounded-xl border border-neutral-200 bg-neutral-50">
          <div className="w-10 h-10 rounded-lg bg-primary-100 flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5 text-primary-600" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-neutral-700 truncate">
              {currentFileName || 'Uploaded file'}
            </p>
            <p className="text-xs text-neutral-400">
              Max {maxSizeMb} MB | {acceptExtensions}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownload}
              icon={<Download className="w-3.5 h-3.5" />}
            >
              Download
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => inputRef.current?.click()}
              loading={uploading}
              icon={<RefreshCw className="w-3.5 h-3.5" />}
            >
              Replace
            </Button>
            {onRemove && (
              <button
                type="button"
                onClick={onRemove}
                className="p-1.5 rounded-lg text-neutral-400 hover:text-error-600 hover:bg-error-50 transition-colors"
                title="Remove file"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      ) : (
        <div
          className={`flex flex-col items-center gap-3 p-8 rounded-xl border-2 border-dashed transition-colors cursor-pointer ${
            dragOver
              ? 'border-primary-400 bg-primary-50'
              : 'border-neutral-300 hover:border-neutral-400 bg-white'
          }`}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
        >
          {uploading ? (
            <Loader2 className="w-8 h-8 text-primary-500 animate-spin" />
          ) : (
            <Upload className="w-8 h-8 text-neutral-400" />
          )}
          <div className="text-center">
            <p className="text-sm font-medium text-neutral-600">
              {uploading ? 'Uploading...' : 'Click or drag file to upload'}
            </p>
            <p className="text-xs text-neutral-400 mt-1">
              {acceptExtensions} (max {maxSizeMb} MB)
            </p>
          </div>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={acceptExtensions}
        onChange={handleChange}
        className="hidden"
      />
      {error && (
        <p className="mt-1.5 text-xs text-error-600 flex items-center gap-1">
          <X className="w-3 h-3" />
          {error}
        </p>
      )}
    </div>
  );
}
