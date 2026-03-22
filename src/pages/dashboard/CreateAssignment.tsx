import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft, Plus, X, Briefcase, Lock, Crown, AlertTriangle,
  Users, Monitor, Clock, Award
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useSubscription } from '../../hooks/useSubscription';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import RichTextEditor from '../../components/ui/RichTextEditor';

const SUGGESTED_SKILLS = [
  'Leadership', 'Communication', 'Project Management', 'Sales Training',
  'Digital Marketing', 'Data Analytics', 'Agile & Scrum', 'HR Training',
  'Finance', 'Strategy', 'Team Building', 'Innovation',
  'Customer Service', 'Compliance', 'Change Management', 'Negotiation',
];

const DELIVERY_MODES = [
  { value: '', label: 'Select delivery mode' },
  { value: 'onsite', label: 'Onsite' },
  { value: 'offsite', label: 'Offsite' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'virtual', label: 'Virtual' },
];

const AUDIENCE_LEVELS = [
  { value: '', label: 'Select audience level' },
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];

export default function CreateAssignment() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { plan, canPostAssignment, assignmentCount, loading: subLoading } = useSubscription(profile);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [trainingObjectives, setTrainingObjectives] = useState('');
  const [remarks, setRemarks] = useState('');
  const [location, setLocation] = useState('');
  const [deliveryMode, setDeliveryMode] = useState('');
  const [budgetMin, setBudgetMin] = useState('');
  const [budgetMax, setBudgetMax] = useState('');
  const [timelineStart, setTimelineStart] = useState('');
  const [timelineEnd, setTimelineEnd] = useState('');
  const [requiredExperienceYears, setRequiredExperienceYears] = useState('');
  const [estimatedTrainingHours, setEstimatedTrainingHours] = useState('');
  const [audienceType, setAudienceType] = useState('');
  const [audienceLevel, setAudienceLevel] = useState('');
  const [numberOfParticipants, setNumberOfParticipants] = useState('');
  const [expertise, setExpertise] = useState<string[]>([]);
  const [customSkill, setCustomSkill] = useState('');

  const addSkill = (skill: string) => {
    const trimmed = skill.trim();
    if (trimmed && !expertise.includes(trimmed)) {
      setExpertise((prev) => [...prev, trimmed]);
    }
    setCustomSkill('');
  };

  const removeSkill = (skill: string) => {
    setExpertise((prev) => prev.filter((s) => s !== skill));
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!title.trim()) e.title = 'Title is required';
    if (!description || description === '<p></p>') e.description = 'Description is required';
    if (!location.trim()) e.location = 'Location is required';
    if (!deliveryMode) e.deliveryMode = 'Delivery mode is required';
    if (!budgetMin || parseFloat(budgetMin) < 0) e.budgetMin = 'Enter a valid minimum budget';
    if (!budgetMax || parseFloat(budgetMax) < 0) e.budgetMax = 'Enter a valid maximum budget';
    if (budgetMin && budgetMax && parseFloat(budgetMax) < parseFloat(budgetMin)) {
      e.budgetMax = 'Maximum must be greater than minimum';
    }
    if (!timelineStart) e.timelineStart = 'Start date is required';
    if (!timelineEnd) e.timelineEnd = 'End date is required';
    if (timelineStart && timelineEnd && timelineEnd < timelineStart) {
      e.timelineEnd = 'End date must be after start date';
    }
    if (expertise.length === 0) e.expertise = 'Add at least one required skill';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || !profile) return;

    setSaving(true);
    const { error } = await supabase.from('assignments').insert({
      created_by: profile.id,
      title: title.trim(),
      description,
      training_objectives: trainingObjectives,
      remarks,
      location: location.trim(),
      delivery_mode: deliveryMode,
      budget_min: parseFloat(budgetMin),
      budget_max: parseFloat(budgetMax),
      timeline_start: timelineStart,
      timeline_end: timelineEnd,
      required_expertise: expertise,
      required_experience_years: requiredExperienceYears ? parseInt(requiredExperienceYears) : 0,
      estimated_training_hours: estimatedTrainingHours ? parseInt(estimatedTrainingHours) : 0,
      audience_type: audienceType.trim(),
      audience_level: audienceLevel,
      number_of_participants: numberOfParticipants ? parseInt(numberOfParticipants) : 0,
      status: 'open',
    });

    setSaving(false);
    if (!error) {
      navigate('/dashboard/assignments');
    }
  };

  const limitReached = !canPostAssignment();
  const hasLimit = plan && plan.assignment_limit >= 0;

  if (subLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (limitReached) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center animate-fade-in">
        <div className="w-16 h-16 rounded-2xl bg-warning-100 flex items-center justify-center mx-auto mb-6">
          <Lock className="w-8 h-8 text-warning-600" />
        </div>
        <h1 className="text-2xl font-bold text-neutral-800 mb-2">Assignment Limit Reached</h1>
        <p className="text-neutral-500 mb-2">
          You have used all {plan?.assignment_limit} assignment{plan?.assignment_limit !== 1 ? 's' : ''} available on your current plan.
        </p>
        <p className="text-sm text-neutral-400 mb-8">
          Upgrade your subscription to post unlimited assignments and access premium features.
        </p>
        <div className="flex items-center justify-center gap-3">
          <Button variant="ghost" onClick={() => navigate(-1)}>
            Go Back
          </Button>
          <Link to="/dashboard/subscription">
            <Button icon={<Crown className="w-4 h-4" />}>
              Upgrade Plan
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-700 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </button>

      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-800">Post a New Assignment</h1>
          <p className="text-neutral-500 mt-1">
            Describe your training need to attract qualified trainers.
          </p>
        </div>
        {hasLimit && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-warning-50 border border-warning-200">
            <AlertTriangle className="w-4 h-4 text-warning-500" />
            <span className="text-sm font-medium text-warning-700">
              {assignmentCount} of {plan.assignment_limit} used
            </span>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card padding="lg">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center">
              <Briefcase className="w-5 h-5 text-primary-600" />
            </div>
            <h2 className="text-lg font-semibold text-neutral-800">Assignment Details</h2>
          </div>

          <div className="space-y-4">
            <Input
              label="Assignment Title"
              placeholder="e.g., Leadership Workshop for Senior Managers"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              error={errors.title}
            />

            <RichTextEditor
              label="Description"
              placeholder="Describe the training scope, expected outcomes, and any specific requirements..."
              value={description}
              onChange={setDescription}
              error={errors.description}
            />

            <RichTextEditor
              label="Training Objectives"
              placeholder="List the key learning objectives and goals for this training program..."
              value={trainingObjectives}
              onChange={setTrainingObjectives}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Location"
                placeholder="e.g., Mumbai, India or Remote"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                error={errors.location}
              />
              <Select
                label="Delivery Mode"
                value={deliveryMode}
                onChange={(e) => setDeliveryMode(e.target.value)}
                error={errors.deliveryMode}
              >
                {DELIVERY_MODES.map((m) => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </Select>
            </div>
          </div>
        </Card>

        <Card padding="lg">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 rounded-xl bg-accent-50 flex items-center justify-center">
              <Monitor className="w-5 h-5 text-accent-600" />
            </div>
            <h2 className="text-lg font-semibold text-neutral-800">Budget & Timeline</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Minimum Budget (&#8377; INR)"
              type="number"
              placeholder="e.g., 2000"
              value={budgetMin}
              onChange={(e) => setBudgetMin(e.target.value)}
              error={errors.budgetMin}
            />
            <Input
              label="Maximum Budget (&#8377; INR)"
              type="number"
              placeholder="e.g., 5000"
              value={budgetMax}
              onChange={(e) => setBudgetMax(e.target.value)}
              error={errors.budgetMax}
            />
            <Input
              label="Start Date"
              type="date"
              value={timelineStart}
              onChange={(e) => setTimelineStart(e.target.value)}
              error={errors.timelineStart}
            />
            <Input
              label="End Date"
              type="date"
              value={timelineEnd}
              onChange={(e) => setTimelineEnd(e.target.value)}
              error={errors.timelineEnd}
            />
          </div>
        </Card>

        <Card padding="lg">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 rounded-xl bg-warning-50 flex items-center justify-center">
              <Award className="w-5 h-5 text-warning-600" />
            </div>
            <h2 className="text-lg font-semibold text-neutral-800">Trainer Requirements</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Required Experience (Years)"
              type="number"
              placeholder="e.g., 5"
              value={requiredExperienceYears}
              onChange={(e) => setRequiredExperienceYears(e.target.value)}
              min={0}
            />
            <Input
              label="Estimated Training Hours"
              type="number"
              placeholder="e.g., 16"
              value={estimatedTrainingHours}
              onChange={(e) => setEstimatedTrainingHours(e.target.value)}
              min={0}
            />
          </div>
        </Card>

        <Card padding="lg">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 rounded-xl bg-secondary-50 flex items-center justify-center">
              <Users className="w-5 h-5 text-secondary-600" />
            </div>
            <h2 className="text-lg font-semibold text-neutral-800">Audience Profile</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Audience Type"
              placeholder="e.g., Middle Management"
              value={audienceType}
              onChange={(e) => setAudienceType(e.target.value)}
            />
            <Select
              label="Audience Level"
              value={audienceLevel}
              onChange={(e) => setAudienceLevel(e.target.value)}
            >
              {AUDIENCE_LEVELS.map((l) => (
                <option key={l.value} value={l.value}>{l.label}</option>
              ))}
            </Select>
            <Input
              label="Number of Participants"
              type="number"
              placeholder="e.g., 25"
              value={numberOfParticipants}
              onChange={(e) => setNumberOfParticipants(e.target.value)}
              min={0}
            />
          </div>
        </Card>

        <Card padding="lg">
          <h2 className="text-lg font-semibold text-neutral-800 mb-4">Required Expertise</h2>

          {errors.expertise && (
            <p className="text-sm text-error-600 mb-3">{errors.expertise}</p>
          )}

          {expertise.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {expertise.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-sm font-medium bg-primary-600 text-white"
                >
                  {skill}
                  <button type="button" onClick={() => removeSkill(skill)} className="hover:bg-white/20 rounded-full p-0.5">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          <div className="flex gap-2 mb-4">
            <Input
              placeholder="Add a custom skill..."
              value={customSkill}
              onChange={(e) => setCustomSkill(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addSkill(customSkill);
                }
              }}
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => addSkill(customSkill)}
              icon={<Plus className="w-4 h-4" />}
            >
              Add
            </Button>
          </div>

          <div>
            <p className="text-xs text-neutral-400 mb-2">Suggested skills:</p>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED_SKILLS.filter((s) => !expertise.includes(s)).map((skill) => (
                <button
                  key={skill}
                  type="button"
                  onClick={() => addSkill(skill)}
                  className="px-3 py-1 rounded-full text-xs font-medium bg-neutral-100 text-neutral-600 hover:bg-primary-50 hover:text-primary-600 transition-colors"
                >
                  + {skill}
                </button>
              ))}
            </div>
          </div>
        </Card>

        <Card padding="lg">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 rounded-xl bg-neutral-100 flex items-center justify-center">
              <Clock className="w-5 h-5 text-neutral-600" />
            </div>
            <h2 className="text-lg font-semibold text-neutral-800">Additional Remarks</h2>
          </div>
          <RichTextEditor
            placeholder="Any special requirements such as certification needs, industry experience, travel requirements..."
            value={remarks}
            onChange={setRemarks}
          />
        </Card>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Button type="button" variant="ghost" onClick={() => navigate(-1)}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            Publish Assignment
          </Button>
        </div>
      </form>
    </div>
  );
}
