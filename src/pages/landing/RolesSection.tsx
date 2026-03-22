import { Link } from 'react-router-dom';
import { GraduationCap, Building2, Store, ArrowRight } from 'lucide-react';
import Card from '../../components/ui/Card';

const roles = [
  {
    icon: GraduationCap,
    title: 'For Trainers',
    description: 'Showcase your expertise, apply to corporate training assignments, earn recognition, and grow your professional network.',
    features: ['Build a standout profile', 'Apply to assignments', 'Earn badges & points', 'Sell training materials'],
    color: 'from-primary-500 to-primary-700',
    bgAccent: 'bg-primary-50',
    textAccent: 'text-primary-600',
    href: '/register?role=trainer',
  },
  {
    icon: Building2,
    title: 'For Corporates',
    description: 'Find qualified trainers for your organization, post assignments, manage applications, and build your training pipeline.',
    features: ['Post training assignments', 'Review trainer applications', 'Track assignment progress', 'Host corporate events'],
    color: 'from-secondary-500 to-secondary-700',
    bgAccent: 'bg-secondary-50',
    textAccent: 'text-secondary-600',
    href: '/register?role=corporate',
  },
  {
    icon: Store,
    title: 'For Vendors',
    description: 'Offer training services, participate in the marketplace, collaborate on assignments, and expand your business reach.',
    features: ['Sell products & services', 'Post assignments', 'Join the marketplace', 'Network with enterprises'],
    color: 'from-accent-500 to-accent-700',
    bgAccent: 'bg-accent-50',
    textAccent: 'text-accent-600',
    href: '/register?role=vendor',
  },
];

export default function RolesSection() {
  return (
    <section className="py-20 md:py-28">
      <div className="container-app">
        <div className="text-center mb-16">
          <span className="inline-block px-4 py-1.5 rounded-full bg-primary-100 text-primary-700 text-sm font-semibold mb-4">
            Who It's For
          </span>
          <h2 className="mb-4">One Platform, Multiple Roles</h2>
          <p className="text-neutral-500 max-w-2xl mx-auto text-lg">
            Whether you're a trainer seeking opportunities, a corporation building teams,
            or a vendor offering services -- there's a place for you.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
          {roles.map(({ icon: Icon, title, description, features, color, bgAccent, textAccent, href }) => (
            <Card key={title} hover className="flex flex-col">
              <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${color}
                flex items-center justify-center mb-6 shadow-sm`}>
                <Icon className="w-7 h-7 text-white" />
              </div>

              <h3 className="text-xl font-bold text-neutral-800 mb-3">{title}</h3>
              <p className="text-neutral-500 text-sm leading-relaxed mb-6">{description}</p>

              <ul className="space-y-3 mb-8 flex-1">
                {features.map((feature) => (
                  <li key={feature} className="flex items-center gap-3 text-sm">
                    <span className={`w-6 h-6 rounded-lg ${bgAccent} ${textAccent}
                      flex items-center justify-center shrink-0 text-xs font-bold`}>
                      &#10003;
                    </span>
                    <span className="text-neutral-600">{feature}</span>
                  </li>
                ))}
              </ul>

              <Link
                to={href}
                className={`inline-flex items-center gap-2 ${textAccent} font-semibold text-sm
                  hover:gap-3 transition-all`}
              >
                Get Started <ArrowRight className="w-4 h-4" />
              </Link>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
