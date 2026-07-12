import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Package,
  Truck,
  CheckCircle,
  Clock,
  MapPin,
  Calendar,
  ArrowLeft,
  ExternalLink,
  AlertCircle
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useCurrency } from '../context/CurrencyContext';
import { useAuth } from '../context/AuthContext';

interface OrderItem {
  id: string;
  product_id: string;
  quantity: number;
  price: number;
  products: {
    name: string;
    images: string[];
  };
}

interface StatusHistoryEntry {
  status: string;
  timestamp: string;
  note: string;
}

interface Order {
  id: string;
  order_number: string;
  status: string;
  total: number;
  subtotal: number;
  shipping_cost: number;
  tax_amount: number;
  discount_code: string | null;
  discount_amount: number;
  payment_method: string;
  tracking_number: string | null;
  carrier: string | null;
  estimated_delivery: string | null;
  shipping_address: {
    fullName: string;
    address: string;
    city: string;
    province: string;
    district: string;
    postalCode: string;
  };
  status_history: StatusHistoryEntry[];
  created_at: string;
  order_items: OrderItem[];
}

export default function OrderTracking() {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const { user } = useAuth();
  const { formatPrice } = useCurrency();
  const navigate = useNavigate();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (orderNumber) {
      fetchOrder();
    }
  }, [orderNumber]);

  const fetchOrder = async () => {
    try {
      setLoading(true);
      setError('');

      const { data, error: fetchError } = await supabase
        .from('orders')
        .select(`
          *,
          order_items (
            *,
            products (name, images)
          )
        `)
        .eq('order_number', orderNumber)
        .maybeSingle();

      if (fetchError) throw fetchError;

      if (!data) {
        setError('Order not found');
        return;
      }

      if (user && data.user_id !== user.id) {
        setError('Access denied');
        return;
      }

      setOrder(data);
    } catch (error) {
      console.error('Error fetching order:', error);
      setError('Failed to load order details');
    } finally {
      setLoading(false);
    }
  };

  const getStatusInfo = (status: string) => {
    switch (status) {
      case 'pending':
        return {
          label: 'Order Placed',
          color: 'text-yellow-600',
          bgColor: 'bg-yellow-100',
          icon: Clock,
        };
      case 'processing':
        return {
          label: 'Processing',
          color: 'text-blue-600',
          bgColor: 'bg-blue-100',
          icon: Package,
        };
      case 'shipped':
        return {
          label: 'Shipped',
          color: 'text-purple-600',
          bgColor: 'bg-purple-100',
          icon: Truck,
        };
      case 'delivered':
        return {
          label: 'Delivered',
          color: 'text-green-600',
          bgColor: 'bg-green-100',
          icon: CheckCircle,
        };
      case 'cancelled':
        return {
          label: 'Cancelled',
          color: 'text-red-600',
          bgColor: 'bg-red-100',
          icon: AlertCircle,
        };
      default:
        return {
          label: status,
          color: 'text-gray-600',
          bgColor: 'bg-gray-100',
          icon: Package,
        };
    }
  };

  const getStatusProgress = (status: string) => {
    const stages = ['pending', 'processing', 'shipped', 'delivered'];
    const currentIndex = stages.indexOf(status);
    return currentIndex >= 0 ? ((currentIndex + 1) / stages.length) * 100 : 0;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading order details...</p>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="container mx-auto px-4">
          <div className="max-w-md mx-auto bg-white rounded-lg shadow-md p-8 text-center">
            <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Order Not Found</h2>
            <p className="text-gray-600 mb-6">{error || 'The order you are looking for does not exist.'}</p>
            <button
              onClick={() => navigate('/orders')}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              View My Orders
            </button>
          </div>
        </div>
      </div>
    );
  }

  const statusInfo = getStatusInfo(order.status);
  const StatusIcon = statusInfo.icon;
  const progress = getStatusProgress(order.status);

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4">
        <button
          onClick={() => navigate('/orders')}
          className="flex items-center text-blue-600 hover:text-blue-700 mb-6 transition-colors"
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Back to Orders
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-start justify-between mb-6">
                <div>
                  <h1 className="text-2xl font-bold text-gray-800 mb-2">
                    Order #{order.order_number}
                  </h1>
                  <p className="text-gray-600">
                    Placed on {new Date(order.created_at).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>
                <div className={`flex items-center space-x-2 px-4 py-2 rounded-full ${statusInfo.bgColor}`}>
                  <StatusIcon className={`w-5 h-5 ${statusInfo.color}`} />
                  <span className={`font-semibold ${statusInfo.color}`}>{statusInfo.label}</span>
                </div>
              </div>

              {order.status !== 'cancelled' && order.status !== 'delivered' && (
                <div className="mb-6">
                  <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
                    <span>Order Progress</span>
                    <span>{Math.round(progress)}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-gradient-to-r from-blue-600 to-purple-600 h-2 rounded-full transition-all duration-500"
                      style={{ width: `${progress}%` }}
                    ></div>
                  </div>
                </div>
              )}

              {order.tracking_number && (
                <div className="bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-lg p-4 mb-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-800 mb-2 flex items-center">
                        <Truck className="w-5 h-5 mr-2 text-blue-600" />
                        Tracking Information
                      </h3>
                      <div className="space-y-1 text-sm">
                        <div className="flex items-center">
                          <span className="text-gray-600 w-24">Carrier:</span>
                          <span className="font-medium text-gray-800">{order.carrier || 'Zentro Express'}</span>
                        </div>
                        <div className="flex items-center">
                          <span className="text-gray-600 w-24">Tracking #:</span>
                          <span className="font-mono font-medium text-blue-600">{order.tracking_number}</span>
                        </div>
                        {order.estimated_delivery && (
                          <div className="flex items-center">
                            <span className="text-gray-600 w-24">Est. Delivery:</span>
                            <span className="font-medium text-gray-800">
                              {new Date(order.estimated_delivery).toLocaleDateString('en-US', {
                                weekday: 'long',
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric'
                              })}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                    <ExternalLink className="w-5 h-5 text-blue-600 cursor-pointer hover:text-blue-700" />
                  </div>
                </div>
              )}

              <div>
                <h3 className="font-semibold text-gray-800 mb-4">Order Timeline</h3>
                <div className="relative">
                  {order.status_history && order.status_history.length > 0 ? (
                    <div className="space-y-4">
                      {[...order.status_history].reverse().map((entry, index) => {
                        const entryStatusInfo = getStatusInfo(entry.status);
                        const EntryIcon = entryStatusInfo.icon;
                        const isFirst = index === 0;

                        return (
                          <div key={index} className="relative flex items-start space-x-4">
                            {!isFirst && (
                              <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-gray-200 -translate-y-4"></div>
                            )}
                            <div className={`relative z-10 flex-shrink-0 w-12 h-12 rounded-full ${entryStatusInfo.bgColor} flex items-center justify-center`}>
                              <EntryIcon className={`w-6 h-6 ${entryStatusInfo.color}`} />
                            </div>
                            <div className="flex-1 pt-1">
                              <div className="flex items-center justify-between mb-1">
                                <h4 className="font-semibold text-gray-800">{entryStatusInfo.label}</h4>
                                <span className="text-sm text-gray-500">
                                  {new Date(entry.timestamp).toLocaleDateString('en-US', {
                                    month: 'short',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit'
                                  })}
                                </span>
                              </div>
                              <p className="text-sm text-gray-600">{entry.note}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      <Clock className="w-12 h-12 mx-auto mb-2 opacity-50" />
                      <p>No tracking history available</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="font-semibold text-gray-800 mb-4 flex items-center">
                <Package className="w-5 h-5 mr-2 text-blue-600" />
                Order Items
              </h3>
              <div className="space-y-4">
                {order.order_items.map((item) => (
                  <div key={item.id} className="flex items-center space-x-4 pb-4 border-b last:border-b-0">
                    <img
                      src={item.products.images[0]}
                      alt={item.products.name}
                      className="w-20 h-20 object-cover rounded-lg"
                    />
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-800 mb-1">{item.products.name}</h4>
                      <p className="text-sm text-gray-600">Quantity: {item.quantity}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-800">{formatPrice(item.price * item.quantity)}</p>
                      <p className="text-sm text-gray-600">{formatPrice(item.price)} each</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="font-semibold text-gray-800 mb-4">Order Summary</h3>
              <div className="space-y-2 text-sm mb-4">
                <div className="flex justify-between">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="font-medium">{formatPrice(order.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Shipping</span>
                  <span className="font-medium">{formatPrice(order.shipping_cost)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Tax</span>
                  <span className="font-medium">{formatPrice(order.tax_amount)}</span>
                </div>
                {order.discount_code && order.discount_amount > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>Discount ({order.discount_code})</span>
                    <span className="font-medium">-{formatPrice(order.discount_amount)}</span>
                  </div>
                )}
                <div className="border-t pt-2 mt-2">
                  <div className="flex justify-between">
                    <span className="font-bold text-gray-800">Total</span>
                    <span className="font-bold text-blue-600">{formatPrice(order.total)}</span>
                  </div>
                </div>
              </div>
              <div className="pt-4 border-t">
                <p className="text-sm text-gray-600">
                  <span className="font-medium">Payment Method:</span>{' '}
                  {order.payment_method === 'card' ? 'Credit/Debit Card' : 'Cash on Delivery'}
                </p>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="font-semibold text-gray-800 mb-4 flex items-center">
                <MapPin className="w-5 h-5 mr-2 text-blue-600" />
                Shipping Address
              </h3>
              <div className="text-sm space-y-1 text-gray-700">
                <p className="font-medium">{order.shipping_address.fullName}</p>
                <p>{order.shipping_address.address}</p>
                <p>
                  {order.shipping_address.city}, {order.shipping_address.district}
                </p>
                <p>{order.shipping_address.province}</p>
                <p>{order.shipping_address.postalCode}</p>
              </div>
            </div>

            {order.status === 'delivered' && (
              <div className="bg-gradient-to-r from-green-50 to-blue-50 border border-green-200 rounded-lg p-6">
                <h3 className="font-semibold text-gray-800 mb-3">Rate Your Purchase</h3>
                <p className="text-sm text-gray-600 mb-4">
                  How was your shopping experience? Your feedback helps us improve.
                </p>
                <Link
                  to="/"
                  className="block w-full text-center bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Leave a Review
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
