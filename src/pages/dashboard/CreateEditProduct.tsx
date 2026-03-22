import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ArrowLeft, Plus, X, Package, Loader2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useMarketplace } from '../../hooks/useMarketplace';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import type { MarketplaceProductType, MarketplaceProduct } from '../../types';

const TYPE_OPTIONS = [
  { value: '', label: 'Select product type' },
  { value: 'course', label: 'Course' },
  { value: 'workshop', label: 'Workshop' },
  { value: 'digital', label: 'Digital Product' },
  { value: 'material', label: 'Training Material' },
  { value: 'coaching', label: 'Coaching Program' },
];

const STATUS_OPTIONS = [
  { value: 'active', label: 'Active (visible to buyers)' },
  { value: 'draft', label: 'Draft (not visible)' },
];

export default function CreateEditProduct() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const { profile } = useAuth();
  const { createProduct, updateProduct, categories, getProductById } = useMarketplace(profile);

  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(isEdit);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [tagInput, setTagInput] = useState('');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [productType, setProductType] = useState<MarketplaceProductType | ''>('');
  const [price, setPrice] = useState('0');
  const [categoryId, setCategoryId] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [status, setStatus] = useState<'active' | 'draft'>('active');

  useEffect(() => {
    if (isEdit && id) {
      getProductById(id).then((product: MarketplaceProduct | null) => {
        if (product) {
          setTitle(product.title);
          setDescription(product.description);
          setProductType(product.product_type);
          setPrice(String(product.price));
          setCategoryId(product.category_id || '');
          setThumbnailUrl(product.thumbnail_url || '');
          setFileUrl(product.file_url || '');
          setTags(product.tags);
          setStatus(product.status === 'archived' ? 'draft' : product.status as 'active' | 'draft');
        }
        setLoading(false);
      });
    }
  }, [isEdit, id, getProductById]);

  const addTag = (tag: string) => {
    const trimmed = tag.trim();
    if (trimmed && !tags.includes(trimmed)) {
      setTags((prev) => [...prev, trimmed]);
    }
    setTagInput('');
  };

  const removeTag = (tag: string) => setTags((prev) => prev.filter((t) => t !== tag));

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!title.trim()) errs.title = 'Title is required';
    if (!description.trim()) errs.description = 'Description is required';
    if (!productType) errs.productType = 'Product type is required';
    if (isNaN(Number(price)) || Number(price) < 0) errs.price = 'Price must be a valid non-negative number';
    return errs;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    setErrors({});
    setSaving(true);

    const data = {
      title: title.trim(),
      description: description.trim(),
      product_type: productType as MarketplaceProductType,
      price: Number(price),
      category_id: categoryId || null,
      thumbnail_url: thumbnailUrl.trim() || undefined,
      file_url: fileUrl.trim() || undefined,
      tags,
      status,
    };

    let result;
    if (isEdit && id) {
      result = await updateProduct(id, data);
    } else {
      result = await createProduct(data);
    }

    setSaving(false);
    if (!result.error) {
      navigate('/dashboard/marketplace');
    } else {
      setErrors({ submit: result.error });
    }
  };

  const allowedRoles = ['trainer', 'vendor', 'admin'];
  if (profile && !allowedRoles.includes(profile.role)) {
    return (
      <div className="text-center py-20">
        <p className="text-neutral-500">You do not have permission to list products.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 text-neutral-300 animate-spin" />
      </div>
    );
  }

  const categoryOptions = [
    { value: '', label: 'No category' },
    ...categories.map((c) => ({ value: c.id, label: c.name })),
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center gap-3">
        <Link to="/dashboard/marketplace" className="text-neutral-400 hover:text-neutral-700 transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-neutral-800">{isEdit ? 'Edit Product' : 'List a New Product'}</h1>
          <p className="text-neutral-500 mt-0.5 text-sm">
            {isEdit ? 'Update your product details.' : 'Share your knowledge and expertise with the community.'}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <Card padding="lg">
          <h2 className="text-base font-semibold text-neutral-800 mb-4 flex items-center gap-2">
            <Package className="w-4 h-4 text-primary-600" /> Product Details
          </h2>
          <div className="space-y-4">
            <Input
              label="Product Title"
              placeholder="e.g. Leadership Essentials — Complete Training Package"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              error={errors.title}
              required
            />

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                placeholder="Describe what buyers will get, who it's for, and what outcomes they can expect..."
                className={`w-full px-3.5 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none ${
                  errors.description ? 'border-error-400' : 'border-neutral-300'
                }`}
              />
              {errors.description && <p className="mt-1 text-xs text-error-600">{errors.description}</p>}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Select
                label="Product Type"
                value={productType}
                onChange={(e) => setProductType(e.target.value as MarketplaceProductType)}
                options={TYPE_OPTIONS}
                error={errors.productType}
                required
              />
              <Select
                label="Category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                options={categoryOptions}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Price (₹)"
                type="number"
                min="0"
                step="1"
                placeholder="0 for free"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                error={errors.price}
              />
              <Select
                label="Status"
                value={status}
                onChange={(e) => setStatus(e.target.value as 'active' | 'draft')}
                options={STATUS_OPTIONS}
              />
            </div>
          </div>
        </Card>

        <Card padding="lg">
          <h2 className="text-base font-semibold text-neutral-800 mb-4">Media & Files</h2>
          <div className="space-y-4">
            <Input
              label="Thumbnail Image URL"
              placeholder="https://example.com/image.jpg"
              value={thumbnailUrl}
              onChange={(e) => setThumbnailUrl(e.target.value)}
            />
            <Input
              label="Product File / External Link URL"
              placeholder="https://example.com/resource or download link"
              value={fileUrl}
              onChange={(e) => setFileUrl(e.target.value)}
            />
            <p className="text-xs text-neutral-400">For digital products and materials, provide a download or access link. This will only be shown to buyers.</p>
          </div>
        </Card>

        <Card padding="lg">
          <h2 className="text-base font-semibold text-neutral-800 mb-4">Tags</h2>
          <div className="space-y-3">
            <div className="flex gap-2">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTag(tagInput); } }}
                placeholder="Add a tag and press Enter"
                className="flex-1 px-3.5 py-2.5 border border-neutral-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
              <button
                type="button"
                onClick={() => addTag(tagInput)}
                className="px-3 py-2.5 bg-neutral-100 hover:bg-neutral-200 rounded-xl transition-colors"
              >
                <Plus className="w-4 h-4 text-neutral-600" />
              </button>
            </div>
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <span key={tag} className="inline-flex items-center gap-1.5 bg-primary-50 text-primary-700 text-sm px-3 py-1 rounded-full">
                    {tag}
                    <button type="button" onClick={() => removeTag(tag)}>
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </Card>

        {errors.submit && (
          <p className="text-sm text-error-600 bg-error-50 px-4 py-3 rounded-xl">{errors.submit}</p>
        )}

        <div className="flex gap-3">
          <Button type="submit" variant="primary" loading={saving} className="flex-1">
            {isEdit ? 'Save Changes' : 'List Product'}
          </Button>
          <Link to="/dashboard/marketplace">
            <Button type="button" variant="outline">Cancel</Button>
          </Link>
        </div>
      </form>
    </div>
  );
}
