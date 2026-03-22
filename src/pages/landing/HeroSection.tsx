import { Link } from 'react-router-dom';
import { ArrowRight, Users, Briefcase, Award } from 'lucide-react';
import Button from '../../components/ui/Button';

const stats = [
  { value: '10K+', label: 'Trainers', icon: Users },
  { value: '2K+', label: 'Companies', icon: Briefcase },
  { value: '50K+', label: 'Assignments', icon: Award },
];

export default function HeroSection() {
  return (
    <section className="relative min-h-screen flex items-center overflow-hidden">
      <div className="absolute inset-0 gradient-hero" />

      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-20 left-10 w-72 h-72 bg-secondary-400 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-primary-400 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-accent-400 rounded-full blur-3xl" />
      </div>

      <div className="relative container-app pt-24 pb-16 md:pt-32 md:pb-24">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-sm
            border border-white/20 text-sm text-white/90 mb-8 animate-fade-in">
            <span className="w-2 h-2 rounded-full bg-accent-400 animate-pulse" />
            The #1 Platform for Corporate Training
          </div>

          <h1 className="text-white text-4xl md:text-5xl lg:text-6xl font-bold leading-tight mb-6 animate-slide-up">
            Connect. Train.{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-secondary-300 to-secondary-500">
              Transform.
            </span>
          </h1>

          <p className="text-lg md:text-xl text-white/80 leading-relaxed mb-10 max-w-2xl animate-slide-up"
            style={{ animationDelay: '0.1s' }}>
            The premier networking platform where corporate trainers, enterprises, and vendors
            come together to create impactful learning experiences.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 mb-16 animate-slide-up"
            style={{ animationDelay: '0.2s' }}>
            <Link to="/register">
              <Button variant="secondary" size="lg" icon={<ArrowRight className="w-5 h-5" />}>
                Join the Community
              </Button>
            </Link>
            <Link to="/assignments">
              <Button variant="ghost" size="lg" className="text-white border border-white/30 hover:bg-white/10">
                Browse Assignments
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-3 gap-6 md:gap-12 animate-slide-up"
            style={{ animationDelay: '0.3s' }}>
            {stats.map(({ value, label, icon: Icon }) => (
              <div key={label} className="text-center sm:text-left">
                <div className="flex items-center justify-center sm:justify-start gap-2 mb-1">
                  <Icon className="w-5 h-5 text-secondary-400 hidden sm:block" />
                  <span className="text-2xl md:text-3xl font-bold text-white">{value}</span>
                </div>
                <span className="text-sm text-white/60">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-neutral-50 to-transparent" />
    </section>
  );
}
