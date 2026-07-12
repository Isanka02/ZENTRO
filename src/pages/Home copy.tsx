import { useState, useEffect } from 'react';
import { Filter, X, ChevronDown, ChevronRight } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import PriceRangeSlider from '../components/PriceRangeSlider';
import HeroSection from '../components/HeroSection';
import PromoRibbon from '../components/PromoRibbon';
import TrustBadges from '../components/TrustBadges';
import SkeletonLoader from '../components/SkeletonLoader';
import ProductRecommendations from '../components/ProductRecommendations';
import SEOHead from '../components/SEOHead';
import { supabase } from '../lib/supabase';

interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  images: string[];
  stock_quantity: number;
  category_id: string;
  average_rating: number;
  review_count: number;
  created_at: string;
  original_price?: number;
  promotion_text?: string;
  promotion_type?: string;
  promotion_active?: boolean;
  promotion_expires_at?: string;
  categories?: {
    name: string;
    slug: string;
  };
}

interface Category {
  id: string;
  name: string;
  slug: string;
}

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState('featured');
  const [searchQuery, setSearchQuery] = useState('');
  const [priceRange, setPriceRange] = useState({ min: 0, max: 100000 });
  const [showFilters, setShowFilters] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [productsPerPage, setProductsPerPage] = useState(24);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    let mounted = true;

    const loadData = async () => {
      try {
        await Promise.all([fetchCategories(), fetchProducts()]);
      } catch (err) {
        console.error('Error loading data:', err);
        if (mounted) {
          setError('Failed to load products. Please refresh the page.');
          setLoading(false);
        }
      }
    };

    loadData();

    const timeout = setTimeout(() => {
      if (mounted) {
        console.warn('Loading timeout - setting loading to false');
        setLoading(false);
      }
    }, 10000);

    return () => {
      mounted = false;
      clearTimeout(timeout);
    };
  }, []);

  const fetchCategories = async () => {
    try {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('name');

      if (error) throw error;
      setCategories(data || []);
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const fetchProducts = async () => {
    try {
      console.log('Fetching products...');
      setLoading(true);

      let query = supabase
        .from('products')
        .select('*, categories(name, slug)')
        .gte('stock_quantity', 1);

      if (selectedCategory !== 'all') {
        query = query.eq('category_id', selectedCategory);
      }

      if (searchQuery.trim()) {
        query = query.or(`name.ilike.%${searchQuery}%,description.ilike.%${searchQuery}%`);
      }

      query = query.gte('price', priceRange.min).lte('price', priceRange.max);

      switch (sortBy) {
        case 'newest':
          query = query.order('created_at', { ascending: false });
          break;
        case 'price-low':
          query = query.order('price', { ascending: true });
          break;
        case 'price-high':
          query = query.order('price', { ascending: false });
          break;
        case 'rating':
          query = query.order('average_rating', { ascending: false });
          break;
        default:
          query = query.order('created_at', { ascending: false });
      }

      const { data, error } = await query;

      console.log('Products fetched:', data, 'Error:', error);

      if (error) {
        console.error('Database error:', error);
        setProducts([]);
      } else {
        setProducts(data || []);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
      setProducts([]);
    } finally {
      console.log('Setting loading to false');
      setLoading(false);
    }
  };

  useEffect(() => {
    const delaySearch = setTimeout(() => {
      fetchProducts();
      setCurrentPage(1);
    }, 500);

    return () => clearTimeout(delaySearch);
  }, [selectedCategory, sortBy, searchQuery, priceRange]);

  const resetFilters = () => {
    setSelectedCategory('all');
    setSearchQuery('');
    setPriceRange({ min: 0, max: 100000 });
    setSortBy('featured');
  };

  const toggleCategory = (categoryId: string) => {
    const newExpanded = new Set(expandedCategories);
    if (newExpanded.has(categoryId)) {
      newExpanded.delete(categoryId);
    } else {
      newExpanded.add(categoryId);
    }
    setExpandedCategories(newExpanded);
  };

  const isNewProduct = (createdAt: string) => {
    const daysSinceCreation = (Date.now() - new Date(createdAt).getTime()) / (1000 * 60 * 60 * 24);
    return daysSinceCreation <= 7;
  };

  const paginatedProducts = products.slice(
    (currentPage - 1) * productsPerPage,
    currentPage * productsPerPage
  );

  const totalPages = Math.ceil(products.length / productsPerPage);

  return (
    <>
      <SEOHead
        title="Zentro - Your Premier Sri Lankan Marketplace"
        description="Discover amazing products from trusted sellers across Sri Lanka. Shop electronics, fashion, home goods and more with secure payments and island-wide delivery."
        image="/image.png"
      />
      <div className="min-h-screen bg-gray-50">
        <HeroSection />
        <PromoRibbon />

      <section className="container mx-auto px-4 py-8">
        <div className="flex gap-6">
          <aside className="hidden lg:block w-64 flex-shrink-0">
            <div className="bg-white rounded-lg shadow-sm p-4 sticky top-20">
              <h3 className="font-bold text-gray-800 mb-4">Categories</h3>

              <div className="space-y-2">
                <button
                  onClick={() => setSelectedCategory('all')}
                  className={`w-full text-left px-3 py-2 rounded-lg transition-colors ${
                    selectedCategory === 'all'
                      ? 'bg-blue-600 text-white'
                      : 'hover:bg-gray-100 text-gray-700'
                  }`}
                >
                  All Categories
                </button>

                {categories.map(category => (
                  <button
                    key={category.id}
                    onClick={() => setSelectedCategory(category.id)}
                    className={`w-full text-left px-3 py-2 rounded-lg transition-colors flex items-center justify-between ${
                      selectedCategory === category.id
                        ? 'bg-blue-600 text-white'
                        : 'hover:bg-gray-100 text-gray-700'
                    }`}
                  >
                    <span>{category.name}</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ))}
              </div>

              <div className="mt-6 pt-6 border-t">
                <h4 className="font-semibold text-gray-800 mb-3">Price Range</h4>
                <PriceRangeSlider
                  min={0}
                  max={100000}
                  value={priceRange}
                  onChange={setPriceRange}
                  step={1000}
                />
              </div>

              {(selectedCategory !== 'all' || searchQuery || priceRange.min > 0 || priceRange.max < 100000) && (
                <button
                  onClick={resetFilters}
                  className="w-full mt-4 flex items-center justify-center space-x-2 px-4 py-2 text-sm text-blue-600 hover:text-blue-700 border border-blue-600 hover:border-blue-700 rounded-lg transition-colors font-medium"
                >
                  <X className="w-4 h-4" />
                  <span>Clear Filters</span>
                </button>
              )}
            </div>
          </aside>

          <main className="flex-1">
            <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <h2 className="text-xl font-bold text-gray-800">
                    {selectedCategory === 'all'
                      ? 'All Products'
                      : categories.find(c => c.id === selectedCategory)?.name || 'Products'}
                  </h2>
                  <p className="text-sm text-gray-600">{products.length} products found</p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => setShowFilters(!showFilters)}
                    className="lg:hidden flex items-center space-x-2 px-4 py-2 border rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <Filter className="w-4 h-4" />
                    <span>Filters</span>
                  </button>

                  <select
                    value={productsPerPage}
                    onChange={(e) => {
                      setProductsPerPage(Number(e.target.value));
                      setCurrentPage(1);
                    }}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white text-sm"
                  >
                    <option value={24}>24 per page</option>
                    <option value={48}>48 per page</option>
                    <option value={96}>96 per page</option>
                  </select>

                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                  >
                    <option value="featured">Featured</option>
                    <option value="newest">Newest</option>
                    <option value="price-low">Price: Low to High</option>
                    <option value="price-high">Price: High to Low</option>
                    <option value="rating">Highest Rated</option>
                  </select>
                </div>
              </div>
            </div>

            {showFilters && (
              <div className="lg:hidden bg-white rounded-lg shadow-sm p-4 mb-6">
                <h3 className="font-bold text-gray-800 mb-4">Filters</h3>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
                    <select
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="all">All Categories</option>
                      {categories.map(category => (
                        <option key={category.id} value={category.id}>
                          {category.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Price Range</label>
                    <PriceRangeSlider
                      min={0}
                      max={100000}
                      value={priceRange}
                      onChange={setPriceRange}
                      step={1000}
                    />
                  </div>
                </div>
              </div>
            )}

            {error ? (
              <div className="text-center py-12 bg-white rounded-lg shadow-sm">
                <div className="text-red-600 mb-4 text-lg font-medium">{error}</div>
                <button
                  onClick={() => window.location.reload()}
                  className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Refresh Page
                </button>
              </div>
            ) : loading ? (
              <SkeletonLoader count={productsPerPage} />
            ) : products.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-lg shadow-sm">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Filter className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="text-2xl font-bold text-gray-800 mb-2">No products found</h3>
                <p className="text-gray-600 mb-6">Try adjusting your filters or search query</p>
                {(selectedCategory !== 'all' || searchQuery || priceRange.min > 0 || priceRange.max < 100000) && (
                  <button
                    onClick={resetFilters}
                    className="inline-flex items-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    <X className="w-4 h-4" />
                    <span>Clear Filters</span>
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                  {paginatedProducts.map((product) => {
                    const images = Array.isArray(product.images) && product.images.length > 0
                      ? product.images
                      : ['https://via.placeholder.com/400'];

                    const transformedProduct = {
                      id: product.id,
                      name: product.name || 'Unnamed Product',
                      description: product.description || '',
                      price: Number(product.price) || 0,
                      originalPrice: product.original_price ? Number(product.original_price) : undefined,
                      images,
                      category: product.categories?.name || 'Uncategorized',
                      rating: Number(product.average_rating) || 0,
                      reviews: product.review_count || 0,
                      sellerId: '',
                      sellerName: 'Seller',
                      inStock: (product.stock_quantity || 0) > 0,
                      stockCount: product.stock_quantity || 0,
                      isNew: isNewProduct(product.created_at),
                      discount: 0,
                      promotionText: product.promotion_text,
                      promotionType: product.promotion_type as any,
                      promotionActive: product.promotion_active,
                      promotionExpiresAt: product.promotion_expires_at,
                    };

                    return (
                      <ProductCard
                        key={product.id}
                        product={transformedProduct}
                      />
                    );
                  })}
                </div>

                {totalPages > 1 && (
                  <div className="flex justify-center items-center space-x-2">
                    <button
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="px-4 py-2 border rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Previous
                    </button>

                    {[...Array(totalPages)].map((_, i) => (
                      <button
                        key={i}
                        onClick={() => setCurrentPage(i + 1)}
                        className={`px-4 py-2 border rounded-lg transition-colors ${
                          currentPage === i + 1
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'hover:bg-gray-50'
                        }`}
                      >
                        {i + 1}
                      </button>
                    ))}

                    <button
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      className="px-4 py-2 border rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </section>

      <div className="container mx-auto px-4">
        <ProductRecommendations
          title="Trending Products"
          maxItems={8}
        />
      </div>

      <TrustBadges />
    </div>
    </>
  );
}
