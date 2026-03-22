import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Store, Plus, Package, ShoppingBag, TrendingUp, Search, Loader2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useMarketplace } from '../../hooks/useMarketplace';
import { useToast } from '../../components/ui/Toast';
import ProductCard from '../../components/marketplace/ProductCard';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Badge from '../../components/ui/Badge';
import type { MarketplaceProductType } from '../../types';

const TYPE_OPTIONS: Array<{ value: MarketplaceProductType | 'all'; label: string }> = [
  { value: 'all', label: 'All Types' },
  { value: 'course', label: 'Courses' },
  { value: 'workshop', label: 'Workshops' },
  { value: 'digital', label: 'Digital Products' },
  { value: 'material', label: 'Training Materials' },
  { value: 'coaching', label: 'Coaching Programs' },
];

type Tab = 'browse' | 'my-products' | 'my-orders' | 'sales';

export default function MarketplacePage() {
  const { profile } = useAuth();
  const {
    products, myProducts, myOrders, mySales, categories, loading,
    filterCategory, setFilterCategory, filterType, setFilterType,
    searchQuery, setSearchQuery, deleteProduct, hasPurchased,
    totalRevenue, totalCommission,
  } = useMarketplace(profile);
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<Tab>('browse');

  const canSell = profile?.role === 'trainer' || profile?.role === 'vendor' || profile?.role === 'admin';

  const tabs: Array<{ id: Tab; label: string; icon: typeof Store; show: boolean }> = [
    { id: 'browse', label: 'Browse', icon: Store, show: true },
    { id: 'my-products', label: 'My Products', icon: Package, show: canSell },
    { id: 'my-orders', label: 'My Purchases', icon: ShoppingBag, show: true },
    { id: 'sales', label: 'Sales & Revenue', icon: TrendingUp, show: canSell },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-800">Marketplace</h1>
          <p className="text-neutral-500 mt-1">Discover courses, workshops, and training materials.</p>
        </div>
        {canSell && (
          <Link to="/dashboard/marketplace/new">
            <Button variant="primary" size="sm" icon={<Plus className="w-4 h-4" />}>List a Product</Button>
          </Link>
        )}
      </div>

      <div className="flex gap-1 border-b border-neutral-200">
        {tabs.filter((t) => t.show).map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px ${
                activeTab === tab.id
                  ? 'border-primary-500 text-primary-700'
                  : 'border-transparent text-neutral-500 hover:text-neutral-700'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'browse' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <Input
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                icon={<Search className="w-4 h-4" />}
              />
            </div>
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="px-3 py-2 border border-neutral-300 rounded-lg text-sm text-neutral-700 bg-white focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as MarketplaceProductType | 'all')}
              className="px-3 py-2 border border-neutral-300 rounded-lg text-sm text-neutral-700 bg-white focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              {TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="w-6 h-6 text-neutral-300 animate-spin" />
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-16">
              <Store className="w-12 h-12 text-neutral-200 mx-auto mb-3" />
              <p className="text-neutral-500">No products found. Try adjusting your filters.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} isPurchased={hasPurchased(product.id)} />
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'my-products' && canSell && (
        <div className="space-y-4">
          {myProducts.length === 0 ? (
            <div className="text-center py-16">
              <Package className="w-12 h-12 text-neutral-200 mx-auto mb-3" />
              <p className="text-neutral-500 mb-4">You haven't listed any products yet.</p>
              <Link to="/dashboard/marketplace/new">
                <Button variant="primary" size="sm" icon={<Plus className="w-4 h-4" />}>List Your First Product</Button>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {myProducts.map((product) => (
                <div key={product.id} className="relative group">
                  <ProductCard product={product} />
                  <div className="absolute top-3 right-3 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Link
                      to={`/dashboard/marketplace/${product.id}/edit`}
                      className="bg-white text-neutral-700 text-xs px-2 py-1 rounded-lg shadow-md border border-neutral-200 hover:bg-neutral-50"
                    >
                      Edit
                    </Link>
                    <button
                      onClick={async (e) => {
                        e.preventDefault();
                        if (!confirm('Are you sure you want to delete this product?')) return;
                        const r = await deleteProduct(product.id);
                        if (r?.error) showToast(r.error, 'error');
                      }}
                      className="bg-white text-error-600 text-xs px-2 py-1 rounded-lg shadow-md border border-neutral-200 hover:bg-error-50"
                    >
                      Delete
                    </button>
                  </div>
                  <div className="mt-2 flex items-center justify-between px-1">
                    <Badge variant={product.status === 'active' ? 'success' : product.status === 'draft' ? 'warning' : 'neutral'} size="sm">
                      {product.status}
                    </Badge>
                    <span className="text-xs text-neutral-400">{product.download_count} downloads</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'my-orders' && (
        <div className="space-y-3">
          {myOrders.length === 0 ? (
            <div className="text-center py-16">
              <ShoppingBag className="w-12 h-12 text-neutral-200 mx-auto mb-3" />
              <p className="text-neutral-500">You haven't purchased anything yet.</p>
            </div>
          ) : (
            myOrders.map((order) => (
              <Card key={order.id} padding="md">
                <div className="flex items-center gap-4">
                  {order.product?.thumbnail_url ? (
                    <img src={order.product.thumbnail_url} alt="" className="w-16 h-12 rounded-lg object-cover" />
                  ) : (
                    <div className="w-16 h-12 rounded-lg bg-neutral-100 flex items-center justify-center">
                      <Package className="w-5 h-5 text-neutral-300" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <Link
                      to={`/dashboard/marketplace/${order.product_id}`}
                      className="font-medium text-neutral-800 hover:text-primary-700 transition-colors line-clamp-1"
                    >
                      {order.product?.title || 'Product'}
                    </Link>
                    <p className="text-xs text-neutral-400 mt-0.5">
                      {new Date(order.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-neutral-800">
                      {order.amount === 0 ? 'Free' : `₹${Number(order.amount).toLocaleString('en-IN')}`}
                    </p>
                    <Badge variant={order.status === 'completed' ? 'success' : 'warning'} size="sm">{order.status}</Badge>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {activeTab === 'sales' && canSell && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card padding="md">
              <p className="text-sm text-neutral-500">Total Revenue (after commission)</p>
              <p className="text-2xl font-bold text-neutral-800 mt-1">₹{totalRevenue.toLocaleString('en-IN')}</p>
            </Card>
            <Card padding="md">
              <p className="text-sm text-neutral-500">Platform Commission</p>
              <p className="text-2xl font-bold text-neutral-800 mt-1">₹{totalCommission.toLocaleString('en-IN')}</p>
            </Card>
            <Card padding="md">
              <p className="text-sm text-neutral-500">Total Orders</p>
              <p className="text-2xl font-bold text-neutral-800 mt-1">{mySales.filter((o) => o.status === 'completed').length}</p>
            </Card>
          </div>

          {mySales.length === 0 ? (
            <div className="text-center py-12">
              <TrendingUp className="w-12 h-12 text-neutral-200 mx-auto mb-3" />
              <p className="text-neutral-500">No sales yet. Keep growing your product catalog!</p>
            </div>
          ) : (
            <Card padding="none">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-neutral-50 border-b border-neutral-200">
                    <tr>
                      <th className="px-4 py-3 text-left font-medium text-neutral-600">Product</th>
                      <th className="px-4 py-3 text-left font-medium text-neutral-600">Buyer</th>
                      <th className="px-4 py-3 text-right font-medium text-neutral-600">Amount</th>
                      <th className="px-4 py-3 text-right font-medium text-neutral-600">Commission</th>
                      <th className="px-4 py-3 text-right font-medium text-neutral-600">Your Payout</th>
                      <th className="px-4 py-3 text-left font-medium text-neutral-600">Date</th>
                      <th className="px-4 py-3 text-left font-medium text-neutral-600">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {mySales.map((order) => (
                      <tr key={order.id} className="hover:bg-neutral-50">
                        <td className="px-4 py-3 font-medium text-neutral-800">{order.product?.title || 'Product'}</td>
                        <td className="px-4 py-3 text-neutral-600">{order.buyer?.full_name || 'User'}</td>
                        <td className="px-4 py-3 text-right text-neutral-800">₹{Number(order.amount).toLocaleString('en-IN')}</td>
                        <td className="px-4 py-3 text-right text-error-600">-₹{Number(order.commission_amount).toLocaleString('en-IN')}</td>
                        <td className="px-4 py-3 text-right font-semibold text-success-700">₹{Number(order.seller_payout).toLocaleString('en-IN')}</td>
                        <td className="px-4 py-3 text-neutral-500">{new Date(order.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</td>
                        <td className="px-4 py-3">
                          <Badge variant={order.status === 'completed' ? 'success' : 'warning'} size="sm">{order.status}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
