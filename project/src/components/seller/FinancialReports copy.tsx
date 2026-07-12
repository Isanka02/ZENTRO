import { useState, useEffect } from 'react';
import { DollarSign, Download, Calendar, TrendingUp, CreditCard } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { useCurrency } from '../../context/CurrencyContext';

interface Transaction {
  id: string;
  order_number: string;
  amount: number;
  status: string;
  created_at: string;
  payment_method: string;
}

interface PayoutSummary {
  pending: number;
  completed: number;
  total: number;
}

export default function FinancialReports() {
  const { user } = useAuth();
  const { formatPrice } = useCurrency();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'quarter' | 'year'>('month');
  const [payoutSummary, setPayoutSummary] = useState<PayoutSummary>({
    pending: 0,
    completed: 0,
    total: 0
  });

  useEffect(() => {
    fetchFinancialData();
  }, [user, timeRange]);

  const fetchFinancialData = async () => {
    if (!user) return;

    try {
      setLoading(true);

      const days = timeRange === 'week' ? 7 : timeRange === 'month' ? 30 : timeRange === 'quarter' ? 90 : 365;
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      const { data: orders, error } = await supabase
        .from('orders')
        .select(`
          id,
          order_number,
          total,
          status,
          created_at,
          payment_method,
          order_items!inner(
            quantity,
            price,
            products!inner(seller_id)
          )
        `)
        .gte('created_at', startDate.toISOString())
        .order('created_at', { ascending: false });

      if (error) throw error;

      const sellerTransactions = orders
        ?.filter((order: any) =>
          order.order_items.some((item: any) => item.products?.seller_id === user.id)
        )
        .map((order: any) => {
          const sellerItems = order.order_items.filter((item: any) => item.products?.seller_id === user.id);
          const amount = sellerItems.reduce((sum: number, item: any) => sum + (item.price * item.quantity), 0);

          return {
            id: order.id,
            order_number: order.order_number,
            amount,
            status: order.status,
            created_at: order.created_at,
            payment_method: order.payment_method || 'N/A'
          };
        }) || [];

      setTransactions(sellerTransactions);

      const pending = sellerTransactions
        .filter(t => ['pending', 'processing'].includes(t.status))
        .reduce((sum, t) => sum + t.amount, 0);

      const completed = sellerTransactions
        .filter(t => ['completed', 'shipped', 'delivered'].includes(t.status))
        .reduce((sum, t) => sum + t.amount, 0);

      setPayoutSummary({
        pending,
        completed,
        total: pending + completed
      });

    } catch (error) {
      console.error('Error fetching financial data:', error);
    } finally {
      setLoading(false);
    }
  };

  const downloadReport = () => {
    const csvContent = [
      ['Date', 'Order Number', 'Amount', 'Status', 'Payment Method'].join(','),
      ...transactions.map(t => [
        new Date(t.created_at).toLocaleDateString(),
        t.order_number,
        t.amount.toFixed(2),
        t.status,
        t.payment_method
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `financial-report-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
      case 'delivered':
        return 'bg-green-100 text-green-800';
      case 'shipped':
        return 'bg-blue-100 text-blue-800';
      case 'processing':
        return 'bg-yellow-100 text-yellow-800';
      case 'pending':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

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
            <span className="text-green-100">Completed Payouts</span>
            <DollarSign className="w-6 h-6" />
          </div>
          <p className="text-3xl font-bold">{formatPrice(payoutSummary.completed)}</p>
          <p className="text-sm text-green-100 mt-1">Ready for withdrawal</p>
        </div>

        <div className="bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-lg shadow-sm p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <span className="text-yellow-100">Pending Payouts</span>
            <CreditCard className="w-6 h-6" />
          </div>
          <p className="text-3xl font-bold">{formatPrice(payoutSummary.pending)}</p>
          <p className="text-sm text-yellow-100 mt-1">Being processed</p>
        </div>

        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg shadow-sm p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <span className="text-blue-100">Total Revenue</span>
            <TrendingUp className="w-6 h-6" />
          </div>
          <p className="text-3xl font-bold">{formatPrice(payoutSummary.total)}</p>
          <p className="text-sm text-blue-100 mt-1">In selected period</p>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <h3 className="text-lg font-semibold text-gray-800 flex items-center space-x-2">
            <Calendar className="w-5 h-5" />
            <span>Transaction History</span>
          </h3>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setTimeRange('week')}
              className={`px-3 py-1 text-sm rounded-lg transition-colors ${
                timeRange === 'week'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Week
            </button>
            <button
              onClick={() => setTimeRange('month')}
              className={`px-3 py-1 text-sm rounded-lg transition-colors ${
                timeRange === 'month'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Month
            </button>
            <button
              onClick={() => setTimeRange('quarter')}
              className={`px-3 py-1 text-sm rounded-lg transition-colors ${
                timeRange === 'quarter'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Quarter
            </button>
            <button
              onClick={() => setTimeRange('year')}
              className={`px-3 py-1 text-sm rounded-lg transition-colors ${
                timeRange === 'year'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Year
            </button>
            <button
              onClick={downloadReport}
              className="px-4 py-1 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center space-x-2"
            >
              <Download className="w-4 h-4" />
              <span>Download CSV</span>
            </button>
          </div>
        </div>

        {transactions.length === 0 ? (
          <div className="text-center py-12">
            <DollarSign className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-800 mb-2">No transactions found</h3>
            <p className="text-gray-600">Transactions will appear here when you make sales</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Order Number</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Payment Method</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {transactions.map((transaction) => (
                  <tr key={transaction.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {new Date(transaction.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm font-medium text-gray-900">#{transaction.order_number}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm font-bold text-green-600">
                        {formatPrice(transaction.amount)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {transaction.payment_method}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(transaction.status)}`}>
                        {transaction.status.charAt(0).toUpperCase() + transaction.status.slice(1)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
        <h4 className="font-semibold text-blue-900 mb-2">About Payouts</h4>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• Payouts are processed automatically when orders are marked as delivered</li>
          <li>• Pending amounts will be available after orders are completed</li>
          <li>• Download your reports for tax and accounting purposes</li>
          <li>• Contact support for any payout-related questions</li>
        </ul>
      </div>
    </div>
  );
}
