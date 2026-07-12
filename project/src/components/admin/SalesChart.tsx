import { useState, useEffect } from 'react';
import { ShoppingCart, ArrowUp, ArrowDown } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface SalesData {
  date: string;
  count: number;
  status: string;
}

export default function SalesChart() {
  const [salesData, setSalesData] = useState<SalesData[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalOrders, setTotalOrders] = useState(0);
  const [salesChange, setSalesChange] = useState(0);
  const [timeRange, setTimeRange] = useState<'7days' | '30days' | '90days'>('30days');

  useEffect(() => {
    fetchSalesData();
  }, [timeRange]);

  const fetchSalesData = async () => {
    try {
      setLoading(true);

      const days = timeRange === '7days' ? 7 : timeRange === '30days' ? 30 : 90;
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      const { data: orders, error } = await supabase
        .from('orders')
        .select('created_at, status')
        .gte('created_at', startDate.toISOString());

      if (error) throw error;

      const salesByDate = new Map<string, number>();

      for (let i = 0; i < days; i++) {
        const date = new Date();
        date.setDate(date.getDate() - (days - 1 - i));
        const dateStr = date.toISOString().split('T')[0];
        salesByDate.set(dateStr, 0);
      }

      orders?.forEach(order => {
        const dateStr = order.created_at.split('T')[0];
        salesByDate.set(dateStr, (salesByDate.get(dateStr) || 0) + 1);
      });

      const chartData: SalesData[] = Array.from(salesByDate.entries()).map(([date, count]) => ({
        date,
        count,
        status: 'all'
      }));

      setSalesData(chartData);
      setTotalOrders(orders?.length || 0);

      const halfPoint = Math.floor(chartData.length / 2);
      const firstHalf = chartData.slice(0, halfPoint).reduce((sum, d) => sum + d.count, 0);
      const secondHalf = chartData.slice(halfPoint).reduce((sum, d) => sum + d.count, 0);
      const change = firstHalf > 0 ? ((secondHalf - firstHalf) / firstHalf) * 100 : 0;
      setSalesChange(change);

    } catch (error) {
      console.error('Error fetching sales data:', error);
    } finally {
      setLoading(false);
    }
  };

  const maxSales = Math.max(...salesData.map(d => d.count), 1);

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
            <ShoppingCart className="w-5 h-5 text-blue-600" />
            <span>Sales Overview</span>
          </h3>
          <div className="flex items-center space-x-3 mt-2">
            <p className="text-2xl font-bold text-gray-900">{totalOrders} Orders</p>
            <div className={`flex items-center space-x-1 text-sm font-medium ${
              salesChange >= 0 ? 'text-green-600' : 'text-red-600'
            }`}>
              {salesChange >= 0 ? (
                <ArrowUp className="w-4 h-4" />
              ) : (
                <ArrowDown className="w-4 h-4" />
              )}
              <span>{Math.abs(salesChange).toFixed(1)}%</span>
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
        <div className="absolute inset-0 flex items-end justify-between">
          {salesData.map((data, index) => {
            const height = (data.count / maxSales) * 100;
            const date = new Date(data.date);
            const label = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

            return (
              <div
                key={index}
                className="flex-1 flex flex-col items-center group relative mx-px"
              >
                <div
                  className="w-full bg-gradient-to-t from-purple-600 to-purple-400 rounded-t hover:from-purple-700 hover:to-purple-500 transition-all cursor-pointer"
                  style={{ height: `${Math.max(height, 2)}%` }}
                >
                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="bg-gray-900 text-white text-xs rounded py-1 px-2 whitespace-nowrap">
                      <div className="font-semibold">{data.count} orders</div>
                      <div className="text-gray-300">{label}</div>
                    </div>
                  </div>
                </div>
                {(index % Math.ceil(salesData.length / 8) === 0 || index === salesData.length - 1) && (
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
          <p className="text-sm text-gray-600">Peak Day</p>
          <p className="text-xl font-semibold text-gray-900">
            {Math.max(...salesData.map(d => d.count))} orders
          </p>
        </div>
        <div>
          <p className="text-sm text-gray-600">Daily Average</p>
          <p className="text-xl font-semibold text-gray-900">
            {(totalOrders / salesData.length).toFixed(1)}
          </p>
        </div>
        <div>
          <p className="text-sm text-gray-600">Active Days</p>
          <p className="text-xl font-semibold text-gray-900">
            {salesData.filter(d => d.count > 0).length}
          </p>
        </div>
      </div>
    </div>
  );
}
