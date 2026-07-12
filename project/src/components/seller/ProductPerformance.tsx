import { useState, useEffect } from 'react';
import { Eye, Star } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { useCurrency } from '../../context/CurrencyContext';

interface ProductMetrics {
  id: string;
  name: string;
  images: string[];
  price: number;
  sales: number;
  revenue: number;
  averageRating: number;
  reviewCount: number;
}

export default function ProductPerformance() {
  const { user } = useAuth();
  const { formatPrice } = useCurrency();
  const [products, setProducts] = useState<ProductMetrics[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProductPerformance();
  }, [user]);

  const fetchProductPerformance = async () => {
    if (!user) return;

    try {
      setLoading(true);

      const { data: productsData, error } = await supabase
        .from('products')
        .select('id, name, images, price, average_rating, review_count')
        .eq('seller_id', user.id);

      if (error) throw error;

      const metrics: ProductMetrics[] = (productsData || []).map(product => ({
        id: product.id,
        name: product.name,
        images: product.images,
        price: product.price,
        sales: 0,
        revenue: 0,
        averageRating: product.average_rating || 0,
        reviewCount: product.review_count || 0
      }));

      setProducts(metrics);
    } catch (error) {
      console.error('Error fetching product performance:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center py-12">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-6">Product Performance</h3>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Price</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Rating</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {products.map((product) => (
                <tr key={product.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-3">
                      <img
                        src={product.images?.[0] || 'https://via.placeholder.com/50'}
                        alt={product.name}
                        className="w-12 h-12 object-cover rounded"
                      />
                      <div>
                        <p className="font-medium text-gray-900">{product.name}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">
                    {formatPrice(product.price)}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-1">
                      <Star className="w-4 h-4 text-yellow-400 fill-current" />
                      <span className="text-sm font-medium text-gray-900">
                        {product.averageRating.toFixed(1)}
                      </span>
                      <span className="text-xs text-gray-500">
                        ({product.reviewCount})
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
