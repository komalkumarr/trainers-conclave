import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import Button from '../../components/ui/Button';

export default function CTASection() {
  return (
    <section className="py-20 md:py-28">
      <div className="container-app">
        <div className="relative rounded-3xl overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-primary-600 via-primary-700 to-neutral-900" />

          <div className="absolute inset-0 opacity-20">
            <div className="absolute top-0 right-0 w-80 h-80 bg-secondary-400 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4" />
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-accent-400 rounded-full blur-3xl translate-y-1/2 -translate-x-1/4" />
          </div>

          <div className="relative px-8 py-16 md:px-16 md:py-20 text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10
              border border-white/20 text-sm text-white/90 mb-6">
              <Sparkles className="w-4 h-4 text-secondary-400" />
              Start Your Journey Today
            </div>

            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4 max-w-2xl mx-auto">
              Ready to Transform Corporate Training?
            </h2>

            <p className="text-lg text-white/70 mb-10 max-w-xl mx-auto">
              Join thousands of trainers, corporates, and vendors already leveraging
              the platform to build meaningful training partnerships.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to="/register">
                <Button variant="secondary" size="lg" icon={<ArrowRight className="w-5 h-5" />}>
                  Create Free Account
                </Button>
              </Link>
              <Link to="/assignments">
                <Button variant="ghost" size="lg" className="text-white border border-white/30 hover:bg-white/10">
                  Explore Assignments
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
