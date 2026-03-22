import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Calendar, Plus, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useEvents } from '../../hooks/useEvents';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Textarea from '../../components/ui/Textarea';
import Select from '../../components/ui/Select';

export default function CreateEvent() {
  const { profile } = useAuth();
  const { createEvent } = useEvents(profile);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    description: '',
    event_type: 'webinar',
    start_at: '',
    end_at: '',
    location: '',
    max_attendees: '',
    price: '0',
    is_paid: false,
    ticket_price: '0',
    tags: [] as string[],
  });
  const [tagInput, setTagInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const addTag = () => {
    const tag = tagInput.trim();
    if (tag && !form.tags.includes(tag)) {
      setForm((prev) => ({ ...prev, tags: [...prev.tags, tag] }));
    }
    setTagInput('');
  };

  const removeTag = (tag: string) => {
    setForm((prev) => ({ ...prev, tags: prev.tags.filter((t) => t !== tag) }));
  };

  const handleSubmit = async (status: 'draft' | 'published') => {
    if (!form.title.trim()) {
      setError('Title is required');
      return;
    }
    if (!form.start_at || !form.end_at) {
      setError('Start and end times are required');
      return;
    }

    setLoading(true);
    setError('');

    const { error: createError } = await createEvent({
      title: form.title.trim(),
      description: form.description.trim(),
      event_type: form.event_type,
      start_at: new Date(form.start_at).toISOString(),
      end_at: new Date(form.end_at).toISOString(),
      location: form.location.trim(),
      max_attendees: form.max_attendees ? parseInt(form.max_attendees) : null,
      price: parseFloat(form.price) || 0,
      is_paid: form.is_paid,
      ticket_price: form.is_paid ? parseFloat(form.ticket_price) || 0 : 0,
      tags: form.tags,
      status,
    });

    if (createError) {
      setError(createError);
      setLoading(false);
      return;
    }

    navigate('/dashboard/events');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
      <button
        onClick={() => navigate('/dashboard/events')}
        className="flex items-center gap-2 text-sm text-neutral-500 hover:text-neutral-700 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Events
      </button>

      <div>
        <h1 className="text-2xl font-bold text-neutral-800">Create Event</h1>
        <p className="text-neutral-500 mt-1">Host a training event for the community.</p>
      </div>

      <Card padding="lg">
        <div className="space-y-5">
          <Input
            label="Event Title"
            value={form.title}
            onChange={(e) => handleChange('title', e.target.value)}
            placeholder="e.g., Advanced Leadership Workshop"
          />

          <Textarea
            label="Description"
            value={form.description}
            onChange={(e) => handleChange('description', e.target.value)}
            placeholder="Describe what attendees will learn..."
            rows={4}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Event Type"
              value={form.event_type}
              onChange={(e) => handleChange('event_type', e.target.value)}
            >
              <option value="webinar">Webinar</option>
              <option value="workshop">Workshop</option>
              <option value="conference">Conference</option>
              <option value="meetup">Meetup</option>
            </Select>
            <Input
              label="Location"
              value={form.location}
              onChange={(e) => handleChange('location', e.target.value)}
              placeholder="e.g., Zoom link or venue address"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Start Date & Time"
              type="datetime-local"
              value={form.start_at}
              onChange={(e) => handleChange('start_at', e.target.value)}
            />
            <Input
              label="End Date & Time"
              type="datetime-local"
              value={form.end_at}
              onChange={(e) => handleChange('end_at', e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Max Attendees"
              type="number"
              value={form.max_attendees}
              onChange={(e) => handleChange('max_attendees', e.target.value)}
              placeholder="Leave blank for unlimited"
            />
          </div>

          <div className="flex items-center gap-3 py-2">
            <button
              type="button"
              onClick={() => setForm((prev) => ({ ...prev, is_paid: !prev.is_paid }))}
              className={`relative w-10 h-6 rounded-full transition-colors ${form.is_paid ? 'bg-primary-500' : 'bg-neutral-300'}`}
            >
              <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${form.is_paid ? 'translate-x-4' : ''}`} />
            </button>
            <span className="text-sm font-medium text-neutral-700">Paid Event (charge attendees a ticket price)</span>
          </div>

          {form.is_paid && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Ticket Price (₹)"
                type="number"
                min="0"
                step="1"
                value={form.ticket_price}
                onChange={(e) => handleChange('ticket_price', e.target.value)}
                placeholder="e.g. 999"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1.5">Tags</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTag(); } }}
                placeholder="Add a tag..."
                className="flex-1 px-4 py-2.5 text-sm border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
              <Button variant="outline" size="sm" onClick={addTag} icon={<Plus className="w-4 h-4" />}>
                Add
              </Button>
            </div>
            {form.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {form.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary-50 text-primary-700 rounded-lg text-xs font-medium"
                  >
                    {tag}
                    <button onClick={() => removeTag(tag)} className="hover:text-primary-900">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {error && (
            <div className="p-3 bg-error-50 border border-error-200 rounded-xl">
              <p className="text-sm text-error-700">{error}</p>
            </div>
          )}

          <div className="flex items-center gap-3 pt-2">
            <Button
              className="flex-1"
              loading={loading}
              onClick={() => handleSubmit('published')}
              icon={<Calendar className="w-4 h-4" />}
            >
              Publish Event
            </Button>
            <Button
              variant="outline"
              loading={loading}
              onClick={() => handleSubmit('draft')}
            >
              Save Draft
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
