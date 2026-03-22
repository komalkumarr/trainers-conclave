import { Zap, Shield, TrendingUp, Globe, MessageCircle, CalendarDays } from 'lucide-react';

const features = [
  {
    icon: Zap,
    title: 'Smart Assignment Matching',
    description: 'Post training assignments and get matched with the right trainers based on expertise, location, and availability.',
    color: 'bg-warning-100 text-warning-600',
  },
  {
    icon: Shield,
    title: 'Verified Profiles',
    description: 'Admin-verified trainer badges ensure quality and trust. Browse confident knowing credentials are validated.',
    color: 'bg-accent-100 text-accent-600',
  },
  {
    icon: TrendingUp,
    title: 'Gamification & Rewards',
    description: 'Earn points, unlock badges, and climb leaderboards through active participation and engagement.',
    color: 'bg-secondary-100 text-secondary-600',
  },
  {
    icon: Globe,
    title: 'Marketplace',
    description: 'Buy and sell training courses, workshops, and digital products in our integrated marketplace.',
    color: 'bg-primary-100 text-primary-600',
  },
  {
    icon: MessageCircle,
    title: 'Professional Networking',
    description: 'Connect with peers, share insights through posts, and build meaningful professional relationships.',
    color: 'bg-error-100 text-error-600',
  },
  {
    icon: CalendarDays,
    title: 'Events Hub',
    description: 'Host and attend corporate training events. Manage RSVPs, ticketing, and attendee engagement seamlessly.',
    color: 'bg-primary-100 text-primary-600',
  },
];

export default function FeaturesSection() {
  return (
    <section className="py-20 md:py-28 bg-neutral-100">
      <div className="container-app">
        <div className="text-center mb-16">
          <span className="inline-block px-4 py-1.5 rounded-full bg-secondary-100 text-secondary-700 text-sm font-semibold mb-4">
            Platform Features
          </span>
          <h2 className="mb-4">Everything You Need to Succeed</h2>
          <p className="text-neutral-500 max-w-2xl mx-auto text-lg">
            A comprehensive suite of tools designed for the corporate training ecosystem.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {features.map(({ icon: Icon, title, description, color }) => (
            <div
              key={title}
              className="bg-white rounded-2xl p-6 lg:p-8 border border-neutral-200
                hover:shadow-lg hover:-translate-y-1 transition-all duration-300 group"
            >
              <div className={`w-12 h-12 rounded-xl ${color}
                flex items-center justify-center mb-5 group-hover:scale-110 transition-transform`}>
                <Icon className="w-6 h-6" />
              </div>
              <h4 className="text-lg font-bold text-neutral-800 mb-2">{title}</h4>
              <p className="text-sm text-neutral-500 leading-relaxed">{description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
