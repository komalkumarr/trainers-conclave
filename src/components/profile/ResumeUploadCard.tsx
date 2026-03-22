import { useState, useEffect } from 'react';
import { FileText, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import Card from '../ui/Card';
import FileUpload from '../ui/FileUpload';

interface ResumeUploadCardProps {
  userId?: string;
}

const RESUME_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
];

export default function ResumeUploadCard({ userId }: ResumeUploadCardProps) {
  const [resumeUrl, setResumeUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;
    supabase
      .from('trainer_profiles')
      .select('resume_url')
      .eq('user_id', userId)
      .maybeSingle()
      .then(({ data: tp }) => {
        if (tp) setResumeUrl(tp.resume_url || null);
        setLoading(false);
      });
  }, [userId]);

  const handleUpload = async (filePath: string) => {
    if (!userId) return;
    setResumeUrl(filePath);
    await supabase
      .from('trainer_profiles')
      .update({ resume_url: filePath })
      .eq('user_id', userId);
  };

  const handleRemove = async () => {
    if (!userId || !resumeUrl) return;
    await supabase.storage.from('resumes').remove([resumeUrl]);
    await supabase
      .from('trainer_profiles')
      .update({ resume_url: null })
      .eq('user_id', userId);
    setResumeUrl(null);
  };

  if (loading) {
    return (
      <Card padding="lg">
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 text-primary-600 animate-spin" />
        </div>
      </Card>
    );
  }

  return (
    <Card padding="lg">
      <div className="flex items-center gap-2 mb-6">
        <FileText className="w-5 h-5 text-primary-600" />
        <h3 className="text-lg font-semibold text-neutral-800">Resume</h3>
      </div>

      <FileUpload
        currentUrl={resumeUrl}
        currentFileName={resumeUrl ? `Resume.${resumeUrl.split('.').pop()}` : undefined}
        bucket="resumes"
        storagePath={`${userId}/resume`}
        acceptedTypes={RESUME_TYPES}
        acceptExtensions=".pdf,.doc,.docx,.txt"
        maxSizeMb={5}
        onUpload={handleUpload}
        onRemove={handleRemove}
      />
    </Card>
  );
}
