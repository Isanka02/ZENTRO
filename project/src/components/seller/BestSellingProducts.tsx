import { useState, useEffect } from 'react';
import { Trophy, TrendingUp, Package } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useCurrency } from '../../context/CurrencyContext';

interface ProductSales {
  id: string;
  name: string;
  image: string;
  totalSold: number;
  revenue: number;
  averagePrice: number;
}

export default function BestSellingProducts() {
  const { formatPrice } = useCurrency();
  const [products, setProducts] = useState<ProductSales[]>([]);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<'7days' | '30days' | 'all'>('30days');

  useEffect(() => {
    fetchBestSellers();
  }, [timeRange]);

  const fetchBestSellers = async () => {
    try {
      setLoading(true);

      let query = supabase
        .from('order_items')
        .select(`
          product_id,
          quantity,
          price,
          order:orders!inner(created_at, status)
        `)
        .in('order.status', ['completed', 'processing', 'shipped']);

      if (timeRange !== 'all') {
        const days = timeRange === '7days' ? 7 : 30;
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - days);
        query = query.gte('order.created_at', startDate.toISOString());
      }

      const { data: orderItems, error } = await query;

      if (error) throw error;

      const productSales = new Map<string, { totalSold: number; revenue: number; count: number }>();

      orderItems?.forEach(item => {
        const existing = productSales.get(item.product_id) || { totalSold: 0, revenue: 0, count: 0 };
        productSales.set(item.product_id, {
          totalSold: existing.totalSold + item.quantity,
          revenue: existing.revenue + (item.quantity * parseFloat(item.price)),
          count: existing.count + 1
        });
      });

      const topProductIds = Array.from(productSales.entries())
        .sort((a, b) => b[1].totalSold - a[1].totalSold)
        .slice(0, 10)
        .map(([productId]) => productId);

      if (topProductIds.length > 0) {
        const { data: productsData, error: productsError } = await supabase
          .from('products')
          .select('id, name, images')
          .in('id', topProductIds);

        if (productsError) throw productsError;

        const productsList: ProductSales[] = productsData.map(product => {
          const sales = productSales.get(product.id)!;
          return {
            id: product.id,
            name: product.name,
            image: product.images?.[0] || 'https://via.placeholder.com/100',
            totalSold: sales.totalSold,
            revenue: sales.revenue,
            averagePrice: sales.revenue / sales.totalSold
          };
        }).sort((a, b) => b.totalSold - a.totalSold);

        setProducts(productsList);
      } else {
        setProducts([]);
      }
    } catch (error) {
      console.error('Error fetching best sellers:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-6 animate-pulse">
        <div className="h-8 bg-gray-200 rounded w-1/3 mb-4"></div>
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-16 bg-gray-200 rounded"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-800 flex items-center space-x-2">
          <Trophy className="w-5 h-5 text-yellow-600" />
          <span>Best Selling Products</span>
        </h3>
        <div className="flex space-x-2">
          <button
            onClick={() => setTimeRange('7days')}
            className={`px-3 py-1 text-sm rounded-lg transition-colors ${
              timeRange === '7days'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            7 Days
          </button>
          <button
            onClick={() => setTimeRange('30days')}
            className={`px-3 py-1 text-sm rounded-lg transition-colors ${
              timeRange === '30days'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            30 Days
          </button>
          <button
            onClick={() => setTimeRange('all')}
            className={`px-3 py-1 text-sm rounded-lg transition-colors ${
              timeRange === 'all'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            All Time
          </button>
        </div>
      </div>

      {products.length === 0 ? (
        <div className="text-center py-12">
          <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No sales data available for this period</p>
        </div>
      ) : (
        <div className="space-y-3">
          {products.map((product, index) => (
            <div
              key={product.id}
              className="flex items-center space-x-4 p-3 rounded-lg hover:bg-gray-50 transition-colors group"
            >
              <div className="flex-shrink-0 w-8 text-center">
                {index === 0 ? (
                  <Trophy className="w-6 h-6 text-yellow-500 mx-auto" />
                ) : index === 1 ? (
                  <Trophy className="w-6 h-6 text-gray-400 mx-auto" />
                ) : index === 2 ? (
                  <Trophy className="w-6 h-6 text-orange-600 mx-auto" />
                ) : (
                  <span className="text-lg font-semibold text-gray-400">#{index + 1}</span>
                )}
              </div>

              <div className="flex-shrink-0">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-12 h-12 object-cover rounded-lg"
                />
              </div>

              <div className="flex-1 min-w-0">
                <h4 className="font-medium text-gray-900 truncate group-hover:text-blue-600 transition-colors">
                  {product.name}
                </h4>
                <p className="text-sm text-gray-500">
                  Avg: {formatPrice(product.averagePrice)}
                </p>
              </div>

              <div className="flex items-center space-x-6">
                <div className="text-right">
                  <p className="text-sm text-gray-600">Sold</p>
                  <p className="font-semibold text-gray-900">{product.totalSold}</p>
                </div>
                <div className="text-right min-w-[100px]">
                  <p className="text-sm text-gray-600">Revenue</p>
                  <p className="font-semibold text-green-600">{formatPrice(product.revenue)}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {products.length > 0 && (
        <div className="mt-6 pt-4 border-t">
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-blue-50 rounded-lg p-4">
              <div className="flex items-center space-x-2 mb-1">
                <TrendingUp className="w-4 h-4 text-blue-600" />
                <p className="text-sm text-blue-800 font-medium">Total Units Sold</p>
              </div>
              <p className="text-2xl font-bold text-blue-900">
                {products.reduce((sum, p) => sum + p.totalSold, 0).toLocaleString()}
              </p>
            </div>
            <div className="bg-green-50 rounded-lg p-4">
              <div className="flex items-center space-x-2 mb-1">
                <TrendingUp className="w-4 h-4 text-green-600" />
                <p className="text-sm text-green-800 font-medium">Total Revenue</p>
              </div>
              <p className="text-2xl font-bold text-green-900">
                {formatPrice(products.reduce((sum, p) => sum + p.revenue, 0))}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
