import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { GraduationCap, Building2, Store, Mail, Lock, User, Eye, EyeOff, ArrowLeft, Check } from 'lucide-react';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { useAuth } from '../../contexts/AuthContext';
import type { UserRole } from '../../types';

const roles: { value: UserRole; label: string; icon: typeof GraduationCap; description: string; color: string }[] = [
  {
    value: 'trainer',
    label: 'Trainer',
    icon: GraduationCap,
    description: 'Showcase expertise & apply to assignments',
    color: 'from-primary-500 to-primary-700',
  },
  {
    value: 'corporate',
    label: 'Corporate',
    icon: Building2,
    description: 'Post assignments & find trainers',
    color: 'from-secondary-500 to-secondary-700',
  },
  {
    value: 'vendor',
    label: 'Vendor',
    icon: Store,
    description: 'Offer services & join marketplace',
    color: 'from-accent-500 to-accent-700',
  },
];

export default function RegisterPage() {
  const navigate = useNavigate();
  const { signUp } = useAuth();
  const [searchParams] = useSearchParams();
  const preselectedRole = searchParams.get('role') as UserRole | null;

  const [step, setStep] = useState(preselectedRole ? 2 : 1);
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(preselectedRole);
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRole) return;
    if (!agreed) {
      setError('Please accept the Terms of Service and Privacy Policy.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setError('');
    setLoading(true);

    const { error: signUpError } = await signUp(email, password, fullName, selectedRole);

    if (signUpError) {
      setError(signUpError);
      setLoading(false);
      return;
    }

    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex lg:w-1/2 relative">
        <div className="absolute inset-0 bg-gradient-to-br from-secondary-500 via-secondary-600 to-neutral-900" />
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 right-10 w-72 h-72 bg-primary-400 rounded-full blur-3xl" />
          <div className="absolute bottom-20 left-10 w-96 h-96 bg-accent-400 rounded-full blur-3xl" />
        </div>
        <div className="relative flex flex-col justify-center px-16 text-white">
          <h2 className="text-4xl font-bold mb-4">Join the Community</h2>
          <p className="text-lg text-white/70 max-w-md mb-8">
            Create your account and start building meaningful training partnerships today.
          </p>
          <div className="space-y-4">
            {['Free to get started', 'Access to training assignments', 'Professional networking'].map((item) => (
              <div key={item} className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center">
                  <Check className="w-3.5 h-3.5 text-white" />
                </div>
                <span className="text-white/80">{item}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-6 sm:p-8">
        <div className="w-full max-w-md">
          <Link to="/" className="flex items-center mb-10">
            <img
              src="/234264543.png"
              alt="Trainers Conclave"
              className="h-11 w-auto object-contain"
            />
          </Link>

          <div className="flex items-center gap-3 mb-8">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold
              ${step >= 1 ? 'bg-primary-600 text-white' : 'bg-neutral-200 text-neutral-500'}`}>
              1
            </div>
            <div className={`flex-1 h-1 rounded-full ${step >= 2 ? 'bg-primary-600' : 'bg-neutral-200'}`} />
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold
              ${step >= 2 ? 'bg-primary-600 text-white' : 'bg-neutral-200 text-neutral-500'}`}>
              2
            </div>
          </div>

          {error && (
            <div className="mb-6 p-4 rounded-xl bg-error-50 border border-error-200 text-error-700 text-sm">
              {error}
            </div>
          )}

          {step === 1 && (
            <div className="animate-fade-in">
              <h1 className="text-3xl font-bold text-neutral-800 mb-2">Choose Your Role</h1>
              <p className="text-base text-neutral-500 mb-8">Select how you want to use the platform.</p>

              <div className="space-y-3">
                {roles.map(({ value, label, icon: Icon, description, color }) => (
                  <button
                    key={value}
                    onClick={() => {
                      setSelectedRole(value);
                      setStep(2);
                    }}
                    className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 text-left
                      transition-all duration-200 hover:shadow-md
                      ${selectedRole === value
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-neutral-200 hover:border-neutral-300'
                      }`}
                  >
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${color}
                      flex items-center justify-center shrink-0 shadow-sm`}>
                      <Icon className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <div className="font-semibold text-neutral-800">{label}</div>
                      <div className="text-sm text-neutral-500">{description}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="animate-fade-in">
              <button
                onClick={() => setStep(1)}
                className="flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-700 mb-6"
              >
                <ArrowLeft className="w-4 h-4" />
                Change role
              </button>

              <h1 className="text-3xl font-bold text-neutral-800 mb-2">Create Your Account</h1>
              <p className="text-base text-neutral-500 mb-8">
                Signing up as a <span className="font-semibold text-primary-600 capitalize">{selectedRole}</span>.
              </p>

              <form className="space-y-5" onSubmit={handleSubmit}>
                <Input
                  label="Full Name"
                  type="text"
                  placeholder="John Doe"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  icon={<User className="w-4 h-4" />}
                  required
                />

                <Input
                  label="Email Address"
                  type="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  icon={<Mail className="w-4 h-4" />}
                  required
                />

                <div className="relative">
                  <Input
                    label="Password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Create a strong password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    icon={<Lock className="w-4 h-4" />}
                    helperText="Must be at least 8 characters"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-9 text-neutral-400 hover:text-neutral-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                    className="w-4 h-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500 mt-0.5"
                  />
                  <span className="text-sm text-neutral-600">
                    I agree to the{' '}
                    <Link to="/terms" className="text-primary-600 hover:underline">Terms of Service</Link>
                    {' '}and{' '}
                    <Link to="/privacy" className="text-primary-600 hover:underline">Privacy Policy</Link>
                  </span>
                </label>

                <Button type="submit" size="lg" className="w-full" loading={loading}>
                  Create Account
                </Button>
              </form>
            </div>
          )}

          <p className="mt-8 text-center text-sm text-neutral-500">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-primary-600 hover:text-primary-700">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
