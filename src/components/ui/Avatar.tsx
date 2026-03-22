import { User } from 'lucide-react';

type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

interface AvatarProps {
  src?: string | null;
  alt?: string;
  size?: AvatarSize;
  className?: string;
}

const sizeStyles: Record<AvatarSize, { container: string; icon: string }> = {
  xs: { container: 'w-6 h-6', icon: 'w-3 h-3' },
  sm: { container: 'w-8 h-8', icon: 'w-4 h-4' },
  md: { container: 'w-10 h-10', icon: 'w-5 h-5' },
  lg: { container: 'w-14 h-14', icon: 'w-7 h-7' },
  xl: { container: 'w-20 h-20', icon: 'w-10 h-10' },
};

export default function Avatar({ src, alt = '', size = 'md', className = '' }: AvatarProps) {
  const styles = sizeStyles[size];

  if (src) {
    return (
      <img
        src={src}
        alt={alt}
        className={`${styles.container} rounded-full object-cover ring-2 ring-white shadow-sm ${className}`}
      />
    );
  }

  return (
    <div
      className={`${styles.container} rounded-full bg-gradient-to-br from-primary-400 to-primary-600
        flex items-center justify-center ring-2 ring-white shadow-sm ${className}`}
    >
      <User className={`${styles.icon} text-white`} />
    </div>
  );
}
