import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, TrendingUp } from 'lucide-react';
import { supabase } from '../lib/supabase';
import ProductCard from './ProductCard';

interface Product {
  id: string;
  name: string;
  price: number;
  images: string[];
  stock_quantity: number;
  average_rating: number;
  review_count: number;
  seller_id: string;
  categories?: {
    name: string;
  };
  profiles?: {
    full_name: string;
  };
}

interface ProductRecommendationsProps {
  currentProductId?: string;
  categoryId?: string;
  title?: string;
  maxItems?: number;
}

export default function ProductRecommendations({
  currentProductId,
  categoryId,
  title = 'You May Also Like',
  maxItems = 8
}: ProductRecommendationsProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [scrollPosition, setScrollPosition] = useState(0);

  useEffect(() => {
    fetchRecommendations();
  }, [currentProductId, categoryId]);

  const fetchRecommendations = async () => {
    try {
      setLoading(true);

      let query = supabase
        .from('products')
        .select(`
          *,
          categories(name)
        `)
        .gt('stock_quantity', 0);

      if (currentProductId) {
        query = query.neq('id', currentProductId);
      }

      if (categoryId) {
        query = query.eq('category_id', categoryId);
      }

      const { data, error } = await query
        .order('average_rating', { ascending: false })
        .order('review_count', { ascending: false })
        .limit(maxItems);

      if (error) throw error;

      if (!data || data.length < 4) {
        const { data: moreProducts } = await supabase
          .from('products')
          .select(`
            *,
            categories(name)
          `)
          .gt('stock_quantity', 0)
          .neq('id', currentProductId || '')
          .order('created_at', { ascending: false })
          .limit(maxItems);

        setProducts(moreProducts || []);
      } else {
        setProducts(data);
      }
    } catch (error) {
      console.error('Error fetching recommendations:', error);
    } finally {
      setLoading(false);
    }
  };

  const scroll = (direction: 'left' | 'right') => {
    const container = document.getElementById('recommendations-scroll');
    if (!container) return;

    const scrollAmount = 300;
    const newPosition = direction === 'left'
      ? scrollPosition - scrollAmount
      : scrollPosition + scrollAmount;

    container.scrollTo({ left: newPosition, behavior: 'smooth' });
    setScrollPosition(newPosition);
  };

  if (loading) {
    return (
      <div className="py-12">
        <div className="flex items-center justify-center space-x-2 mb-6">
          <TrendingUp className="w-6 h-6 text-blue-600 animate-pulse" />
          <h2 className="text-2xl font-bold text-gray-800">{title}</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-gray-200 rounded-lg h-80 animate-pulse"></div>
          ))}
        </div>
      </div>
    );
  }

  if (products.length === 0) {
    return null;
  }

  return (
    <div className="py-12">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-2">
          <TrendingUp className="w-6 h-6 text-blue-600" />
          <h2 className="text-2xl font-bold text-gray-800">{title}</h2>
        </div>

        <div className="hidden md:flex items-center space-x-2">
          <button
            onClick={() => scroll('left')}
            className="p-2 rounded-full bg-white border border-gray-300 hover:bg-gray-50 transition-colors disabled:opacity-50"
            disabled={scrollPosition <= 0}
          >
            <ChevronLeft className="w-5 h-5 text-gray-600" />
          </button>
          <button
            onClick={() => scroll('right')}
            className="p-2 rounded-full bg-white border border-gray-300 hover:bg-gray-50 transition-colors"
          >
            <ChevronRight className="w-5 h-5 text-gray-600" />
          </button>
        </div>
      </div>

      <div className="relative">
        <div
          id="recommendations-scroll"
          className="flex overflow-x-auto space-x-6 pb-4 scrollbar-hide"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {products.map((product) => (
            <div key={product.id} className="flex-shrink-0 w-72">
              <ProductCard product={product} />
            </div>
          ))}
        </div>
      </div>

      <style>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
      `}</style>
    </div>
  );
}
