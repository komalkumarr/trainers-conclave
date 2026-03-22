import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Store, Search, Download, BookOpen, Users, FileText, Award, Loader2, ArrowRight } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { MarketplaceProduct, MarketplaceCategory, MarketplaceProductType } from '../../types';
import Badge from '../../components/ui/Badge';
import Avatar from '../../components/ui/Avatar';

const TYPE_CONFIG: Record<string, { label: string; icon: typeof BookOpen; color: string }> = {
  course: { label: 'Course', icon: BookOpen, color: 'primary' },
  workshop: { label: 'Workshop', icon: Users, color: 'accent' },
  digital: { label: 'Digital', icon: Download, color: 'success' },
  material: { label: 'Material', icon: FileText, color: 'warning' },
  coaching: { label: 'Coaching', icon: Award, color: 'error' },
};

const TYPE_OPTIONS: Array<{ value: MarketplaceProductType | 'all'; label: string }> = [
  { value: 'all', label: 'All Types' },
  { value: 'course', label: 'Courses' },
  { value: 'workshop', label: 'Workshops' },
  { value: 'digital', label: 'Digital Products' },
  { value: 'material', label: 'Materials' },
  { value: 'coaching', label: 'Coaching' },
];

export default function PublicMarketplacePage() {
  const [products, setProducts] = useState<MarketplaceProduct[]>([]);
  const [categories, setCategories] = useState<MarketplaceCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterType, setFilterType] = useState<MarketplaceProductType | 'all'>('all');

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from('marketplace_products')
      .select('*, seller:profiles!marketplace_products_seller_id_fkey(*), category:marketplace_categories(*)')
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(60);

    if (filterCategory !== 'all') query = query.eq('category_id', filterCategory);
    if (filterType !== 'all') query = query.eq('product_type', filterType);
    if (search.trim()) query = query.or(`title.ilike.%${search}%,description.ilike.%${search}%`);

    const { data } = await query;
    if (data) setProducts(data as MarketplaceProduct[]);
    setLoading(false);
  }, [search, filterCategory, filterType]);

  useEffect(() => {
    supabase.from('marketplace_categories').select('*').order('name').then(({ data }) => {
      if (data) setCategories(data);
    });
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  return (
    <div className="min-h-screen bg-white">
      <div className="bg-gradient-to-br from-neutral-900 to-neutral-700 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Store className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-4xl font-bold text-white mb-3">Training Marketplace</h1>
          <p className="text-neutral-300 text-lg max-w-xl mx-auto">
            Discover courses, workshops, and training resources from certified professionals.
          </p>
          <div className="mt-8 max-w-xl mx-auto relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-400" />
            <input
              type="text"
              placeholder="Search courses, workshops, materials..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-12 pr-4 py-3.5 rounded-2xl text-neutral-800 bg-white focus:outline-none focus:ring-2 focus:ring-primary-500 shadow-lg"
            />
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col sm:flex-row gap-3 mb-8">
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() => setFilterCategory('all')}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                filterCategory === 'all' ? 'bg-neutral-900 text-white' : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
              }`}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setFilterCategory(cat.id)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                  filterCategory === cat.id ? 'bg-neutral-900 text-white' : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value as MarketplaceProductType | 'all')}
            className="ml-auto px-3 py-2 border border-neutral-200 rounded-xl text-sm text-neutral-700 bg-white focus:outline-none"
          >
            {TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-6 h-6 text-neutral-300 animate-spin" />
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-20">
            <Store className="w-12 h-12 text-neutral-200 mx-auto mb-3" />
            <p className="text-neutral-500">No products found. Try different filters.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {products.map((product) => {
              const typeConfig = TYPE_CONFIG[product.product_type] || { label: product.product_type, icon: Store, color: 'neutral' };
              const TypeIcon = typeConfig.icon;
              return (
                <Link key={product.id} to={`/register`} className="group block">
                  <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden hover:shadow-lg hover:border-neutral-300 transition-all duration-200">
                    <div className="relative aspect-video bg-gradient-to-br from-neutral-100 to-neutral-200 overflow-hidden">
                      {product.thumbnail_url ? (
                        <img src={product.thumbnail_url} alt={product.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <TypeIcon className="w-10 h-10 text-neutral-300" />
                        </div>
                      )}
                      <div className="absolute top-3 left-3">
                        <Badge variant={typeConfig.color as 'primary'} size="sm">{typeConfig.label}</Badge>
                      </div>
                    </div>
                    <div className="p-4 space-y-2.5">
                      <h3 className="font-semibold text-neutral-800 line-clamp-2 group-hover:text-primary-700 transition-colors text-sm">
                        {product.title}
                      </h3>
                      {product.seller && (
                        <div className="flex items-center gap-2">
                          <Avatar src={product.seller.avatar_url} size="xs" />
                          <span className="text-xs text-neutral-500 truncate">{product.seller.full_name}</span>
                        </div>
                      )}
                      <div className="flex items-center justify-between pt-1">
                        {product.price === 0 ? (
                          <span className="text-lg font-bold text-success-600">Free</span>
                        ) : (
                          <span className="text-lg font-bold text-neutral-800">₹{Number(product.price).toLocaleString('en-IN')}</span>
                        )}
                        <span className="text-xs text-neutral-400 flex items-center gap-1">
                          <Download className="w-3.5 h-3.5" />{product.download_count}
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {!loading && products.length > 0 && (
          <div className="mt-12 text-center">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 bg-neutral-900 text-white px-6 py-3 rounded-xl font-medium hover:bg-neutral-800 transition-colors"
            >
              Sign up to Access & Purchase <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
