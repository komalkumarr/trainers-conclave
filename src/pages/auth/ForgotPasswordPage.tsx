import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, CheckCircle } from 'lucide-react';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { useAuth } from '../../contexts/AuthContext';

export default function ForgotPasswordPage() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const { error: resetError } = await resetPassword(email);

    if (resetError) {
      setError(resetError);
      setLoading(false);
      return;
    }

    setSent(true);
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex lg:w-1/2 relative">
        <div className="absolute inset-0 gradient-hero" />
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-10 w-72 h-72 bg-secondary-400 rounded-full blur-3xl" />
          <div className="absolute bottom-20 right-10 w-96 h-96 bg-accent-400 rounded-full blur-3xl" />
        </div>
        <div className="relative flex flex-col justify-center px-16 text-white">
          <h2 className="text-4xl font-bold mb-4">Reset Your Password</h2>
          <p className="text-lg text-white/70 max-w-md">
            Enter your email and we'll send you a link to reset your password.
          </p>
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

          {sent ? (
            <div className="animate-fade-in text-center">
              <div className="w-16 h-16 rounded-2xl bg-success-100 flex items-center justify-center mx-auto mb-6">
                <CheckCircle className="w-8 h-8 text-success-600" />
              </div>
              <h1 className="text-3xl font-bold text-neutral-800 mb-2">Check Your Email</h1>
              <p className="text-base text-neutral-500 mb-8">
                We've sent a password reset link to <span className="font-semibold text-neutral-700">{email}</span>.
                Click the link in the email to set a new password.
              </p>
              <Link to="/login">
                <Button variant="outline" size="lg" className="w-full">
                  Back to Sign In
                </Button>
              </Link>
            </div>
          ) : (
            <div className="animate-fade-in">
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-700 mb-6"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to sign in
              </Link>

              <h1 className="text-3xl font-bold text-neutral-800 mb-2">Forgot Password?</h1>
              <p className="text-base text-neutral-500 mb-8">
                Enter the email address associated with your account and we'll send you a reset link.
              </p>

              {error && (
                <div className="mb-6 p-4 rounded-xl bg-error-50 border border-error-200 text-error-700 text-sm">
                  {error}
                </div>
              )}

              <form className="space-y-5" onSubmit={handleSubmit}>
                <Input
                  label="Email Address"
                  type="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  icon={<Mail className="w-4 h-4" />}
                  required
                />

                <Button type="submit" size="lg" className="w-full" loading={loading}>
                  Send Reset Link
                </Button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
