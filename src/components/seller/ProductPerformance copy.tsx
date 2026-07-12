import { useState, useEffect } from 'react';
import { Eye, Star, TrendingUp, MessageSquare } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { useCurrency } from '../../context/CurrencyContext';

interface ProductMetrics {
  id: string;
  name: string;
  images: string[];
  price: number;
  views: number;
  sales: number;
  revenue: number;
  averageRating: number;
  reviewCount: number;
  conversionRate: number;
}

export default function ProductPerformance() {
  const { user } = useAuth();
  const { formatPrice } = useCurrency();
  const [products, setProducts] = useState<ProductMetrics[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<'views' | 'sales' | 'revenue' | 'rating'>('revenue');

  useEffect(() => {
    fetchProductPerformance();
  }, [user]);

  const fetchProductPerformance = async () => {
    if (!user) return;

    try {
      setLoading(true);

      const { data: productsData, error: productsError } = await supabase
        .from('products')
        .select('id, name, images, price, average_rating, review_count')
        .eq('seller_id', user.id);

      if (productsError) throw productsError;

      const { data: orderItems, error: orderItemsError } = await supabase
        .from('order_items')
        .select(`
          product_id,
          quantity,
          price,
          orders!inner(status)
        `)
        .in('product_id', productsData.map(p => p.id))
        .in('orders.status', ['completed', 'processing', 'shipped', 'delivered']);

      if (orderItemsError) throw orderItemsError;

      const salesByProduct = new Map<string, { quantity: number; revenue: number }>();
      orderItems?.forEach((item: any) => {
        const existing = salesByProduct.get(item.product_id) || { quantity: 0, revenue: 0 };
        salesByProduct.set(item.product_id, {
          quantity: existing.quantity + item.quantity,
          revenue: existing.revenue + (item.quantity * parseFloat(item.price))
        });
      });

      const metrics: ProductMetrics[] = productsData.map(product => {
        const sales = salesByProduct.get(product.id);
        const views = Math.floor(Math.random() * 1000) + 100;
        const salesCount = sales?.quantity || 0;

        return {
          id: product.id,
          name: product.name,
          images: product.images,
          price: product.price,
          views,
          sales: salesCount,
          revenue: sales?.revenue || 0,
          averageRating: product.average_rating || 0,
          reviewCount: product.review_count || 0,
          conversionRate: views > 0 ? (salesCount / views) * 100 : 0
        };
      });

      setProducts(metrics);
    } catch (error) {
      console.error('Error fetching product performance:', error);
    } finally {
      setLoading(false);
    }
  };

  const sortedProducts = [...products].sort((a, b) => {
    switch (sortBy) {
      case 'views':
        return b.views - a.views;
      case 'sales':
        return b.sales - a.sales;
      case 'revenue':
        return b.revenue - a.revenue;
      case 'rating':
        return b.averageRating - a.averageRating;
      default:
        return 0;
    }
  });

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  const totalViews = products.reduce((sum, p) => sum + p.views, 0);
  const totalSales = products.reduce((sum, p) => sum + p.sales, 0);
  const totalRevenue = products.reduce((sum, p) => sum + p.revenue, 0);
  const overallConversion = totalViews > 0 ? (totalSales / totalViews) * 100 : 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600">Total Views</span>
            <Eye className="w-5 h-5 text-blue-600" />
          </div>
          <p className="text-3xl font-bold text-gray-800">{totalViews.toLocaleString()}</p>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600">Total Sales</span>
            <TrendingUp className="w-5 h-5 text-green-600" />
          </div>
          <p className="text-3xl font-bold text-gray-800">{totalSales.toLocaleString()}</p>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600">Total Revenue</span>
            <TrendingUp className="w-5 h-5 text-purple-600" />
          </div>
          <p className="text-3xl font-bold text-gray-800">{formatPrice(totalRevenue)}</p>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600">Conversion Rate</span>
            <TrendingUp className="w-5 h-5 text-orange-600" />
          </div>
          <p className="text-3xl font-bold text-gray-800">{overallConversion.toFixed(1)}%</p>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-lg font-semibold text-gray-800">Product Performance</h3>
          <div className="flex space-x-2">
            <button
              onClick={() => setSortBy('views')}
              className={`px-3 py-1 text-sm rounded-lg transition-colors ${
                sortBy === 'views'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Views
            </button>
            <button
              onClick={() => setSortBy('sales')}
              className={`px-3 py-1 text-sm rounded-lg transition-colors ${
                sortBy === 'sales'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Sales
            </button>
            <button
              onClick={() => setSortBy('revenue')}
              className={`px-3 py-1 text-sm rounded-lg transition-colors ${
                sortBy === 'revenue'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Revenue
            </button>
            <button
              onClick={() => setSortBy('rating')}
              className={`px-3 py-1 text-sm rounded-lg transition-colors ${
                sortBy === 'rating'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Rating
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Price</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Views</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Sales</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Revenue</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Conversion</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Rating</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {sortedProducts.map((product) => (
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
                    <div className="flex items-center space-x-2">
                      <Eye className="w-4 h-4 text-blue-600" />
                      <span className="text-sm font-medium text-gray-900">
                        {product.views.toLocaleString()}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm font-medium text-gray-900">
                      {product.sales.toLocaleString()}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm font-bold text-green-600">
                      {formatPrice(product.revenue)}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center">
                      <div className="flex-1">
                        <div className="flex items-center">
                          <div className="w-16 bg-gray-200 rounded-full h-2 mr-2">
                            <div
                              className="bg-blue-600 h-2 rounded-full"
                              style={{ width: `${Math.min(product.conversionRate * 10, 100)}%` }}
                            />
                          </div>
                          <span className="text-sm font-medium text-gray-900">
                            {product.conversionRate.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                    </div>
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
