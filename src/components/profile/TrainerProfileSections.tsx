import {
  Award,
  Briefcase,
  Building2,
  ExternalLink,
  Globe,
  GraduationCap,
  Instagram,
  Linkedin,
  Twitter,
  Youtube,
  FileText,
  MapPin,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import type {
  TrainerClient,
  TrainerWorkExperience,
  TrainerAssignmentDelivered,
} from '../../types';

interface RichTextSectionProps {
  title: string;
  html: string;
}

export function RichTextSection({ title, html }: RichTextSectionProps) {
  if (!html || html === '<p></p>') return null;
  return (
    <Card padding="lg">
      <h2 className="text-lg font-semibold text-neutral-800 mb-3">{title}</h2>
      <div
        className="text-neutral-600 leading-relaxed prose prose-sm max-w-none"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </Card>
  );
}

interface ExpertiseSectionProps {
  expertise: string[];
}

export function ExpertiseSection({ expertise }: ExpertiseSectionProps) {
  if (expertise.length === 0) return null;
  return (
    <Card padding="lg">
      <h2 className="text-lg font-semibold text-neutral-800 mb-3">Areas of Expertise</h2>
      <div className="flex flex-wrap gap-2">
        {expertise.map((skill) => (
          <Badge key={skill} variant="primary" size="md">
            {skill}
          </Badge>
        ))}
      </div>
    </Card>
  );
}

interface CertificationsSectionProps {
  certifications: string[];
}

export function CertificationsSection({ certifications }: CertificationsSectionProps) {
  if (certifications.length === 0) return null;
  return (
    <Card padding="lg">
      <h2 className="text-lg font-semibold text-neutral-800 mb-3">Certifications</h2>
      <div className="space-y-2">
        {certifications.map((cert) => (
          <div key={cert} className="flex items-center gap-3 p-3 rounded-xl bg-neutral-50">
            <div className="w-8 h-8 rounded-lg bg-accent-100 flex items-center justify-center shrink-0">
              <Award className="w-4 h-4 text-accent-600" />
            </div>
            <span className="text-sm font-medium text-neutral-700">{cert}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}

interface ClientsSectionProps {
  clients: TrainerClient[];
}

export function ClientsSection({ clients }: ClientsSectionProps) {
  if (clients.length === 0) return null;
  return (
    <Card padding="lg">
      <div className="flex items-center gap-2 mb-4">
        <Briefcase className="w-5 h-5 text-primary-600" />
        <h2 className="text-lg font-semibold text-neutral-800">Clients Worked With</h2>
      </div>
      <div className="space-y-3">
        {clients.map((client) => (
          <div
            key={client.id}
            className="flex items-center gap-4 p-3 rounded-xl bg-neutral-50"
          >
            <div className="w-9 h-9 rounded-lg bg-primary-50 flex items-center justify-center shrink-0">
              <Briefcase className="w-4 h-4 text-primary-600" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-semibold text-neutral-800">
                  {client.client_name}
                </span>
                {client.engagement_type && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-neutral-200 text-neutral-600">
                    {client.engagement_type}
                  </span>
                )}
                {client.year && (
                  <span className="text-xs text-neutral-400">{client.year}</span>
                )}
              </div>
              {client.website && (
                <a
                  href={client.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-primary-600 hover:underline flex items-center gap-1 mt-0.5"
                >
                  {client.website}
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

interface WorkExperienceSectionProps {
  entries: TrainerWorkExperience[];
}

export function WorkExperienceSection({ entries }: WorkExperienceSectionProps) {
  if (entries.length === 0) return null;
  return (
    <Card padding="lg">
      <div className="flex items-center gap-2 mb-4">
        <Building2 className="w-5 h-5 text-primary-600" />
        <h2 className="text-lg font-semibold text-neutral-800">Professional Experience</h2>
      </div>
      <div className="space-y-4">
        {entries.map((entry) => (
          <div key={entry.id} className="relative pl-6 pb-4 last:pb-0 border-l-2 border-neutral-200 last:border-transparent">
            <div className="absolute -left-[5px] top-1.5 w-2 h-2 rounded-full bg-secondary-500" />
            <h4 className="text-sm font-semibold text-neutral-800">{entry.company_name}</h4>
            {entry.role && (
              <p className="text-sm text-neutral-600 mt-0.5">{entry.role}</p>
            )}
            {entry.duration && (
              <p className="text-xs text-neutral-400 mt-0.5">{entry.duration}</p>
            )}
            {entry.description && (
              <div
                className="text-sm text-neutral-600 mt-2 prose prose-sm max-w-none"
                dangerouslySetInnerHTML={{ __html: entry.description }}
              />
            )}
          </div>
        ))}
      </div>
    </Card>
  );
}

interface DeliveredAssignmentsSectionProps {
  entries: TrainerAssignmentDelivered[];
}

export function DeliveredAssignmentsSection({ entries }: DeliveredAssignmentsSectionProps) {
  if (entries.length === 0) return null;
  return (
    <Card padding="lg">
      <div className="flex items-center gap-2 mb-4">
        <GraduationCap className="w-5 h-5 text-primary-600" />
        <h2 className="text-lg font-semibold text-neutral-800">Training Assignments Delivered</h2>
      </div>
      <div className="space-y-3">
        {entries.map((entry) => (
          <div
            key={entry.id}
            className="p-3 rounded-xl bg-neutral-50"
          >
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-semibold text-neutral-800">
                {entry.client_organization}
              </span>
              {entry.year && (
                <span className="text-xs text-neutral-400">{entry.year}</span>
              )}
            </div>
            {entry.program_title && (
              <p className="text-sm text-neutral-700 mt-0.5">{entry.program_title}</p>
            )}
            <div className="flex items-center gap-3 mt-1 flex-wrap">
              {entry.topic_domain && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-accent-50 text-accent-700">
                  {entry.topic_domain}
                </span>
              )}
              {entry.duration && (
                <span className="text-xs text-neutral-400">{entry.duration}</span>
              )}
            </div>
            {entry.feedback_outcome && (
              <p className="text-sm text-neutral-500 mt-2 italic">
                "{entry.feedback_outcome}"
              </p>
            )}
          </div>
        ))}
      </div>
    </Card>
  );
}

interface SocialLink {
  url: string;
  icon: React.ReactNode;
  label: string;
}

interface SocialLinksSectionProps {
  personalWebsite: string;
  linkedinUrl: string;
  twitterUrl: string;
  youtubeUrl: string;
  instagramUrl: string;
}

export function SocialLinksRow({
  personalWebsite,
  linkedinUrl,
  twitterUrl,
  youtubeUrl,
  instagramUrl,
}: SocialLinksSectionProps) {
  const links: SocialLink[] = [
    { url: linkedinUrl, icon: <Linkedin className="w-4 h-4" />, label: 'LinkedIn' },
    { url: personalWebsite, icon: <Globe className="w-4 h-4" />, label: 'Website' },
    { url: twitterUrl, icon: <Twitter className="w-4 h-4" />, label: 'Twitter' },
    { url: youtubeUrl, icon: <Youtube className="w-4 h-4" />, label: 'YouTube' },
    { url: instagramUrl, icon: <Instagram className="w-4 h-4" />, label: 'Instagram' },
  ].filter((l) => l.url);

  if (links.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {links.map((link) => (
        <a
          key={link.label}
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Button variant="outline" size="sm" icon={link.icon}>
            {link.label}
          </Button>
        </a>
      ))}
    </div>
  );
}

interface DeliveryBadgesProps {
  preferences: string[];
}

const DELIVERY_LABELS: Record<string, string> = {
  anywhere: 'Anywhere',
  within_city: 'Within City',
  within_state: 'Within State',
  within_country: 'Within Country',
  international: 'International',
};

export function DeliveryBadges({ preferences }: DeliveryBadgesProps) {
  if (!preferences || preferences.length === 0) return null;
  return (
    <div className="flex items-start gap-3">
      <div className="w-9 h-9 rounded-lg bg-primary-50 flex items-center justify-center shrink-0">
        <MapPin className="w-4 h-4 text-primary-600" />
      </div>
      <div>
        <div className="text-xs text-neutral-400 mb-1">Delivery Preferences</div>
        <div className="flex flex-wrap gap-1">
          {preferences.map((p) => (
            <span
              key={p}
              className="text-xs px-2 py-0.5 rounded-full bg-primary-50 text-primary-700"
            >
              {DELIVERY_LABELS[p] || p}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

interface ResumeDownloadProps {
  resumeUrl: string | null;
  bucket: string;
  gatedMessage?: string;
  gatedAction?: React.ReactNode;
}

export function ResumeDownloadButton({ resumeUrl, bucket, gatedMessage, gatedAction }: ResumeDownloadProps) {
  if (!resumeUrl) return null;

  const handleDownload = async () => {
    const { data } = await supabase.storage
      .from(bucket)
      .createSignedUrl(resumeUrl, 60);
    if (data?.signedUrl) {
      window.open(data.signedUrl, '_blank');
    }
  };

  if (gatedMessage) {
    return (
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-neutral-100 flex items-center justify-center shrink-0">
          <FileText className="w-4 h-4 text-neutral-500" />
        </div>
        <div>
          <div className="text-xs text-neutral-400">Resume</div>
          <div className="text-sm text-neutral-600">{gatedMessage}</div>
          {gatedAction}
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <div className="w-9 h-9 rounded-lg bg-success-50 flex items-center justify-center shrink-0">
        <FileText className="w-4 h-4 text-success-600" />
      </div>
      <div>
        <div className="text-xs text-neutral-400">Resume</div>
        <button
          onClick={handleDownload}
          className="text-sm font-medium text-primary-600 hover:text-primary-700 transition-colors"
        >
          Download Resume
        </button>
      </div>
    </div>
  );
}
