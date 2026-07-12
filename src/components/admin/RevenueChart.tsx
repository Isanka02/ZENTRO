import { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, DollarSign } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useCurrency } from '../../context/CurrencyContext';

interface RevenueData {
  date: string;
  revenue: number;
  orders: number;
}

export default function RevenueChart() {
  const { formatPrice } = useCurrency();
  const [revenueData, setRevenueData] = useState<RevenueData[]>([]);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<'7days' | '30days' | '90days'>('30days');
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [revenueChange, setRevenueChange] = useState(0);

  useEffect(() => {
    fetchRevenueData();
  }, [timeRange]);

  const fetchRevenueData = async () => {
    try {
      setLoading(true);

      const days = timeRange === '7days' ? 7 : timeRange === '30days' ? 30 : 90;
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      const { data: orders, error } = await supabase
        .from('orders')
        .select('created_at, total, status')
        .gte('created_at', startDate.toISOString())
        .in('status', ['completed', 'processing', 'shipped']);

      if (error) throw error;

      const revenueByDate = new Map<string, { revenue: number; orders: number }>();

      for (let i = 0; i < days; i++) {
        const date = new Date();
        date.setDate(date.getDate() - (days - 1 - i));
        const dateStr = date.toISOString().split('T')[0];
        revenueByDate.set(dateStr, { revenue: 0, orders: 0 });
      }

      let total = 0;
      orders?.forEach(order => {
        const dateStr = order.created_at.split('T')[0];
        const existing = revenueByDate.get(dateStr) || { revenue: 0, orders: 0 };
        const orderTotal = parseFloat(order.total);
        revenueByDate.set(dateStr, {
          revenue: existing.revenue + orderTotal,
          orders: existing.orders + 1
        });
        total += orderTotal;
      });

      const chartData: RevenueData[] = Array.from(revenueByDate.entries()).map(([date, data]) => ({
        date,
        revenue: data.revenue,
        orders: data.orders
      }));

      setRevenueData(chartData);
      setTotalRevenue(total);

      const halfPoint = Math.floor(chartData.length / 2);
      const firstHalf = chartData.slice(0, halfPoint).reduce((sum, d) => sum + d.revenue, 0);
      const secondHalf = chartData.slice(halfPoint).reduce((sum, d) => sum + d.revenue, 0);
      const change = firstHalf > 0 ? ((secondHalf - firstHalf) / firstHalf) * 100 : 0;
      setRevenueChange(change);

    } catch (error) {
      console.error('Error fetching revenue data:', error);
    } finally {
      setLoading(false);
    }
  };

  const maxRevenue = Math.max(...revenueData.map(d => d.revenue), 1);

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-6 animate-pulse">
        <div className="h-8 bg-gray-200 rounded w-1/3 mb-4"></div>
        <div className="h-64 bg-gray-200 rounded"></div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-gray-800 flex items-center space-x-2">
            <DollarSign className="w-5 h-5 text-green-600" />
            <span>Revenue Trends</span>
          </h3>
          <div className="flex items-center space-x-3 mt-2">
            <p className="text-2xl font-bold text-gray-900">{formatPrice(totalRevenue)}</p>
            <div className={`flex items-center space-x-1 text-sm font-medium ${
              revenueChange >= 0 ? 'text-green-600' : 'text-red-600'
            }`}>
              {revenueChange >= 0 ? (
                <TrendingUp className="w-4 h-4" />
              ) : (
                <TrendingDown className="w-4 h-4" />
              )}
              <span>{Math.abs(revenueChange).toFixed(1)}%</span>
            </div>
          </div>
        </div>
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
          {revenueData.map((data, index) => {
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
                  style={{ height: `${height}%` }}
                >
                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="bg-gray-900 text-white text-xs rounded py-1 px-2 whitespace-nowrap">
                      <div className="font-semibold">{formatPrice(data.revenue)}</div>
                      <div className="text-gray-300">{data.orders} orders</div>
                    </div>
                  </div>
                </div>
                {(index % Math.ceil(revenueData.length / 8) === 0 || index === revenueData.length - 1) && (
                  <span className="text-xs text-gray-500 mt-2 transform -rotate-45 origin-top-left">
                    {label}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-8 pt-4 border-t grid grid-cols-3 gap-4">
        <div>
          <p className="text-sm text-gray-600">Total Orders</p>
          <p className="text-xl font-semibold text-gray-900">
            {revenueData.reduce((sum, d) => sum + d.orders, 0)}
          </p>
        </div>
        <div>
          <p className="text-sm text-gray-600">Average Order</p>
          <p className="text-xl font-semibold text-gray-900">
            {formatPrice(
              totalRevenue / Math.max(revenueData.reduce((sum, d) => sum + d.orders, 0), 1)
            )}
          </p>
        </div>
        <div>
          <p className="text-sm text-gray-600">Daily Average</p>
          <p className="text-xl font-semibold text-gray-900">
            {formatPrice(totalRevenue / revenueData.length)}
          </p>
        </div>
      </div>
    </div>
  );
}
