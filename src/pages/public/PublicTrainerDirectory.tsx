import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, SlidersHorizontal, X, Loader2, Users, UserPlus, ArrowRight } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import TrainerCard from '../../components/trainers/TrainerCard';

interface TrainerRow {
  user_id: string;
  headline: string;
  expertise: string[];
  years_experience: number;
  location: string;
  is_verified: boolean;
  hourly_rate: number | null;
  profiles: {
    full_name: string;
    avatar_url: string | null;
  };
}

const EXPERTISE_FILTERS = [
  'Leadership', 'Communication', 'Project Management', 'Sales',
  'Digital Marketing', 'Data Analytics', 'Agile', 'HR',
  'Finance', 'Strategy', 'Team Building', 'Innovation',
];

export default function PublicTrainerDirectory() {
  const navigate = useNavigate();
  const [trainers, setTrainers] = useState<TrainerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedExpertise, setSelectedExpertise] = useState<string[]>([]);
  const [minExperience, setMinExperience] = useState(0);
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  useEffect(() => {
    fetchTrainers();
  }, []);

  const fetchTrainers = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('trainer_profiles')
      .select('user_id, headline, expertise, years_experience, location, is_verified, hourly_rate, profiles(full_name, avatar_url)')
      .eq('profile_visibility', 'public')
      .order('is_verified', { ascending: false });

    if (!error && data) {
      setTrainers(data as unknown as TrainerRow[]);
    }
    setLoading(false);
  };

  const filteredTrainers = useMemo(() => {
    return trainers.filter((t) => {
      const nameMatch = !searchQuery ||
        t.profiles.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.headline.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.expertise.some((e) => e.toLowerCase().includes(searchQuery.toLowerCase())) ||
        t.location.toLowerCase().includes(searchQuery.toLowerCase());

      const expertiseMatch = selectedExpertise.length === 0 ||
        selectedExpertise.some((se) => t.expertise.some((te) => te.toLowerCase().includes(se.toLowerCase())));

      const expMatch = t.years_experience >= minExperience;
      const verifiedMatch = !verifiedOnly || t.is_verified;

      return nameMatch && expertiseMatch && expMatch && verifiedMatch;
    });
  }, [trainers, searchQuery, selectedExpertise, minExperience, verifiedOnly]);

  const toggleExpertise = (skill: string) => {
    setSelectedExpertise((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
    );
  };

  const clearFilters = () => {
    setSelectedExpertise([]);
    setMinExperience(0);
    setVerifiedOnly(false);
    setSearchQuery('');
  };

  const activeFilterCount = selectedExpertise.length + (minExperience > 0 ? 1 : 0) + (verifiedOnly ? 1 : 0);

  return (
    <div className="pt-24 pb-16">
      <div className="container-app">
        <div className="text-center mb-10">
          <div className="w-14 h-14 rounded-2xl bg-primary-100 flex items-center justify-center mx-auto mb-4">
            <Users className="w-7 h-7 text-primary-600" />
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-neutral-800 mb-3">
            Trainer Directory
          </h1>
          <p className="text-neutral-500 max-w-lg mx-auto">
            Discover verified corporate trainers across leadership, technology, sales, and more.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 mb-6 max-w-2xl mx-auto">
          <div className="flex-1">
            <Input
              placeholder="Search by name, skill, or location..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              icon={<Search className="w-4 h-4" />}
            />
          </div>
          <Button
            variant={showFilters ? 'primary' : 'outline'}
            onClick={() => setShowFilters(!showFilters)}
            icon={<SlidersHorizontal className="w-4 h-4" />}
          >
            Filters
            {activeFilterCount > 0 && (
              <span className="ml-1.5 w-5 h-5 rounded-full bg-white/20 text-xs flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </Button>
        </div>

        {showFilters && (
          <div className="bg-white border border-neutral-200 rounded-2xl p-5 mb-6 animate-slide-down space-y-5 max-w-2xl mx-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-neutral-800">Filter Trainers</h3>
              {activeFilterCount > 0 && (
                <button
                  onClick={clearFilters}
                  className="text-sm text-primary-600 hover:text-primary-700 font-medium flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" />
                  Clear all
                </button>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">Areas of Expertise</label>
              <div className="flex flex-wrap gap-2">
                {EXPERTISE_FILTERS.map((skill) => (
                  <button
                    key={skill}
                    onClick={() => toggleExpertise(skill)}
                    className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-all duration-200
                      ${selectedExpertise.includes(skill)
                        ? 'bg-primary-600 text-white border-primary-600'
                        : 'bg-white text-neutral-600 border-neutral-200 hover:border-primary-300 hover:text-primary-600'
                      }`}
                  >
                    {skill}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <label className="block text-sm font-medium text-neutral-700 mb-2">
                  Minimum Experience: {minExperience} year{minExperience !== 1 ? 's' : ''}
                </label>
                <input
                  type="range"
                  min="0"
                  max="30"
                  value={minExperience}
                  onChange={(e) => setMinExperience(parseInt(e.target.value))}
                  className="w-full h-2 bg-neutral-200 rounded-full appearance-none cursor-pointer accent-primary-600"
                />
                <div className="flex justify-between text-xs text-neutral-400 mt-1">
                  <span>0</span>
                  <span>30+</span>
                </div>
              </div>

              <div className="flex items-center">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={verifiedOnly}
                    onChange={(e) => setVerifiedOnly(e.target.checked)}
                    className="w-4 h-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-sm font-medium text-neutral-700">Verified only</span>
                </label>
              </div>
            </div>
          </div>
        )}

        <div className="text-sm text-neutral-500 mb-4">
          {filteredTrainers.length} trainer{filteredTrainers.length !== 1 ? 's' : ''} found
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 text-primary-600 animate-spin" />
          </div>
        ) : filteredTrainers.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredTrainers.map((trainer) => (
              <TrainerCard
                key={trainer.user_id}
                id={trainer.user_id}
                fullName={trainer.profiles.full_name}
                avatarUrl={trainer.profiles.avatar_url}
                headline={trainer.headline}
                location={trainer.location}
                expertise={trainer.expertise}
                yearsExperience={trainer.years_experience}
                isVerified={trainer.is_verified}
                hourlyRate={trainer.hourly_rate}
                linkPrefix="/trainers"
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-16 h-16 rounded-2xl bg-neutral-100 flex items-center justify-center mb-4">
              <Users className="w-8 h-8 text-neutral-400" />
            </div>
            <h3 className="text-lg font-semibold text-neutral-800 mb-1">No trainers found</h3>
            <p className="text-sm text-neutral-500 max-w-sm">
              {searchQuery || activeFilterCount > 0
                ? 'Try adjusting your search or filters to find more trainers.'
                : 'No trainers have published their profiles yet. Check back soon.'}
            </p>
            {activeFilterCount > 0 && (
              <Button variant="outline" size="sm" onClick={clearFilters} className="mt-4">
                Clear Filters
              </Button>
            )}
          </div>
        )}

        <div className="mt-12 bg-gradient-to-br from-primary-50 to-secondary-50 rounded-2xl p-8 text-center">
          <h3 className="text-xl font-bold text-neutral-800 mb-2">Want to connect with trainers?</h3>
          <p className="text-neutral-600 mb-6 max-w-md mx-auto">
            Create a free account to message trainers, post assignments, and build your professional network.
          </p>
          <div className="flex justify-center gap-3">
            <Button
              onClick={() => navigate('/register')}
              icon={<UserPlus className="w-4 h-4" />}
            >
              Get Started Free
            </Button>
            <Button
              variant="outline"
              onClick={() => navigate('/login')}
              icon={<ArrowRight className="w-4 h-4" />}
            >
              Sign In
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
