import { useState, useRef, useCallback } from 'react';
import { Camera, Loader2, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface ImageUploadProps {
  currentUrl: string | null;
  userId: string;
  onUpload: (url: string) => void;
  size?: 'md' | 'lg' | 'xl';
}

const sizeMap = {
  md: 'w-20 h-20',
  lg: 'w-28 h-28',
  xl: 'w-32 h-32',
};

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE = 2 * 1024 * 1024;

export default function ImageUpload({
  currentUrl,
  userId,
  onUpload,
  size = 'xl',
}: ImageUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    async (file: File) => {
      setError('');

      if (!ACCEPTED_TYPES.includes(file.type)) {
        setError('Only JPG, PNG, and WEBP files are accepted.');
        return;
      }
      if (file.size > MAX_SIZE) {
        setError('File size must be under 2 MB.');
        return;
      }

      const objectUrl = URL.createObjectURL(file);
      setPreview(objectUrl);
      setUploading(true);

      const ext = file.name.split('.').pop();
      const filePath = `${userId}/avatar.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { upsert: true });

      if (uploadError) {
        setError('Upload failed. Please try again.');
        setPreview(null);
        setUploading(false);
        return;
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from('avatars').getPublicUrl(filePath);

      const urlWithCacheBust = `${publicUrl}?t=${Date.now()}`;
      onUpload(urlWithCacheBust);
      setUploading(false);
      URL.revokeObjectURL(objectUrl);
    },
    [userId, onUpload]
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const displayUrl = preview || currentUrl;

  return (
    <div className="flex flex-col items-center gap-3">
      <div
        className={`${sizeMap[size]} relative rounded-full overflow-hidden cursor-pointer group border-2 border-neutral-200 hover:border-primary-400 transition-colors`}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
      >
        {displayUrl ? (
          <img
            src={displayUrl}
            alt="Profile"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-primary-100 to-primary-200 flex items-center justify-center">
            <Camera className="w-8 h-8 text-primary-400" />
          </div>
        )}
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          {uploading ? (
            <Loader2 className="w-6 h-6 text-white animate-spin" />
          ) : (
            <Camera className="w-6 h-6 text-white" />
          )}
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp"
        onChange={handleChange}
        className="hidden"
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="text-xs text-primary-600 hover:text-primary-700 font-medium transition-colors"
      >
        {currentUrl ? 'Change Photo' : 'Upload Photo'}
      </button>
      {error && (
        <div className="flex items-center gap-1 text-xs text-error-600">
          <X className="w-3 h-3" />
          {error}
        </div>
      )}
    </div>
  );
}
