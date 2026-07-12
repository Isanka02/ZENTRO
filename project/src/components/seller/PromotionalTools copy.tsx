import { useState, useEffect } from 'react';
import { Tag, Percent, Edit2, Trash2, Plus, Star, Megaphone, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { useCurrency } from '../../context/CurrencyContext';

interface Product {
  id: string;
  name: string;
  price: number;
  images: string[];
  stock_quantity: number;
  original_price?: number;
  promotion_text?: string;
  promotion_type?: string;
  promotion_active?: boolean;
  promotion_expires_at?: string;
}

export default function PromotionalTools() {
  const { user } = useAuth();
  const { formatPrice } = useCurrency();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showBulkPricing, setShowBulkPricing] = useState(false);
  const [bulkAction, setBulkAction] = useState<'increase' | 'decrease'>('increase');
  const [bulkAmount, setBulkAmount] = useState('10');
  const [bulkType, setBulkType] = useState<'percentage' | 'fixed'>('percentage');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newPrice, setNewPrice] = useState<number>(0);
  const [showPromotionModal, setShowPromotionModal] = useState(false);
  const [selectedProductForPromo, setSelectedProductForPromo] = useState<Product | null>(null);
  const [promotionForm, setPromotionForm] = useState({
    promotionText: '',
    promotionType: 'sale',
    promotionActive: true,
    promotionExpiresAt: '',
    originalPrice: '',
  });

  useEffect(() => {
    fetchProducts();
  }, [user]);

  const fetchProducts = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('products')
        .select('id, name, price, images, stock_quantity, original_price, promotion_text, promotion_type, promotion_active, promotion_expires_at')
        .eq('seller_id', user.id)
        .order('name');

      if (error) throw error;
      setProducts(data || []);
    } catch (error) {
      console.error('Error fetching products:', error);
    } finally {
      setLoading(false);
    }
  };

  const updatePrice = async (productId: string, price: number) => {
    try {
      const { error } = await supabase
        .from('products')
        .update({ price })
        .eq('id', productId);

      if (error) throw error;

      await fetchProducts();
      setEditingId(null);
      alert('Price updated successfully');
    } catch (error) {
      console.error('Error updating price:', error);
      alert('Failed to update price');
    }
  };

  const applyBulkPricing = async () => {
    const amount = parseFloat(bulkAmount);
    if (isNaN(amount) || amount <= 0) {
      alert('Please enter a valid amount');
      return;
    }

    if (!confirm(`Apply ${bulkAction} of ${bulkAmount}${bulkType === 'percentage' ? '%' : ' dollars'} to all products?`)) {
      return;
    }

    try {
      const updates = products.map(product => {
        let newPrice = product.price;

        if (bulkType === 'percentage') {
          const change = (product.price * amount) / 100;
          newPrice = bulkAction === 'increase'
            ? product.price + change
            : Math.max(0.01, product.price - change);
        } else {
          newPrice = bulkAction === 'increase'
            ? product.price + amount
            : Math.max(0.01, product.price - amount);
        }

        return {
          id: product.id,
          price: Math.round(newPrice * 100) / 100
        };
      });

      for (const update of updates) {
        await supabase
          .from('products')
          .update({ price: update.price })
          .eq('id', update.id);
      }

      await fetchProducts();
      setShowBulkPricing(false);
      alert('Bulk pricing applied successfully');
    } catch (error) {
      console.error('Error applying bulk pricing:', error);
      alert('Failed to apply bulk pricing');
    }
  };

  const openPromotionModal = (product: Product) => {
    setSelectedProductForPromo(product);
    setPromotionForm({
      promotionText: product.promotion_text || '',
      promotionType: product.promotion_type || 'sale',
      promotionActive: product.promotion_active !== undefined ? product.promotion_active : true,
      promotionExpiresAt: product.promotion_expires_at ? product.promotion_expires_at.split('T')[0] : '',
      originalPrice: product.original_price?.toString() || '',
    });
    setShowPromotionModal(true);
  };

  const closePromotionModal = () => {
    setShowPromotionModal(false);
    setSelectedProductForPromo(null);
    setPromotionForm({
      promotionText: '',
      promotionType: 'sale',
      promotionActive: true,
      promotionExpiresAt: '',
      originalPrice: '',
    });
  };

  const savePromotion = async () => {
    if (!selectedProductForPromo) return;

    try {
      const updateData: any = {
        promotion_text: promotionForm.promotionText.trim() || null,
        promotion_type: promotionForm.promotionText.trim() ? promotionForm.promotionType : null,
        promotion_active: promotionForm.promotionText.trim() ? promotionForm.promotionActive : false,
        promotion_expires_at: promotionForm.promotionExpiresAt ? new Date(promotionForm.promotionExpiresAt).toISOString() : null,
      };

      if (promotionForm.originalPrice) {
        updateData.original_price = parseFloat(promotionForm.originalPrice);
      }

      const { error } = await supabase
        .from('products')
        .update(updateData)
        .eq('id', selectedProductForPromo.id);

      if (error) throw error;

      await fetchProducts();
      closePromotionModal();
      alert('Promotion updated successfully!');
    } catch (error) {
      console.error('Error saving promotion:', error);
      alert('Failed to save promotion');
    }
  };

  const removePromotion = async (productId: string) => {
    if (!confirm('Remove promotion from this product?')) return;

    try {
      const { error } = await supabase
        .from('products')
        .update({
          promotion_text: null,
          promotion_type: null,
          promotion_active: false,
          promotion_expires_at: null,
        })
        .eq('id', productId);

      if (error) throw error;

      await fetchProducts();
      alert('Promotion removed successfully!');
    } catch (error) {
      console.error('Error removing promotion:', error);
      alert('Failed to remove promotion');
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
      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h3 className="text-lg font-semibold text-gray-800 flex items-center space-x-2">
              <Tag className="w-5 h-5 text-blue-600" />
              <span>Promotional Tools</span>
            </h3>
            <p className="text-sm text-gray-600 mt-1">Manage pricing and promotions for your products</p>
          </div>
          <button
            onClick={() => setShowBulkPricing(!showBulkPricing)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
          >
            <Percent className="w-4 h-4" />
            <span>Bulk Pricing</span>
          </button>
        </div>

        {showBulkPricing && (
          <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <h4 className="font-semibold text-blue-900 mb-4">Apply Bulk Price Change</h4>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Action</label>
                <select
                  value={bulkAction}
                  onChange={(e) => setBulkAction(e.target.value as 'increase' | 'decrease')}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="increase">Increase</option>
                  <option value="decrease">Decrease</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                <select
                  value={bulkType}
                  onChange={(e) => setBulkType(e.target.value as 'percentage' | 'fixed')}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="percentage">Percentage</option>
                  <option value="fixed">Fixed Amount</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Amount</label>
                <input
                  type="number"
                  value={bulkAmount}
                  onChange={(e) => setBulkAmount(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                  min="0"
                  step="0.01"
                />
              </div>
              <div className="flex items-end space-x-2">
                <button
                  onClick={applyBulkPricing}
                  className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  Apply
                </button>
                <button
                  onClick={() => setShowBulkPricing(false)}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
            <p className="text-xs text-blue-700 mt-2">
              This will {bulkAction} prices by {bulkAmount}{bulkType === 'percentage' ? '%' : ' dollars'} for all products
            </p>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Current Price</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Stock</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Promotion</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {products.map((product) => {
                const isEditing = editingId === product.id;

                return (
                  <tr key={product.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-3">
                        <img
                          src={product.images?.[0] || 'https://via.placeholder.com/50'}
                          alt={product.name}
                          className="w-12 h-12 object-cover rounded"
                        />
                        <div>
                          <p className="font-medium text-gray-900">{product.name}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {isEditing ? (
                        <input
                          type="number"
                          value={newPrice}
                          onChange={(e) => setNewPrice(parseFloat(e.target.value) || 0)}
                          className="w-24 px-2 py-1 border rounded"
                          min="0.01"
                          step="0.01"
                        />
                      ) : (
                        <span className="text-sm font-bold text-gray-900">
                          {formatPrice(product.price)}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`text-sm ${
                        product.stock_quantity === 0 ? 'text-red-600' :
                        product.stock_quantity < 10 ? 'text-yellow-600' :
                        'text-green-600'
                      }`}>
                        {product.stock_quantity} units
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {product.promotion_text && product.promotion_active ? (
                        <div className="flex items-center space-x-2">
                          <span className={`px-2 py-1 text-xs rounded-full ${
                            product.promotion_type === 'sale' ? 'bg-red-100 text-red-800' :
                            product.promotion_type === 'hot_deal' ? 'bg-orange-100 text-orange-800' :
                            product.promotion_type === 'limited' ? 'bg-purple-100 text-purple-800' :
                            product.promotion_type === 'new_arrival' ? 'bg-green-100 text-green-800' :
                            product.promotion_type === 'featured' ? 'bg-blue-100 text-blue-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {product.promotion_text}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400">No promotion</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-3">
                        {isEditing ? (
                          <>
                            <button
                              onClick={() => updatePrice(product.id, newPrice)}
                              className="text-green-600 hover:text-green-800"
                              title="Save"
                            >
                              <Plus className="w-5 h-5" />
                            </button>
                            <button
                              onClick={() => setEditingId(null)}
                              className="text-gray-600 hover:text-gray-800"
                              title="Cancel"
                            >
                              <Trash2 className="w-5 h-5" />
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() => {
                                setEditingId(product.id);
                                setNewPrice(product.price);
                              }}
                              className="text-blue-600 hover:text-blue-800"
                              title="Edit Price"
                            >
                              <Edit2 className="w-5 h-5" />
                            </button>
                            <button
                              onClick={() => openPromotionModal(product)}
                              className="text-purple-600 hover:text-purple-800"
                              title="Manage Promotion"
                            >
                              <Megaphone className="w-5 h-5" />
                            </button>
                            {product.promotion_text && product.promotion_active && (
                              <button
                                onClick={() => removePromotion(product.id)}
                                className="text-red-600 hover:text-red-800"
                                title="Remove Promotion"
                              >
                                <X className="w-5 h-5" />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-lg shadow-sm p-6 text-white">
          <h4 className="font-semibold mb-2 flex items-center space-x-2">
            <Percent className="w-5 h-5" />
            <span>Quick Discount Tips</span>
          </h4>
          <ul className="text-sm space-y-1 text-indigo-100">
            <li>• Use bulk pricing for seasonal sales</li>
            <li>• Featured products get more visibility</li>
            <li>• Monitor stock levels before discounting</li>
            <li>• Test different pricing strategies</li>
          </ul>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg shadow-sm p-6 text-white">
          <h4 className="font-semibold mb-2 flex items-center space-x-2">
            <Tag className="w-5 h-5" />
            <span>Promotion Ideas</span>
          </h4>
          <ul className="text-sm space-y-1 text-orange-100">
            <li>• Bundle products for better deals</li>
            <li>• Offer time-limited discounts</li>
            <li>• Clear slow-moving inventory</li>
            <li>• Reward repeat customers</li>
          </ul>
        </div>
      </div>

      {showPromotionModal && selectedProductForPromo && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-bold text-gray-800 flex items-center space-x-2">
                  <Megaphone className="w-6 h-6 text-indigo-600" />
                  <span>Manage Promotion: {selectedProductForPromo.name}</span>
                </h3>
                <button
                  onClick={closePromotionModal}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Promotion Message
                  </label>
                  <input
                    type="text"
                    value={promotionForm.promotionText}
                    onChange={(e) => setPromotionForm({ ...promotionForm, promotionText: e.target.value })}
                    placeholder="e.g., 50% Off Today Only!"
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500"
                  />
                  <p className="text-xs text-gray-500 mt-1">Leave empty to remove promotion</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Promotion Type
                  </label>
                  <select
                    value={promotionForm.promotionType}
                    onChange={(e) => setPromotionForm({ ...promotionForm, promotionType: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="sale">Sale (Red)</option>
                    <option value="hot_deal">Hot Deal (Orange)</option>
                    <option value="limited">Limited Time (Purple)</option>
                    <option value="new_arrival">New Arrival (Green)</option>
                    <option value="featured">Featured (Blue)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Original Price (Optional)
                  </label>
                  <input
                    type="number"
                    value={promotionForm.originalPrice}
                    onChange={(e) => setPromotionForm({ ...promotionForm, originalPrice: e.target.value })}
                    placeholder="Enter original price"
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500"
                    step="0.01"
                    min="0"
                  />
                  <p className="text-xs text-gray-500 mt-1">Shows discount percentage on product card</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Expires At (Optional)
                  </label>
                  <input
                    type="date"
                    value={promotionForm.promotionExpiresAt}
                    onChange={(e) => setPromotionForm({ ...promotionForm, promotionExpiresAt: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500"
                  />
                  <p className="text-xs text-gray-500 mt-1">Leave empty for no expiration</p>
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="promotionActive"
                    checked={promotionForm.promotionActive}
                    onChange={(e) => setPromotionForm({ ...promotionForm, promotionActive: e.target.checked })}
                    className="w-4 h-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                  />
                  <label htmlFor="promotionActive" className="text-sm font-medium text-gray-700">
                    Promotion Active
                  </label>
                </div>

                {promotionForm.promotionText && (
                  <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm font-medium text-gray-700 mb-2">Preview:</p>
                    <div className={`${
                      promotionForm.promotionType === 'sale' ? 'bg-red-600' :
                      promotionForm.promotionType === 'hot_deal' ? 'bg-orange-600' :
                      promotionForm.promotionType === 'limited' ? 'bg-indigo-600' :
                      promotionForm.promotionType === 'new_arrival' ? 'bg-green-600' :
                      promotionForm.promotionType === 'featured' ? 'bg-blue-600' :
                      'bg-gray-800'
                    } text-white py-2 px-3 text-sm font-semibold text-center rounded`}>
                      {promotionForm.promotionText}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex space-x-4 mt-6 pt-4 border-t">
                <button
                  onClick={savePromotion}
                  className="flex-1 bg-indigo-600 text-white py-3 px-6 rounded-lg hover:bg-indigo-700 transition-colors font-semibold"
                >
                  Save Promotion
                </button>
                <button
                  onClick={closePromotionModal}
                  className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
