import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft, Loader2, Send, CheckCircle, Users, Pause, Play, XCircle, Download
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import RichTextEditor from '../../components/ui/RichTextEditor';
import FileUpload from '../../components/ui/FileUpload';
import Modal from '../../components/ui/Modal';
import {
  MetadataGrid,
  RichTextBlock,
  TrainerRequirementsBlock,
  AudienceProfileBlock,
} from '../../components/assignments/AssignmentDetailSections';

interface AssignmentData {
  id: string;
  created_by: string;
  title: string;
  description: string;
  training_objectives: string;
  remarks: string;
  location: string;
  budget_min: number;
  budget_max: number;
  timeline_start: string;
  timeline_end: string;
  required_expertise: string[];
  delivery_mode: string;
  required_experience_years: number;
  estimated_training_hours: number;
  audience_type: string;
  audience_level: string;
  number_of_participants: number;
  status: string;
  created_at: string;
  profiles: { full_name: string; email: string } | null;
}

interface ApplicationData {
  id: string;
  trainer_id: string;
  proposal_text: string;
  proposal_document_url: string;
  status: string;
  applied_at: string;
  profiles: { full_name: string; avatar_url: string | null } | null;
}

const STATUS_VARIANTS: Record<string, 'success' | 'warning' | 'error' | 'neutral' | 'primary'> = {
  open: 'success',
  in_review: 'warning',
  shortlisted: 'primary',
  paused: 'neutral',
  closed: 'error',
};

const APP_STATUS_VARIANTS: Record<string, 'success' | 'warning' | 'error' | 'neutral' | 'primary'> = {
  pending: 'warning',
  reviewed: 'primary',
  shortlisted: 'success',
  accepted: 'success',
  rejected: 'error',
};

