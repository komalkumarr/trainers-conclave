import { type ReactNode } from 'react';
import { Construction } from 'lucide-react';

interface PlaceholderPageProps {
  title: string;
  description?: string;
  icon?: ReactNode;
}

export default function PlaceholderPage({ title, description, icon }: PlaceholderPageProps) {
  return (
    <div className="min-h-screen pt-24 pb-16 flex items-center justify-center">
      <div className="text-center px-4">
        <div className="w-16 h-16 rounded-2xl bg-primary-100 flex items-center justify-center mx-auto mb-6">
          {icon || <Construction className="w-8 h-8 text-primary-600" />}
        </div>
        <h1 className="text-2xl md:text-3xl font-bold text-neutral-800 mb-3">{title}</h1>
        <p className="text-neutral-500 max-w-md mx-auto">
          {description || 'This section is coming soon. We are building something great!'}
        </p>
      </div>
    </div>
  );
}
