import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Package, Truck, CheckCircle, Clock, MapPin, Phone, Eye } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { supabase } from '../lib/supabase';

interface Order {
  id: string;
  order_number: string;
  total: number;
  status: string;
  payment_method: string;
  created_at: string;
  shipping_address: any;
  order_items: Array<{
    quantity: number;
    price: number;
    products: {
      name: string;
      images: string[];
    } | null;
  }>;
}

const Orders: React.FC = () => {
  const { user } = useAuth();
  const { formatPrice } = useCurrency();
  const navigate = useNavigate();
  const [selectedOrder, setSelectedOrder] = useState<string | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchOrders();
    }
  }, [user]);

  const fetchOrders = async () => {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          order_items (
            quantity,
            price,
            products (
              name,
              images
            )
          )
        `)
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setOrders(data || []);
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Please log in to view your orders</h2>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading orders...</p>
        </div>
      </div>
    );
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="w-5 h-5 text-yellow-500" />;
      case 'confirmed':
        return <Package className="w-5 h-5 text-blue-500" />;
      case 'shipped':
        return <Truck className="w-5 h-5 text-purple-500" />;
      case 'delivered':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      default:
        return <Clock className="w-5 h-5 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'confirmed':
        return 'bg-blue-100 text-blue-800';
      case 'shipped':
        return 'bg-purple-100 text-purple-800';
      case 'delivered':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-3xl font-bold text-gray-800 mb-8">My Orders</h1>

          {orders.length === 0 ? (
            <div className="bg-white rounded-lg shadow-sm p-12 text-center">
              <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-800 mb-2">No Orders Yet</h2>
              <p className="text-gray-600 mb-6">You haven't placed any orders yet. Start shopping to see your orders here!</p>
              <a href="/" className="inline-block bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors">
                Start Shopping
              </a>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Orders List */}
              <div className="lg:col-span-2 space-y-4">
                {orders.map((order) => (
                <div
                  key={order.id}
                  className={`bg-white rounded-lg shadow-sm border-2 cursor-pointer transition-all ${
                    selectedOrder === order.id ? 'border-blue-500' : 'border-transparent hover:border-gray-200'
                  }`}
                  onClick={() => setSelectedOrder(order.id)}
                >
                  <div className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center space-x-3">
                        {getStatusIcon(order.status)}
                        <div>
                          <h3 className="font-semibold text-gray-800">Order #{order.order_number}</h3>
                          <p className="text-sm text-gray-600">
                            {new Date(order.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-lg text-gray-800">{formatPrice(order.total)}</p>
                        <span className={`inline-block px-3 py-1 text-xs font-semibold rounded-full ${getStatusColor(order.status)}`}>
                          {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center space-x-4 mb-4">
                      {order.order_items.slice(0, 3).map((item, index) => (
                        <img
                          key={index}
                          src={item.products?.images?.[0] || 'https://via.placeholder.com/48'}
                          alt={item.products?.name || 'Product'}
                          className="w-12 h-12 object-cover rounded"
                        />
                      ))}
                      {order.order_items.length > 3 && (
                        <div className="w-12 h-12 bg-gray-100 rounded flex items-center justify-center text-sm text-gray-600">
                          +{order.order_items.length - 3}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-sm text-gray-600 pt-4 border-t">
                      <span>{order.order_items.length} item{order.order_items.length > 1 ? 's' : ''}</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/order-tracking/${order.order_number}`);
                        }}
                        className="flex items-center space-x-1 text-blue-600 hover:text-blue-700 font-medium transition-colors"
                      >
                        <Eye className="w-4 h-4" />
                        <span>Track Order</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Order Details */}
            <div className="lg:col-span-1">
              {selectedOrder ? (
                <div className="bg-white rounded-lg shadow-sm p-6 sticky top-24">
                  {(() => {
                    const order = orders.find(o => o.id === selectedOrder);
                    if (!order) return null;

                    return (
                      <>
                        <h2 className="text-xl font-bold text-gray-800 mb-6">Order Details</h2>

                        {/* Delivery Address */}
                        <div className="mb-6">
                          <h3 className="font-semibold text-gray-800 mb-3 flex items-center">
                            <MapPin className="w-4 h-4 mr-2" />
                            Delivery Address
                          </h3>
                          <div className="bg-gray-50 p-3 rounded-lg text-sm">
                            <p className="font-medium">{order.shipping_address?.fullName}</p>
                            <p>{order.shipping_address?.address}</p>
                            <p>{order.shipping_address?.city}, {order.shipping_address?.postalCode}</p>
                            <p>{order.shipping_address?.country}</p>
                            <p className="flex items-center mt-2">
                              <Phone className="w-3 h-3 mr-1" />
                              {order.shipping_address?.phone}
                            </p>
                          </div>
                        </div>

                        {/* Order Items */}
                        <div className="mb-6">
                          <h3 className="font-semibold text-gray-800 mb-3">Items Ordered</h3>
                          <div className="space-y-3">
                            {order.order_items.map((item, index) => (
                              <div key={index} className="flex items-center space-x-3">
                                <img
                                  src={item.products?.images?.[0] || 'https://via.placeholder.com/48'}
                                  alt={item.products?.name || 'Product'}
                                  className="w-12 h-12 object-cover rounded"
                                />
                                <div className="flex-1">
                                  <p className="text-sm font-medium text-gray-800 line-clamp-2">
                                    {item.products?.name || 'Product'}
                                  </p>
                                  <p className="text-xs text-gray-600">Qty: {item.quantity}</p>
                                </div>
                                <p className="text-sm font-medium text-gray-800">
                                  {formatPrice(item.price * item.quantity)}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Payment Summary */}
                        <div className="border-t pt-4">
                          <h3 className="font-semibold text-gray-800 mb-3">Payment Summary</h3>
                          <div className="space-y-2 text-sm">
                            <div className="flex justify-between font-bold text-lg border-t pt-2">
                              <span>Total</span>
                              <span>{formatPrice(order.total)}</span>
                            </div>
                          </div>
                          <p className="text-xs text-gray-600 mt-2">
                            Payment Method: {order.payment_method === 'cash_on_delivery' ? 'Cash on Delivery' : 'Card'}
                          </p>
                        </div>
                      </>
                    );
                  })()}
                </div>
              ) : (
                <div className="bg-white rounded-lg shadow-sm p-6 text-center">
                  <Package className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-800 mb-2">Select an Order</h3>
                  <p className="text-gray-600">Click on an order to view detailed information</p>
                </div>
              )}
            </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Orders;