export default function AssignmentDetail() {
  const { id } = useParams<{ id: string }>();
  const { profile } = useAuth();

  const [assignment, setAssignment] = useState<AssignmentData | null>(null);
  const [applications, setApplications] = useState<ApplicationData[]>([]);
  const [myApplication, setMyApplication] = useState<ApplicationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [proposal, setProposal] = useState('');
  const [proposalDocUrl, setProposalDocUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [applyError, setApplyError] = useState('');

  const isOwner = profile?.id === assignment?.created_by;
  const isTrainer = profile?.role === 'trainer';

  useEffect(() => {
    if (!id || !profile) return;
    fetchAssignment();
  }, [id, profile]);

  const fetchAssignment = async () => {
    if (!id || !profile) return;
    setLoading(true);

    const { data: aData } = await supabase
      .from('assignments')
      .select('*, profiles(full_name, email)')
      .eq('id', id)
      .maybeSingle();

    if (aData) {
      setAssignment(aData as unknown as AssignmentData);

      if (profile.role === 'corporate' && aData.created_by === profile.id) {
        const { data: apps } = await supabase
          .from('applications')
          .select('*, profiles:trainer_id(full_name, avatar_url)')
          .eq('assignment_id', id)
          .order('applied_at', { ascending: false });

        if (apps) setApplications(apps as unknown as ApplicationData[]);
      }

      if (profile.role === 'trainer') {
        const { data: myApp } = await supabase
          .from('applications')
          .select('*')
          .eq('assignment_id', id)
          .eq('trainer_id', profile.id)
          .maybeSingle();

        if (myApp) setMyApplication(myApp as unknown as ApplicationData);
      }
    }
    setLoading(false);
  };

  const isProposalEmpty = !proposal || proposal === '<p></p>' || proposal.replace(/<[^>]*>/g, '').trim() === '';

  const handleApply = async () => {
    if (!profile || !assignment) return;
    if (isProposalEmpty) {
      setApplyError('Please write a proposal before submitting.');
      return;
    }

    setSubmitting(true);
    setApplyError('');

    const { data, error } = await supabase
      .from('applications')
      .insert({
        assignment_id: assignment.id,
        trainer_id: profile.id,
        proposal_text: proposal,
        proposal_document_url: proposalDocUrl,
      })
      .select()
      .maybeSingle();

    setSubmitting(false);
    if (error) {
      setApplyError(error.code === '23505' ? 'You have already applied to this assignment.' : 'Failed to submit application.');
    } else if (data) {
      setMyApplication(data as unknown as ApplicationData);
      setShowApplyModal(false);
      setProposal('');
      setProposalDocUrl('');
    }
  };

  const handleDownloadDoc = async (filePath: string) => {
    const { data, error } = await supabase.storage
      .from('resumes')
      .createSignedUrl(filePath, 60);
    if (!error && data?.signedUrl) {
      window.open(data.signedUrl, '_blank');
    }
  };

  const handleCloseModal = () => {
    setShowApplyModal(false);
    setApplyError('');
  };

  const handleStatusChange = async (newStatus: string) => {
    if (!assignment) return;
    await supabase
      .from('assignments')
      .update({ status: newStatus })
      .eq('id', assignment.id);
    setAssignment({ ...assignment, status: newStatus });
  };

  const handleAppStatusChange = async (appId: string, newStatus: string) => {
    await supabase
      .from('applications')
      .update({ status: newStatus })
      .eq('id', appId);
    setApplications((prev) =>
      prev.map((a) => (a.id === appId ? { ...a, status: newStatus } : a))
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 text-primary-600 animate-spin" />
      </div>
    );
  }

  if (!assignment) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <h2 className="text-xl font-semibold text-neutral-800 mb-2">Assignment Not Found</h2>
        <p className="text-neutral-500 mb-6">This assignment may have been removed or is not accessible.</p>
        <Link to="/dashboard/assignments">
          <Button variant="outline" icon={<ArrowLeft className="w-4 h-4" />}>Back to Assignments</Button>
        </Link>
      </div>
    );
  }

  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <Link
        to="/dashboard/assignments"
        className="inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-700 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Assignments
      </Link>

      <Card padding="lg">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl font-bold text-neutral-800">{assignment.title}</h1>
              <Badge variant={STATUS_VARIANTS[assignment.status] || 'neutral'} size="md">
                {assignment.status.replace('_', ' ')}
              </Badge>
            </div>
            {assignment.profiles && (
              <p className="text-neutral-500 text-sm">
                Posted by {assignment.profiles.full_name} on {formatDate(assignment.created_at)}
              </p>
            )}
          </div>

          {isOwner && (
            <div className="flex gap-2 shrink-0">
              {assignment.status === 'open' && (
                <Button variant="outline" size="sm" onClick={() => handleStatusChange('paused')} icon={<Pause className="w-4 h-4" />}>
                  Pause
                </Button>
              )}
              {assignment.status === 'paused' && (
                <Button variant="outline" size="sm" onClick={() => handleStatusChange('open')} icon={<Play className="w-4 h-4" />}>
                  Reopen
                </Button>
              )}
              {assignment.status !== 'closed' && (
                <Button variant="danger" size="sm" onClick={() => handleStatusChange('closed')} icon={<XCircle className="w-4 h-4" />}>
                  Close
                </Button>
              )}
            </div>
          )}

          {isTrainer && !myApplication && assignment.status === 'open' && (
            <Button size="sm" onClick={() => setShowApplyModal(true)} icon={<Send className="w-4 h-4" />}>
              Apply Now
            </Button>
          )}
        </div>

        <MetadataGrid assignment={assignment} />

        <RichTextBlock title="Description" html={assignment.description} />
        <RichTextBlock title="Training Objectives" html={assignment.training_objectives} />

        <TrainerRequirementsBlock
          requiredExperienceYears={assignment.required_experience_years}
          requiredExpertise={assignment.required_expertise}
        />

        <AudienceProfileBlock
          audienceType={assignment.audience_type}
          audienceLevel={assignment.audience_level}
          numberOfParticipants={assignment.number_of_participants}
        />

        <RichTextBlock title="Additional Remarks" html={assignment.remarks} />
      </Card>

      {isTrainer && myApplication && (
        <Card padding="lg">
          <div className="flex items-center gap-3 mb-3">
            <CheckCircle className="w-5 h-5 text-success-600" />
            <h2 className="text-lg font-semibold text-neutral-800">Your Application</h2>
            <Badge variant={APP_STATUS_VARIANTS[myApplication.status] || 'neutral'} size="sm">
              {myApplication.status}
            </Badge>
          </div>
          <div
            className="prose prose-sm max-w-none text-neutral-600"
            dangerouslySetInnerHTML={{ __html: myApplication.proposal_text }}
          />
          {myApplication.proposal_document_url && (
            <button
              type="button"
              onClick={() => handleDownloadDoc(myApplication.proposal_document_url)}
              className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-primary-600 hover:text-primary-700 transition-colors"
            >
              <Download className="w-4 h-4" />
              Download Proposal Document
            </button>
          )}
          <p className="text-xs text-neutral-400 mt-3">
            Submitted {formatDate(myApplication.applied_at)}
          </p>
        </Card>
      )}

      {isOwner && (
        <Card padding="lg">
          <div className="flex items-center gap-3 mb-5">
            <Users className="w-5 h-5 text-primary-600" />
            <h2 className="text-lg font-semibold text-neutral-800">
              Applications ({applications.length})
            </h2>
          </div>

          {applications.length > 0 ? (
            <div className="space-y-4">
              {applications.map((app) => (
                <div key={app.id} className="border border-neutral-200 rounded-xl p-4">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div>
                      <Link
                        to={`/dashboard/trainers/${app.trainer_id}`}
                        className="font-medium text-neutral-800 hover:text-primary-600 transition-colors"
                      >
                        {app.profiles?.full_name || 'Unknown Trainer'}
                      </Link>
                      <p className="text-xs text-neutral-400 mt-0.5">
                        Applied {formatDate(app.applied_at)}
                      </p>
                    </div>
                    <Badge variant={APP_STATUS_VARIANTS[app.status] || 'neutral'} size="sm">
                      {app.status}
                    </Badge>
                  </div>
                  <div
                    className="prose prose-sm max-w-none text-neutral-600 mb-3"
                    dangerouslySetInnerHTML={{ __html: app.proposal_text }}
                  />
                  {app.proposal_document_url && (
                    <button
                      type="button"
                      onClick={() => handleDownloadDoc(app.proposal_document_url)}
                      className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-primary-600 hover:text-primary-700 transition-colors"
                    >
                      <Download className="w-4 h-4" />
                      Download Proposal Document
                    </button>
                  )}
                  <div className="flex gap-2">
                    {app.status === 'pending' && (
                      <>
                        <Button size="sm" variant="outline" onClick={() => handleAppStatusChange(app.id, 'reviewed')}>
                          Mark Reviewed
                        </Button>
                        <Button size="sm" onClick={() => handleAppStatusChange(app.id, 'shortlisted')}>
                          Shortlist
                        </Button>
                      </>
                    )}
                    {app.status === 'reviewed' && (
                      <>
                        <Button size="sm" onClick={() => handleAppStatusChange(app.id, 'shortlisted')}>
                          Shortlist
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => handleAppStatusChange(app.id, 'rejected')}>
                          Reject
                        </Button>
                      </>
                    )}
                    {app.status === 'shortlisted' && (
                      <>
                        <Button size="sm" onClick={() => handleAppStatusChange(app.id, 'accepted')}>
                          Accept
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => handleAppStatusChange(app.id, 'rejected')}>
                          Reject
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-neutral-500 text-center py-6">
              No applications received yet.
            </p>
          )}
        </Card>
      )}

      <Modal isOpen={showApplyModal} onClose={handleCloseModal} title="Apply to Assignment" size="lg">
        <div className="space-y-5">
          <p className="text-sm text-neutral-600">
            Write a proposal explaining why you're the right fit for "{assignment.title}".
            Use formatting to structure your methodology, approach, and credentials.
          </p>
          <RichTextEditor
            label="Your Proposal"
            placeholder="Describe your relevant experience, approach, and what you'll deliver..."
            value={proposal}
            onChange={setProposal}
            error={applyError}
          />
          <FileUpload
            label="Proposal Document (optional)"
            currentUrl={proposalDocUrl || null}
            currentFileName="Proposal Document"
            bucket="resumes"
            storagePath={`${profile?.id}/proposal_${assignment.id}`}
            acceptedTypes={[
              'application/pdf',
              'application/msword',
              'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            ]}
            acceptExtensions=".pdf,.doc,.docx"
            maxSizeMb={5}
            onUpload={(url) => setProposalDocUrl(url)}
            onRemove={() => setProposalDocUrl('')}
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={handleCloseModal}>
              Cancel
            </Button>
            <Button loading={submitting} onClick={handleApply} icon={<Send className="w-4 h-4" />}>
              Submit Application
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
