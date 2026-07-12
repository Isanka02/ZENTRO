import { useState, useEffect } from 'react';
import { TrendingUp, DollarSign, ShoppingCart, Package } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { useCurrency } from '../../context/CurrencyContext';

interface AnalyticsData {
  date: string;
  revenue: number;
  orders: number;
  units: number;
}

export default function SellerAnalytics() {
  const { user } = useAuth();
  const { formatPrice } = useCurrency();
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData[]>([]);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<'7days' | '30days' | '90days'>('30days');
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [totalOrders, setTotalOrders] = useState(0);
  const [totalUnits, setTotalUnits] = useState(0);
  const [revenueChange, setRevenueChange] = useState(0);

  useEffect(() => {
    fetchAnalytics();
  }, [timeRange, user]);

  const fetchAnalytics = async () => {
    if (!user) return;

    try {
      setLoading(true);

      const days = timeRange === '7days' ? 7 : timeRange === '30days' ? 30 : 90;
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      const { data: orderItems, error } = await supabase
        .from('order_items')
        .select(`
          quantity,
          price,
          created_at,
          products!inner(seller_id),
          orders!inner(status, created_at)
        `)
        .eq('products.seller_id', user.id)
        .gte('orders.created_at', startDate.toISOString())
        .in('orders.status', ['completed', 'processing', 'shipped', 'delivered']);

      if (error) throw error;

      const dataByDate = new Map<string, { revenue: number; orders: Set<string>; units: number }>();

      for (let i = 0; i < days; i++) {
        const date = new Date();
        date.setDate(date.getDate() - (days - 1 - i));
        const dateStr = date.toISOString().split('T')[0];
        dataByDate.set(dateStr, { revenue: 0, orders: new Set(), units: 0 });
      }

      let total = 0;
      let units = 0;
      const orderIds = new Set<string>();

      orderItems?.forEach((item: any) => {
        const dateStr = item.orders.created_at.split('T')[0];
        const existing = dataByDate.get(dateStr);
        if (existing) {
          const itemRevenue = parseFloat(item.price) * item.quantity;
          existing.revenue += itemRevenue;
          existing.units += item.quantity;
          total += itemRevenue;
          units += item.quantity;
          orderIds.add(item.orders.id);
        }
      });

      const chartData: AnalyticsData[] = Array.from(dataByDate.entries()).map(([date, data]) => ({
        date,
        revenue: data.revenue,
        orders: data.orders.size,
        units: data.units
      }));

      setAnalyticsData(chartData);
      setTotalRevenue(total);
      setTotalOrders(orderIds.size);
      setTotalUnits(units);

      const halfPoint = Math.floor(chartData.length / 2);
      const firstHalf = chartData.slice(0, halfPoint).reduce((sum, d) => sum + d.revenue, 0);
      const secondHalf = chartData.slice(halfPoint).reduce((sum, d) => sum + d.revenue, 0);
      const change = firstHalf > 0 ? ((secondHalf - firstHalf) / firstHalf) * 100 : 0;
      setRevenueChange(change);

    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const maxRevenue = Math.max(...analyticsData.map(d => d.revenue), 1);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-white rounded-lg shadow-sm p-6">
              <div className="h-20 bg-gray-200 rounded"></div>
            </div>
          ))}
        </div>
        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg shadow-sm p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <span className="text-green-100">Total Revenue</span>
            <DollarSign className="w-6 h-6" />
          </div>
          <p className="text-3xl font-bold mb-1">{formatPrice(totalRevenue)}</p>
          <div className={`flex items-center space-x-1 text-sm ${
            revenueChange >= 0 ? 'text-green-100' : 'text-red-200'
          }`}>
            <TrendingUp className="w-4 h-4" />
            <span>{Math.abs(revenueChange).toFixed(1)}% vs previous period</span>
          </div>
        </div>

        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg shadow-sm p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <span className="text-blue-100">Total Orders</span>
            <ShoppingCart className="w-6 h-6" />
          </div>
          <p className="text-3xl font-bold mb-1">{totalOrders}</p>
          <p className="text-sm text-blue-100">
            Avg: {formatPrice(totalOrders > 0 ? totalRevenue / totalOrders : 0)} per order
          </p>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg shadow-sm p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <span className="text-purple-100">Units Sold</span>
            <Package className="w-6 h-6" />
          </div>
          <p className="text-3xl font-bold mb-1">{totalUnits}</p>
          <p className="text-sm text-purple-100">
            Avg: {(totalUnits / Math.max(totalOrders, 1)).toFixed(1)} per order
          </p>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-gray-800">Revenue Trend</h3>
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
              onClick={() => setTimeRange('90days')}
              className={`px-3 py-1 text-sm rounded-lg transition-colors ${
                timeRange === '90days'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              90 Days
            </button>
          </div>
        </div>

        <div className="relative h-64">
          <div className="absolute inset-0 flex items-end space-x-1">
            {analyticsData.map((data, index) => {
              const height = (data.revenue / maxRevenue) * 100;
              const date = new Date(data.date);
              const label = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

              return (
                <div
                  key={index}
                  className="flex-1 flex flex-col items-center group relative"
                >
                  <div
                    className="w-full bg-gradient-to-t from-blue-600 to-blue-400 rounded-t hover:from-blue-700 hover:to-blue-500 transition-all cursor-pointer"
                    style={{ height: `${Math.max(height, 2)}%` }}
                  >
                    <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                      <div className="bg-gray-900 text-white text-xs rounded py-2 px-3 whitespace-nowrap">
                        <div className="font-semibold">{formatPrice(data.revenue)}</div>
                        <div className="text-gray-300">{data.orders} orders</div>
                        <div className="text-gray-300">{data.units} units</div>
                      </div>
                    </div>
                  </div>
                  {(index % Math.ceil(analyticsData.length / 8) === 0 || index === analyticsData.length - 1) && (
                    <span className="text-xs text-gray-500 mt-2 transform -rotate-45 origin-top-left">
                      {label}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
