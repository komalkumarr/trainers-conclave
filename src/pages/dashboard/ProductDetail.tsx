import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft, Download, ShoppingCart, Tag, BookOpen,
  Loader2, CheckCircle, Package, Star
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useMarketplace } from '../../hooks/useMarketplace';
import Avatar from '../../components/ui/Avatar';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import type { MarketplaceProduct } from '../../types';

const TYPE_CONFIG: Record<string, { label: string; color: string }> = {
  course: { label: 'Course', color: 'primary' },
  workshop: { label: 'Workshop', color: 'accent' },
  digital: { label: 'Digital Product', color: 'success' },
  material: { label: 'Training Material', color: 'warning' },
  coaching: { label: 'Coaching Program', color: 'error' },
};

export default function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const { profile } = useAuth();
  const { getProductById, placeOrder, hasPurchased } = useMarketplace(profile);
  const [product, setProduct] = useState<MarketplaceProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [ordering, setOrdering] = useState(false);
  const [ordered, setOrdered] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isPurchased = product ? (hasPurchased(product.id) || ordered) : false;
  const isOwner = product ? product.seller_id === profile?.id : false;

  useEffect(() => {
    if (id) {
      getProductById(id).then((p) => {
        setProduct(p);
        setLoading(false);
      });
    }
  }, [id, getProductById]);

  const handleOrder = async () => {
    if (!product) return;
    setOrdering(true);
    setError(null);
    const { error: orderError } = await placeOrder(product.id, product.price);
    if (orderError) {
      setError(orderError);
    } else {
      setOrdered(true);
    }
    setOrdering(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 text-neutral-300 animate-spin" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="text-center py-20">
        <Package className="w-12 h-12 text-neutral-200 mx-auto mb-3" />
        <p className="text-neutral-500">Product not found.</p>
        <Link to="/dashboard/marketplace" className="mt-4 inline-block text-primary-600 hover:underline text-sm">
          Back to Marketplace
        </Link>
      </div>
    );
  }

  const typeConfig = TYPE_CONFIG[product.product_type] || { label: product.product_type, color: 'neutral' };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <Link to="/dashboard/marketplace" className="inline-flex items-center gap-2 text-neutral-500 hover:text-neutral-800 text-sm transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to Marketplace
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          {product.thumbnail_url ? (
            <div className="rounded-2xl overflow-hidden aspect-video">
              <img src={product.thumbnail_url} alt={product.title} className="w-full h-full object-cover" />
            </div>
          ) : (
            <div className="rounded-2xl bg-gradient-to-br from-neutral-100 to-neutral-200 aspect-video flex items-center justify-center">
              <BookOpen className="w-16 h-16 text-neutral-300" />
            </div>
          )}

          <div className="space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant={typeConfig.color as 'primary'} size="sm">{typeConfig.label}</Badge>
              {product.category && (
                <Badge variant="neutral" size="sm">{product.category.name}</Badge>
              )}
            </div>
            <h1 className="text-2xl font-bold text-neutral-800">{product.title}</h1>
            <p className="text-neutral-600 leading-relaxed">{product.description}</p>

            {product.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {product.tags.map((tag) => (
                  <span key={tag} className="inline-flex items-center gap-1 text-xs text-neutral-500 bg-neutral-100 px-2.5 py-1 rounded-full">
                    <Tag className="w-3 h-3" /> {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <Card padding="lg" className="sticky top-4">
            <div className="space-y-4">
              <div>
                {product.price === 0 ? (
                  <div className="text-3xl font-bold text-success-600">Free</div>
                ) : (
                  <div className="text-3xl font-bold text-neutral-800">
                    ₹{Number(product.price).toLocaleString('en-IN')}
                  </div>
                )}
              </div>

              {isOwner ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm text-success-700 bg-success-50 px-3 py-2 rounded-lg">
                    <Star className="w-4 h-4" />
                    <span>This is your product</span>
                  </div>
                  <Link to={`/dashboard/marketplace/${product.id}/edit`}>
                    <Button variant="outline" className="w-full">Edit Product</Button>
                  </Link>
                </div>
              ) : isPurchased ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm text-success-700 bg-success-50 px-3 py-2 rounded-lg">
                    <CheckCircle className="w-4 h-4" />
                    <span>You own this product</span>
                  </div>
                  {product.file_url && (
                    <a href={product.file_url} target="_blank" rel="noopener noreferrer">
                      <Button variant="primary" icon={<Download className="w-4 h-4" />} className="w-full">
                        Access / Download
                      </Button>
                    </a>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {product.price === 0 ? (
                    <Button
                      variant="primary"
                      icon={<Download className="w-4 h-4" />}
                      className="w-full"
                      onClick={handleOrder}
                      loading={ordering}
                    >
                      Get for Free
                    </Button>
                  ) : (
                    <Button
                      variant="primary"
                      icon={<ShoppingCart className="w-4 h-4" />}
                      className="w-full"
                      onClick={handleOrder}
                      loading={ordering}
                    >
                      Purchase — ₹{Number(product.price).toLocaleString('en-IN')}
                    </Button>
                  )}
                  {error && <p className="text-xs text-error-600">{error}</p>}
                  {product.price > 0 && (
                    <p className="text-xs text-neutral-400 text-center">
                      Secure purchase via platform marketplace
                    </p>
                  )}
                </div>
              )}

              <div className="pt-3 border-t border-neutral-100 space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-neutral-500">Downloads</span>
                  <span className="font-medium text-neutral-800">{product.download_count}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-neutral-500">Listed on</span>
                  <span className="font-medium text-neutral-800">
                    {new Date(product.created_at).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}
                  </span>
                </div>
              </div>
            </div>
          </Card>

          {product.seller && (
            <Card padding="md">
              <h3 className="text-sm font-semibold text-neutral-700 mb-3">About the Seller</h3>
              <div className="flex items-center gap-3">
                <Avatar src={product.seller.avatar_url} size="md" />
                <div>
                  <Link
                    to={`/dashboard/trainers/${product.seller.id}`}
                    className="font-medium text-neutral-800 hover:text-primary-700 transition-colors text-sm"
                  >
                    {product.seller.full_name}
                  </Link>
                  <p className="text-xs text-neutral-500 capitalize mt-0.5">{product.seller.role}</p>
                </div>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
