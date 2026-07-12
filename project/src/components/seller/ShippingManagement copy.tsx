import { useState, useEffect } from 'react';
import { Truck, Package, MapPin, Calendar, Edit2, Save, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';

interface Order {
  id: string;
  order_number: string;
  total: number;
  status: string;
  created_at: string;
  tracking_number: string | null;
  carrier: string | null;
  estimated_delivery: string | null;
  shipping_address: any;
  order_items: Array<{
    quantity: number;
    price: number;
    products: {
      id: string;
      name: string;
      images: string[];
    };
  }>;
  profiles: {
    email: string;
    full_name: string;
  };
}

const CARRIERS = [
  'USPS',
  'FedEx',
  'UPS',
  'DHL',
  'Canada Post',
  'Royal Mail',
  'Other'
];

export default function ShippingManagement() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [shippingInfo, setShippingInfo] = useState({
    tracking_number: '',
    carrier: '',
    estimated_delivery: ''
  });
  const [filter, setFilter] = useState<'pending' | 'shipped' | 'all'>('pending');

  useEffect(() => {
    fetchOrders();
  }, [user, filter]);

  const fetchOrders = async () => {
    if (!user) return;

    try {
      setLoading(true);
      let query = supabase
        .from('orders')
        .select(`
          *,
          order_items (
            quantity,
            price,
            products!inner (
              id,
              name,
              images,
              seller_id
            )
          ),
          profiles!orders_user_id_fkey (
            email,
            full_name
          )
        `)
        .order('created_at', { ascending: false });

      if (filter === 'pending') {
        query = query.in('status', ['pending', 'processing']);
      } else if (filter === 'shipped') {
        query = query.in('status', ['shipped', 'delivered']);
      }

      const { data, error } = await query;
      if (error) throw error;

      const sellerOrders = (data || [])
        .filter((order: any) =>
          order.order_items.some((item: any) => item.products?.seller_id === user?.id)
        )
        .map((order: any) => ({
          ...order,
          order_items: order.order_items.filter((item: any) => item.products?.seller_id === user?.id)
        }));

      setOrders(sellerOrders);
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateShippingInfo = async (orderId: string) => {
    try {
      const { error } = await supabase
        .from('orders')
        .update({
          tracking_number: shippingInfo.tracking_number,
          carrier: shippingInfo.carrier,
          estimated_delivery: shippingInfo.estimated_delivery || null,
          status: 'shipped'
        })
        .eq('id', orderId);

      if (error) throw error;

      await fetchOrders();
      setEditingId(null);
      setShippingInfo({ tracking_number: '', carrier: '', estimated_delivery: '' });
      alert('Shipping information updated successfully');
    } catch (error) {
      console.error('Error updating shipping info:', error);
      alert('Failed to update shipping information');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'processing':
        return 'bg-blue-100 text-blue-800';
      case 'shipped':
        return 'bg-purple-100 text-purple-800';
      case 'delivered':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold text-gray-800">Shipping Management</h3>
        <div className="flex space-x-2">
          <button
            onClick={() => setFilter('pending')}
            className={`px-4 py-2 text-sm rounded-lg transition-colors ${
              filter === 'pending'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            Pending Shipment
          </button>
          <button
            onClick={() => setFilter('shipped')}
            className={`px-4 py-2 text-sm rounded-lg transition-colors ${
              filter === 'shipped'
                ? 'bg-purple-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            Shipped
          </button>
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 text-sm rounded-lg transition-colors ${
              filter === 'all'
                ? 'bg-gray-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            All Orders
          </button>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white rounded-lg shadow-sm p-12 text-center">
          <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-800 mb-2">No orders found</h3>
          <p className="text-gray-600">Orders will appear here when customers purchase your products</p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const isEditing = editingId === order.id;
            const orderTotal = order.order_items.reduce(
              (sum, item) => sum + item.price * item.quantity,
              0
            );

            return (
              <div key={order.id} className="bg-white rounded-lg shadow-sm p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h4 className="text-lg font-semibold text-gray-800">Order #{order.order_number}</h4>
                    <p className="text-sm text-gray-600">{new Date(order.created_at).toLocaleString()}</p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(order.status)}`}>
                    {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
                  <div>
                    <h5 className="font-medium text-gray-800 mb-2 flex items-center">
                      <MapPin className="w-4 h-4 mr-2" />
                      Shipping Address
                    </h5>
                    <div className="bg-gray-50 p-3 rounded text-sm">
                      <p className="font-medium">{order.shipping_address?.fullName}</p>
                      <p>{order.shipping_address?.address}</p>
                      <p>{order.shipping_address?.city}, {order.shipping_address?.postalCode}</p>
                      <p>{order.shipping_address?.country}</p>
                      <p className="mt-1">Phone: {order.shipping_address?.phone}</p>
                    </div>
                  </div>

                  <div>
                    <h5 className="font-medium text-gray-800 mb-2">Order Items</h5>
                    <div className="space-y-2">
                      {order.order_items.map((item, idx) => (
                        <div key={idx} className="flex items-center space-x-3 bg-gray-50 p-2 rounded">
                          <img
                            src={item.products?.images?.[0] || 'https://via.placeholder.com/40'}
                            alt=""
                            className="w-10 h-10 object-cover rounded"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">
                              {item.products?.name}
                            </p>
                            <p className="text-xs text-gray-600">Qty: {item.quantity}</p>
                          </div>
                          <p className="text-sm font-medium text-gray-900">
                            ${(item.price * item.quantity).toFixed(2)}
                          </p>
                        </div>
                      ))}
                      <div className="pt-2 border-t">
                        <p className="text-sm font-bold text-gray-900">
                          Total: ${orderTotal.toFixed(2)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="border-t pt-4">
                  {isEditing ? (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Tracking Number
                          </label>
                          <input
                            type="text"
                            value={shippingInfo.tracking_number}
                            onChange={(e) => setShippingInfo({ ...shippingInfo, tracking_number: e.target.value })}
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                            placeholder="Enter tracking number"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Carrier
                          </label>
                          <select
                            value={shippingInfo.carrier}
                            onChange={(e) => setShippingInfo({ ...shippingInfo, carrier: e.target.value })}
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="">Select carrier</option>
                            {CARRIERS.map(carrier => (
                              <option key={carrier} value={carrier}>{carrier}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Estimated Delivery
                          </label>
                          <input
                            type="date"
                            value={shippingInfo.estimated_delivery}
                            onChange={(e) => setShippingInfo({ ...shippingInfo, estimated_delivery: e.target.value })}
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => updateShippingInfo(order.id)}
                          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
                        >
                          <Save className="w-4 h-4" />
                          <span>Save & Mark as Shipped</span>
                        </button>
                        <button
                          onClick={() => {
                            setEditingId(null);
                            setShippingInfo({ tracking_number: '', carrier: '', estimated_delivery: '' });
                          }}
                          className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors flex items-center space-x-2"
                        >
                          <X className="w-4 h-4" />
                          <span>Cancel</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      {order.tracking_number ? (
                        <div className="bg-blue-50 p-4 rounded-lg">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-sm font-medium text-blue-900 flex items-center">
                                <Truck className="w-4 h-4 mr-2" />
                                Tracking Information
                              </p>
                              <p className="text-sm text-blue-800 mt-1">
                                Tracking: <span className="font-semibold">{order.tracking_number}</span>
                              </p>
                              <p className="text-sm text-blue-800">
                                Carrier: <span className="font-semibold">{order.carrier}</span>
                              </p>
                              {order.estimated_delivery && (
                                <p className="text-sm text-blue-800 flex items-center mt-1">
                                  <Calendar className="w-4 h-4 mr-1" />
                                  Est. Delivery: {new Date(order.estimated_delivery).toLocaleDateString()}
                                </p>
                              )}
                            </div>
                            <button
                              onClick={() => {
                                setEditingId(order.id);
                                setShippingInfo({
                                  tracking_number: order.tracking_number || '',
                                  carrier: order.carrier || '',
                                  estimated_delivery: order.estimated_delivery?.split('T')[0] || ''
                                });
                              }}
                              className="text-blue-600 hover:text-blue-800"
                            >
                              <Edit2 className="w-5 h-5" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          onClick={() => setEditingId(order.id)}
                          className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center space-x-2"
                        >
                          <Truck className="w-5 h-5" />
                          <span>Add Shipping Information</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
