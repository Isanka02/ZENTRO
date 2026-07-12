import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Package, DollarSign, TrendingUp, Clock, BarChart3, Box, Truck, Star, MessageSquare, Tag, FileText } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { useCurrency } from '../context/CurrencyContext';
import SellerAnalytics from '../components/seller/SellerAnalytics';
import BestSellingProducts from '../components/seller/BestSellingProducts';
import InventoryManagement from '../components/seller/InventoryManagement';
import ShippingManagement from '../components/seller/ShippingManagement';
import ProductPerformance from '../components/seller/ProductPerformance';
import ReviewsManagement from '../components/seller/ReviewsManagement';
import FinancialReports from '../components/seller/FinancialReports';
import PromotionalTools from '../components/seller/PromotionalTools';

interface Stats {
  totalOrders: number;
  pendingOrders: number;
  totalRevenue: number;
  totalProducts: number;
}

type TabType = 'overview' | 'analytics' | 'inventory' | 'shipping' | 'performance' | 'reviews' | 'financial' | 'promotions' | 'messages';

export default function NewSellerDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { formatPrice } = useCurrency();
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [stats, setStats] = useState<Stats>({
    totalOrders: 0,
    pendingOrders: 0,
    totalRevenue: 0,
    totalProducts: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    fetchStats();
  }, [user, navigate]);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const { data: allOrders, error: ordersError } = await supabase
        .from('orders')
        .select(`
          *,
          order_items (
            quantity,
            price,
            products (
              seller_id
            )
          )
        `);

      if (ordersError) throw ordersError;

      const sellerOrders = (allOrders || []).filter((order: any) =>
        order.order_items.some((item: any) => item.products?.seller_id === user?.id)
      );

      const totalRevenue = sellerOrders.reduce((sum: number, order: any) => {
        const sellerItems = order.order_items.filter((item: any) => item.products?.seller_id === user?.id);
        return sum + sellerItems.reduce((itemSum: number, item: any) => itemSum + (item.price * item.quantity), 0);
      }, 0);

      const pendingOrders = sellerOrders.filter((order: any) =>
        order.status === 'pending' || order.status === 'processing'
      ).length;

      const { count: productCount, error: productError } = await supabase
        .from('products')
        .select('*', { count: 'exact', head: true })
        .eq('seller_id', user?.id);

      if (productError) throw productError;

      setStats({
        totalOrders: sellerOrders.length,
        pendingOrders,
        totalRevenue,
        totalProducts: productCount || 0,
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-600">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800">Seller Dashboard</h1>
          <p className="text-gray-600 mt-2">Manage your store and grow your business</p>
        </div>

        <div className="flex space-x-2 mb-8 overflow-x-auto border-b pb-2">
          {[
            { id: 'overview', label: 'Overview', icon: Package },
            { id: 'analytics', label: 'Analytics', icon: BarChart3 },
            { id: 'inventory', label: 'Inventory', icon: Box },
            { id: 'shipping', label: 'Shipping', icon: Truck },
            { id: 'performance', label: 'Performance', icon: TrendingUp },
            { id: 'reviews', label: 'Reviews', icon: Star },
            { id: 'financial', label: 'Financial', icon: FileText },
            { id: 'promotions', label: 'Promotions', icon: Tag },
            { id: 'messages', label: 'Messages', icon: MessageSquare },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as TabType)}
                className={`px-4 py-2 font-medium whitespace-nowrap transition-colors flex items-center space-x-2 ${
                  activeTab === tab.id
                    ? 'border-b-2 border-blue-600 text-blue-600'
                    : 'text-gray-600 hover:text-gray-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white rounded-lg shadow-sm p-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-gray-600">Total Orders</span>
                  <Package className="w-5 h-5 text-blue-600" />
                </div>
                <p className="text-3xl font-bold text-gray-800">{stats.totalOrders}</p>
              </div>

              <div className="bg-white rounded-lg shadow-sm p-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-gray-600">Pending Orders</span>
                  <Clock className="w-5 h-5 text-yellow-600" />
                </div>
                <p className="text-3xl font-bold text-gray-800">{stats.pendingOrders}</p>
              </div>

              <div className="bg-white rounded-lg shadow-sm p-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-gray-600">Total Revenue</span>
                  <DollarSign className="w-5 h-5 text-green-600" />
                </div>
                <p className="text-3xl font-bold text-gray-800">{formatPrice(stats.totalRevenue)}</p>
              </div>

              <div className="bg-white rounded-lg shadow-sm p-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-gray-600">Total Products</span>
                  <TrendingUp className="w-5 h-5 text-purple-600" />
                </div>
                <p className="text-3xl font-bold text-gray-800">{stats.totalProducts}</p>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-xl font-bold text-gray-800 mb-4">Quick Actions</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Link
                  to="/seller/products"
                  className="p-4 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors text-center"
                >
                  <Package className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                  <p className="font-medium text-gray-800">Manage Products</p>
                </Link>
                <button
                  onClick={() => setActiveTab('shipping')}
                  className="p-4 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors text-center"
                >
                  <Truck className="w-8 h-8 text-purple-600 mx-auto mb-2" />
                  <p className="font-medium text-gray-800">Process Orders</p>
                </button>
                <button
                  onClick={() => setActiveTab('analytics')}
                  className="p-4 bg-green-50 rounded-lg hover:bg-green-100 transition-colors text-center"
                >
                  <BarChart3 className="w-8 h-8 text-green-600 mx-auto mb-2" />
                  <p className="font-medium text-gray-800">View Analytics</p>
                </button>
                <button
                  onClick={() => setActiveTab('reviews')}
                  className="p-4 bg-yellow-50 rounded-lg hover:bg-yellow-100 transition-colors text-center"
                >
                  <Star className="w-8 h-8 text-yellow-600 mx-auto mb-2" />
                  <p className="font-medium text-gray-800">Manage Reviews</p>
                </button>
              </div>
            </div>

            <BestSellingProducts />
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="space-y-6">
            <SellerAnalytics />
            <BestSellingProducts />
          </div>
        )}

        {activeTab === 'inventory' && <InventoryManagement />}

        {activeTab === 'shipping' && <ShippingManagement />}

        {activeTab === 'performance' && <ProductPerformance />}

        {activeTab === 'reviews' && <ReviewsManagement />}

        {activeTab === 'financial' && <FinancialReports />}

        {activeTab === 'promotions' && <PromotionalTools />}

        {activeTab === 'messages' && (
          <div className="bg-white rounded-lg shadow-sm p-12 text-center">
            <MessageSquare className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-800 mb-2">Messages</h3>
            <p className="text-gray-600 mb-4">View and respond to customer messages</p>
            <Link
              to="/messages"
              className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Go to Messages
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
