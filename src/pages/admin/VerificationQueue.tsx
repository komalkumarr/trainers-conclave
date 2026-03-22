import { useState, useEffect } from 'react';
import {
  ShieldCheck, Loader2, Award, MapPin, Clock,
  ExternalLink, CheckCircle, XCircle
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { logAdminAction } from '../../lib/auditLog';
import Card from '../../components/ui/Card';
import Avatar from '../../components/ui/Avatar';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';

interface PendingTrainer {
  user_id: string;
  headline: string;
  bio: string;
  expertise: string[];
  years_experience: number;
  certifications: string[];
  linkedin_url: string;
  location: string;
  verification_status: string;
  profiles: {
    full_name: string;
    avatar_url: string | null;
    email: string;
    created_at: string;
  };
}

export default function VerificationQueue() {
  const { profile: adminProfile } = useAuth();
  const [trainers, setTrainers] = useState<PendingTrainer[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionTarget, setActionTarget] = useState<{ trainer: PendingTrainer; action: 'approve' | 'reject' } | null>(null);
  const [processing, setProcessing] = useState(false);

  const fetchPending = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('trainer_profiles')
      .select('*, profiles(full_name, avatar_url, email, created_at)')
      .eq('verification_status', 'pending')
      .order('created_at', { ascending: true });

    setTrainers((data || []) as unknown as PendingTrainer[]);
    setLoading(false);
  };

  useEffect(() => {
    fetchPending();
  }, []);

  const handleAction = async () => {
    if (!actionTarget || !adminProfile) return;
    setProcessing(true);

    const { trainer, action } = actionTarget;
    const isApprove = action === 'approve';

    await supabase
      .from('trainer_profiles')
      .update({
        verification_status: isApprove ? 'verified' : 'rejected',
        is_verified: isApprove,
      })
      .eq('user_id', trainer.user_id);

    await logAdminAction(
      adminProfile.id,
      isApprove ? 'verification_approved' : 'verification_rejected',
      'verification',
      trainer.user_id,
      { trainer_name: trainer.profiles.full_name, trainer_email: trainer.profiles.email }
    );

    setTrainers((prev) => prev.filter((t) => t.user_id !== trainer.user_id));
    setProcessing(false);
    setActionTarget(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 text-primary-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-800">Verification Queue</h1>
          <p className="text-neutral-500 mt-1">Review and approve trainer verification requests.</p>
        </div>
        <Badge variant={trainers.length > 0 ? 'warning' : 'success'} size="md">
          {trainers.length} pending
        </Badge>
      </div>

      {trainers.length === 0 ? (
        <Card padding="lg">
          <div className="text-center py-12">
            <div className="w-16 h-16 rounded-2xl bg-success-100 flex items-center justify-center mx-auto mb-4">
              <ShieldCheck className="w-8 h-8 text-success-600" />
            </div>
            <h2 className="text-lg font-semibold text-neutral-800 mb-1">All Clear</h2>
            <p className="text-sm text-neutral-500">No pending verification requests at this time.</p>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          {trainers.map((trainer) => (
            <Card key={trainer.user_id} padding="lg">
              <div className="flex flex-col lg:flex-row lg:items-start gap-5">
                <div className="flex items-start gap-4 flex-1">
                  <Avatar src={trainer.profiles.avatar_url} size="lg" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-lg font-semibold text-neutral-800">{trainer.profiles.full_name}</h3>
                      <Badge variant="warning" size="sm">Pending Review</Badge>
                    </div>
                    <p className="text-sm text-neutral-500 mt-0.5">{trainer.profiles.email}</p>
                    {trainer.headline && (
                      <p className="text-sm text-neutral-600 mt-1 font-medium">{trainer.headline}</p>
                    )}

                    <div className="flex flex-wrap gap-4 mt-3 text-xs text-neutral-500">
                      {trainer.location && (
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" /> {trainer.location}
                        </span>
                      )}
                      {trainer.years_experience > 0 && (
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" /> {trainer.years_experience} yrs experience
                        </span>
                      )}
                      {trainer.linkedin_url && (
                        <a
                          href={trainer.linkedin_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-primary-600 hover:text-primary-700"
                        >
                          <ExternalLink className="w-3.5 h-3.5" /> LinkedIn
                        </a>
                      )}
                    </div>

                    {trainer.expertise.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {trainer.expertise.slice(0, 6).map((skill) => (
                          <Badge key={skill} variant="neutral" size="sm">{skill}</Badge>
                        ))}
                        {trainer.expertise.length > 6 && (
                          <Badge variant="neutral" size="sm">+{trainer.expertise.length - 6}</Badge>
                        )}
                      </div>
                    )}

                    {trainer.certifications.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-3">
                        {trainer.certifications.map((cert) => (
                          <span key={cert} className="inline-flex items-center gap-1 text-xs text-accent-600 bg-accent-50 px-2 py-1 rounded-lg">
                            <Award className="w-3 h-3" /> {cert}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 lg:flex-col lg:items-stretch shrink-0">
                  <Button
                    size="sm"
                    icon={<CheckCircle className="w-4 h-4" />}
                    onClick={() => setActionTarget({ trainer, action: 'approve' })}
                  >
                    Approve
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    icon={<XCircle className="w-4 h-4" />}
                    className="border-error-200 text-error-600 hover:bg-error-50"
                    onClick={() => setActionTarget({ trainer, action: 'reject' })}
                  >
                    Reject
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={!!actionTarget}
        onClose={() => setActionTarget(null)}
        title={actionTarget?.action === 'approve' ? 'Approve Verification' : 'Reject Verification'}
        size="sm"
      >
        {actionTarget && (
          <div className="space-y-4">
            <p className="text-sm text-neutral-600">
              Are you sure you want to {actionTarget.action}{' '}
              <span className="font-semibold">{actionTarget.trainer.profiles.full_name}</span>'s
              verification request?
            </p>

            {actionTarget.action === 'reject' && (
              <div className="p-3 rounded-xl bg-error-50 border border-error-100">
                <p className="text-xs text-error-600">
                  This will mark the trainer as rejected. They will need to resubmit for verification.
                </p>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setActionTarget(null)}>
                Cancel
              </Button>
              <Button
                onClick={handleAction}
                loading={processing}
                variant={actionTarget.action === 'approve' ? 'primary' : 'danger'}
              >
                {actionTarget.action === 'approve' ? 'Approve' : 'Reject'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
