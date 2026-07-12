import { useState, useEffect } from 'react';
import { Truck, Package } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';

export default function ShippingManagement() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOrders();
  }, [user]);

  const fetchOrders = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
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
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const sellerOrders = (data || [])
        .filter((order: any) =>
          order.order_items.some((item: any) => item.products?.seller_id === user?.id)
        );

      setOrders(sellerOrders);
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center py-12">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold text-gray-800">Shipping Management</h3>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white rounded-lg shadow-sm p-12 text-center">
          <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-800 mb-2">No orders found</h3>
          <p className="text-gray-600">Orders will appear here when customers purchase your products</p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order.id} className="bg-white rounded-lg shadow-sm p-6">
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="text-lg font-semibold text-gray-800">Order #{order.order_number}</h4>
                  <p className="text-sm text-gray-600">{new Date(order.created_at).toLocaleString()}</p>
                  <p className="text-sm text-gray-600 mt-2">Status: {order.status}</p>
                </div>
                {order.tracking_number ? (
                  <div className="text-sm">
                    <p className="font-medium">Tracking: {order.tracking_number}</p>
                    <p>Carrier: {order.carrier}</p>
                  </div>
                ) : (
                  <span className="px-3 py-1 bg-yellow-100 text-yellow-800 text-sm rounded-full">
                    Needs Tracking Info
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
