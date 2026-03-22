import { Download, BookOpen, Users, FileText, Award, Wrench } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { MarketplaceProduct } from '../../types';
import Badge from '../ui/Badge';
import Avatar from '../ui/Avatar';

const TYPE_CONFIG: Record<string, { label: string; icon: typeof BookOpen; color: string }> = {
  course: { label: 'Course', icon: BookOpen, color: 'primary' },
  workshop: { label: 'Workshop', icon: Users, color: 'accent' },
  digital: { label: 'Digital', icon: Download, color: 'success' },
  material: { label: 'Material', icon: FileText, color: 'warning' },
  coaching: { label: 'Coaching', icon: Award, color: 'error' },
};

interface ProductCardProps {
  product: MarketplaceProduct;
  isPurchased?: boolean;
  linkPrefix?: string;
}

export default function ProductCard({ product, isPurchased, linkPrefix = '/dashboard/marketplace' }: ProductCardProps) {
  const typeConfig = TYPE_CONFIG[product.product_type] || { label: product.product_type, icon: Wrench, color: 'neutral' };
  const TypeIcon = typeConfig.icon;

  return (
    <Link to={`${linkPrefix}/${product.id}`} className="group block">
      <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden hover:shadow-lg hover:border-primary-200 transition-all duration-200">
        <div className="relative aspect-video bg-gradient-to-br from-neutral-100 to-neutral-200 overflow-hidden">
          {product.thumbnail_url ? (
            <img
              src={product.thumbnail_url}
              alt={product.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <TypeIcon className="w-12 h-12 text-neutral-300" />
            </div>
          )}
          <div className="absolute top-3 left-3">
            <Badge variant={typeConfig.color as 'primary'} size="sm">{typeConfig.label}</Badge>
          </div>
          {isPurchased && (
            <div className="absolute top-3 right-3">
              <Badge variant="success" size="sm">Purchased</Badge>
            </div>
          )}
        </div>

        <div className="p-4 space-y-3">
          <h3 className="font-semibold text-neutral-800 line-clamp-2 group-hover:text-primary-700 transition-colors text-sm leading-snug">
            {product.title}
          </h3>

          {product.seller && (
            <div className="flex items-center gap-2">
              <Avatar src={product.seller.avatar_url} size="xs" />
              <span className="text-xs text-neutral-500 truncate">{product.seller.full_name}</span>
            </div>
          )}

          {product.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {product.tags.slice(0, 3).map((tag) => (
                <span key={tag} className="text-xs bg-neutral-100 text-neutral-500 px-2 py-0.5 rounded-full">{tag}</span>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-1">
              {product.price === 0 ? (
                <span className="text-lg font-bold text-success-600">Free</span>
              ) : (
                <span className="text-lg font-bold text-neutral-800">₹{Number(product.price).toLocaleString('en-IN')}</span>
              )}
            </div>
            <div className="flex items-center gap-1 text-xs text-neutral-400">
              <Download className="w-3.5 h-3.5" />
              <span>{product.download_count}</span>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}
