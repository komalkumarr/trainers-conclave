import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import type {
  Profile,
  MarketplaceProduct,
  MarketplaceCategory,
  MarketplaceOrder,
  MarketplaceProductType,
  MarketplaceProductStatus,
} from '../types';

export function useMarketplace(profile: Profile | null) {
  const [products, setProducts] = useState<MarketplaceProduct[]>([]);
  const [myProducts, setMyProducts] = useState<MarketplaceProduct[]>([]);
  const [myOrders, setMyOrders] = useState<MarketplaceOrder[]>([]);
  const [mySales, setMySales] = useState<MarketplaceOrder[]>([]);
  const [categories, setCategories] = useState<MarketplaceCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterType, setFilterType] = useState<MarketplaceProductType | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [purchasedProductIds, setPurchasedProductIds] = useState<Set<string>>(new Set());

  const fetchCategories = useCallback(async () => {
    const { data } = await supabase
      .from('marketplace_categories')
      .select('*')
      .order('name');
    if (data) setCategories(data);
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from('marketplace_products')
      .select('*, seller:profiles!marketplace_products_seller_id_fkey(*), category:marketplace_categories(*)')
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(60);

    if (filterCategory !== 'all') {
      query = query.eq('category_id', filterCategory);
    }
    if (filterType !== 'all') {
      query = query.eq('product_type', filterType);
    }
    if (searchQuery.trim()) {
      query = query.or(`title.ilike.%${searchQuery}%,description.ilike.%${searchQuery}%`);
    }

    const { data, error } = await query;
    if (!error && data) setProducts(data as MarketplaceProduct[]);
    setLoading(false);
  }, [filterCategory, filterType, searchQuery]);

  const fetchMyProducts = useCallback(async () => {
    if (!profile) return;
    const { data } = await supabase
      .from('marketplace_products')
      .select('*, category:marketplace_categories(*)')
      .eq('seller_id', profile.id)
      .order('created_at', { ascending: false });
    if (data) setMyProducts(data as MarketplaceProduct[]);
  }, [profile]);

  const fetchMyOrders = useCallback(async () => {
    if (!profile) return;
    const { data } = await supabase
      .from('marketplace_orders')
      .select('*, product:marketplace_products(*, seller:profiles!marketplace_products_seller_id_fkey(*))')
      .eq('buyer_id', profile.id)
      .order('created_at', { ascending: false });
    if (data) {
      setMyOrders(data as MarketplaceOrder[]);
      setPurchasedProductIds(new Set(data.map((o) => o.product_id)));
    }
  }, [profile]);

  const fetchMySales = useCallback(async () => {
    if (!profile) return;
    const myProductIds = myProducts.map((p) => p.id);
    if (myProductIds.length === 0) return;
    const { data } = await supabase
      .from('marketplace_orders')
      .select('*, product:marketplace_products(*), buyer:profiles!marketplace_orders_buyer_id_fkey(*)')
      .in('product_id', myProductIds)
      .order('created_at', { ascending: false });
    if (data) setMySales(data as MarketplaceOrder[]);
  }, [profile, myProducts]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    if (profile) {
      fetchMyProducts();
      fetchMyOrders();
    }
  }, [profile, fetchMyProducts, fetchMyOrders]);

  useEffect(() => {
    if (profile && myProducts.length > 0) {
      fetchMySales();
    }
  }, [profile, myProducts, fetchMySales]);

  const createProduct = async (data: {
    title: string;
    description: string;
    product_type: MarketplaceProductType;
    price: number;
    category_id: string | null;
    thumbnail_url?: string;
    file_url?: string;
    tags: string[];
    status: MarketplaceProductStatus;
  }) => {
    if (!profile) return { error: 'Not authenticated' };
    const { error } = await supabase.from('marketplace_products').insert({
      ...data,
      seller_id: profile.id,
    });
    if (!error) await fetchMyProducts();
    return { error: error?.message || null };
  };

  const updateProduct = async (id: string, data: Partial<MarketplaceProduct>) => {
    const { error } = await supabase
      .from('marketplace_products')
      .update({ ...data, updated_at: new Date().toISOString() })
      .eq('id', id);
    if (!error) await fetchMyProducts();
    return { error: error?.message || null };
  };

  const deleteProduct = async (id: string) => {
    const { error } = await supabase.from('marketplace_products').delete().eq('id', id);
    if (!error) {
      setMyProducts((prev) => prev.filter((p) => p.id !== id));
    }
    return { error: error?.message || null };
  };

  const placeOrder = async (productId: string, amount: number) => {
    if (!profile) return { error: 'Not authenticated' };
    const { error } = await supabase.from('marketplace_orders').insert({
      buyer_id: profile.id,
      product_id: productId,
      amount,
      status: 'completed',
    });
    if (error) return { error: error.message };
    await fetchMyOrders();
    const { error: rpcError } = await supabase.rpc('increment_download_count', { product_id: productId });
    if (rpcError) return { error: null };
    return { error: null };
  };

  const hasPurchased = (productId: string) => purchasedProductIds.has(productId);

  const getProductById = useCallback(async (id: string): Promise<MarketplaceProduct | null> => {
    const { data } = await supabase
      .from('marketplace_products')
      .select('*, seller:profiles!marketplace_products_seller_id_fkey(*), category:marketplace_categories(*)')
      .eq('id', id)
      .maybeSingle();
    return data as MarketplaceProduct | null;
  }, []);

  const totalRevenue = mySales
    .filter((o) => o.status === 'completed')
    .reduce((sum, o) => sum + Number(o.seller_payout), 0);

  const totalCommission = mySales
    .filter((o) => o.status === 'completed')
    .reduce((sum, o) => sum + Number(o.commission_amount), 0);

  return {
    products,
    myProducts,
    myOrders,
    mySales,
    categories,
    loading,
    filterCategory,
    setFilterCategory,
    filterType,
    setFilterType,
    searchQuery,
    setSearchQuery,
    createProduct,
    updateProduct,
    deleteProduct,
    placeOrder,
    hasPurchased,
    getProductById,
    totalRevenue,
    totalCommission,
    refreshProducts: fetchProducts,
    refreshMyProducts: fetchMyProducts,
  };
}
