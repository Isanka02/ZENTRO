import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Star, ShoppingCart, Heart, Share2, Truck, Shield, RotateCcw, Minus, Plus } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useCurrency } from '../context/CurrencyContext';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import ReviewsList from '../components/ReviewsList';
import RatingStars from '../components/RatingStars';
import ContactSellerButton from '../components/ContactSellerButton';
import SocialShare from '../components/SocialShare';
import ProductRecommendations from '../components/ProductRecommendations';
import SEOHead from '../components/SEOHead';

interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  images: string[];
  stock_quantity: number;
  average_rating: number;
  review_count: number;
  seller_id: string;
  promotion_text?: string;
  promotion_type?: string;
  promotion_active?: boolean;
  promotion_expires_at?: string;
  categories?: {
    name: string;
  };
  profiles?: {
    full_name: string;
  };
}

interface Review {
  id: string;
  rating: number;
  comment: string;
  created_at: string;
  profiles: {
    full_name: string;
  };
}

export default function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart } = useCart();
  const { formatPrice } = useCurrency();

  const [product, setProduct] = useState<Product | null>(null);
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      fetchProduct();
      checkWishlist();
    }
  }, [id]);

  const fetchProduct = async () => {
    try {
      const { data, error } = await supabase
        .from('products')
        .select(`
          *,
          categories (name)
        `)
        .eq('id', id)
        .maybeSingle();

      if (error) throw error;

      if (data && data.seller_id) {
        const { data: sellerData } = await supabase
          .from('profiles')
          .select('full_name')
          .eq('id', data.seller_id)
          .maybeSingle();

        if (sellerData) {
          data.profiles = sellerData;
        }
      }

      setProduct(data);
    } catch (error) {
      console.error('Error fetching product:', error);
    } finally {
      setLoading(false);
    }
  };


  const checkWishlist = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('wishlists')
        .select('id')
        .eq('user_id', user.id)
        .eq('product_id', id)
        .maybeSingle();

      if (error) throw error;
      setIsWishlisted(!!data);
    } catch (error) {
      console.error('Error checking wishlist:', error);
    }
  };

  const toggleWishlist = async () => {
    if (!user) {
      navigate('/login');
      return;
    }

    try {
      if (isWishlisted) {
        const { error } = await supabase
          .from('wishlists')
          .delete()
          .eq('user_id', user.id)
          .eq('product_id', id);

        if (error) throw error;
        setIsWishlisted(false);
      } else {
        const { error } = await supabase
          .from('wishlists')
          .insert([{ user_id: user.id, product_id: id }]);

        if (error) throw error;
        setIsWishlisted(true);
      }
    } catch (error) {
      console.error('Error toggling wishlist:', error);
      alert('Failed to update wishlist');
    }
  };

  const handleReviewsUpdate = () => {
    fetchProduct();
  };

  const handleAddToCart = () => {
    if (product) {
      const images = Array.isArray(product.images) && product.images.length > 0
        ? product.images
        : ['https://via.placeholder.com/400'];

      addToCart({
        id: product.id,
        name: product.name || 'Unnamed Product',
        description: product.description || '',
        price: product.price || 0,
        images,
        category: product.categories?.name || 'Uncategorized',
        rating: product.average_rating || 0,
        reviews: product.review_count || 0,
        sellerId: product.seller_id || '',
        sellerName: product.profiles?.full_name || 'Seller',
        inStock: (product.stock_quantity || 0) > 0,
        stockCount: product.stock_quantity || 0,
      }, quantity);
    }
  };

  const handleBuyNow = () => {
    handleAddToCart();
    navigate('/checkout');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-600">Loading...</div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Product not found</h2>
          <button
            onClick={() => navigate('/')}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';

  return (
    <>
      <SEOHead
        title={`${product.name} - Zentro Marketplace`}
        description={product.description.substring(0, 160)}
        image={product.images[0]}
        url={currentUrl}
      />
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="container mx-auto px-4">
          <div className="max-w-7xl mx-auto">
          <nav className="mb-6 text-sm">
            <ol className="flex items-center space-x-2">
              <li><button onClick={() => navigate('/')} className="text-blue-600 hover:underline">Home</button></li>
              <li className="text-gray-500">/</li>
              <li><span className="text-blue-600">{product.categories?.name || 'Products'}</span></li>
              <li className="text-gray-500">/</li>
              <li className="text-gray-800 truncate">{product.name}</li>
            </ol>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
            <div className="space-y-4">
              <div className="aspect-square bg-white rounded-lg overflow-hidden shadow-sm">
                <img
                  src={
                    product.images && product.images.length > 0
                      ? product.images[selectedImage] || product.images[0]
                      : 'https://via.placeholder.com/600'
                  }
                  alt={product.name || 'Product'}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.src = 'https://via.placeholder.com/600';
                  }}
                />
              </div>

              {product.images && product.images.length > 1 && (
                <div className="flex space-x-2 overflow-x-auto">
                  {product.images.map((image, index) => (
                    <button
                      key={index}
                      onClick={() => setSelectedImage(index)}
                      className={`flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 ${
                        selectedImage === index ? 'border-blue-500' : 'border-gray-200'
                      }`}
                    >
                      <img
                        src={image}
                        alt={`${product.name} ${index + 1}`}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.src = 'https://via.placeholder.com/600';
                        }}
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-6">
              <div>
                {product.promotion_text && product.promotion_active && (
                  <div className={`mb-4 ${
                    product.promotion_type === 'sale' ? 'bg-red-100 border-red-500 text-red-800' :
                    product.promotion_type === 'hot_deal' ? 'bg-orange-100 border-orange-500 text-orange-800' :
                    product.promotion_type === 'limited' ? 'bg-purple-100 border-purple-500 text-purple-800' :
                    product.promotion_type === 'new_arrival' ? 'bg-green-100 border-green-500 text-green-800' :
                    product.promotion_type === 'featured' ? 'bg-blue-100 border-blue-500 text-blue-800' :
                    'bg-gray-100 border-gray-500 text-gray-800'
                  } border-l-4 p-3 rounded-r-lg`}>
                    <p className="font-semibold text-sm">{product.promotion_text}</p>
                  </div>
                )}
                <h1 className="text-3xl font-bold text-gray-800 mb-2">{product.name}</h1>
                <p className="text-gray-600 mb-4">{product.description}</p>

                <div className="flex items-center space-x-4 mb-4">
                  <RatingStars rating={product.average_rating} showNumber />
                  <span className="text-gray-600">
                    ({product.review_count} reviews)
                  </span>
                </div>

                <div className="flex items-center space-x-4 mb-6">
                  <span className="text-3xl font-bold text-orange-600">{formatPrice(product.price)}</span>
                </div>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-800 mb-2">Sold by</h3>
                <p className="text-blue-600 font-medium">{product.profiles?.full_name || 'Unknown Seller'}</p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Quantity</label>
                  <div className="flex items-center space-x-3">
                    <button
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      className="w-10 h-10 flex items-center justify-center border border-gray-300 rounded-lg hover:bg-gray-50"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-16 text-center font-medium">{quantity}</span>
                    <button
                      onClick={() => setQuantity(Math.min(product.stock_quantity, quantity + 1))}
                      className="w-10 h-10 flex items-center justify-center border border-gray-300 rounded-lg hover:bg-gray-50"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                    <span className="text-sm text-gray-600">
                      {product.stock_quantity} pieces available
                    </span>
                  </div>
                </div>

                <div className="flex space-x-4">
                  <button
                    onClick={handleBuyNow}
                    className="flex-1 bg-orange-600 text-white py-3 px-6 rounded-lg hover:bg-orange-700 transition-colors font-semibold"
                  >
                    Buy Now
                  </button>
                  <button
                    onClick={handleAddToCart}
                    className="flex-1 bg-blue-600 text-white py-3 px-6 rounded-lg hover:bg-blue-700 transition-colors font-semibold flex items-center justify-center space-x-2"
                  >
                    <ShoppingCart className="w-5 h-5" />
                    <span>Add to Cart</span>
                  </button>
                </div>

                <div className="flex space-x-4">
                  <button
                    onClick={toggleWishlist}
                    className={`flex-1 border-2 py-2 px-4 rounded-lg transition-colors flex items-center justify-center space-x-2 ${
                      isWishlisted
                        ? 'border-red-500 text-red-500 bg-red-50'
                        : 'border-gray-300 text-gray-700 hover:border-gray-400'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
                    <span>{isWishlisted ? 'Wishlisted' : 'Add to Wishlist'}</span>
                  </button>
                  <SocialShare
                    url={currentUrl}
                    title={product.name}
                    description={product.description}
                    imageUrl={product.images[0]}
                  />
                </div>

                {product.seller_id && user?.id !== product.seller_id && (
                  <ContactSellerButton
                    productId={product.id}
                    productName={product.name}
                    sellerId={product.seller_id}
                    sellerName={product.profiles?.full_name}
                    className="w-full border-2 border-blue-600 text-blue-600 py-2 px-4 rounded-lg hover:bg-blue-50 transition-colors"
                  />
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-white p-6 rounded-lg shadow-sm flex items-center space-x-4">
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                <Truck className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-800">Free Delivery</h3>
                <p className="text-sm text-gray-600">Free shipping on orders over $50</p>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-sm flex items-center space-x-4">
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                <Shield className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-800">Secure Payment</h3>
                <p className="text-sm text-gray-600">100% secure payment</p>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-sm flex items-center space-x-4">
              <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
                <RotateCcw className="w-6 h-6 text-orange-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-800">Easy Returns</h3>
                <p className="text-sm text-gray-600">7 days return policy</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6 mb-8">
            <ReviewsList productId={id!} onReviewsUpdate={handleReviewsUpdate} />
          </div>

          <ProductRecommendations
            currentProductId={product.id}
            categoryId={product.categories?.name}
            title="You May Also Like"
            maxItems={8}
          />
          </div>
        </div>
      </div>
    </>
  );
}
