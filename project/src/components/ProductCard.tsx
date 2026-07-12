import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Star, ShoppingCart, Eye, Heart, Sparkles, TrendingUp } from 'lucide-react';
import { Product } from '../types';
import { useCart } from '../context/CartContext';
import { useCurrency } from '../context/CurrencyContext';
import { useWishlist } from '../context/WishlistContext';
import { useAuth } from '../context/AuthContext';
import ProductQuickView from './ProductQuickView';

interface ProductCardProps {
  product: Product;
}

const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { addToCart } = useCart();
  const { formatPrice } = useCurrency();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [showQuickView, setShowQuickView] = useState(false);
  const [isTogglingWishlist, setIsTogglingWishlist] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [imageError, setImageError] = useState(false);

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    addToCart(product);
  };

  const handleProductClick = () => {
    setShowQuickView(true);
  };

  const handleWishlistToggle = async (e: React.MouseEvent) => {
    e.stopPropagation();

    if (!user) {
      navigate('/login');
      return;
    }

    if (isTogglingWishlist) return;

    try {
      setIsTogglingWishlist(true);
      await toggleWishlist(product.id);
    } catch (error) {
      console.error('Error toggling wishlist:', error);
    } finally {
      setIsTogglingWishlist(false);
    }
  };

  const imageUrl = product.images && product.images.length > 0
    ? product.images[0]
    : 'https://via.placeholder.com/400';

  const secondImageUrl = product.images && product.images.length > 1
    ? product.images[1]
    : imageUrl;

  const displayImage = isHovered && !imageError && product.images.length > 1
    ? secondImageUrl
    : imageUrl;

  const rating = product.rating || 0;
  const reviews = product.reviews || 0;
  const price = product.price || 0;
  const discount = product.originalPrice
    ? Math.round((1 - price / product.originalPrice) * 100)
    : product.discount || 0;

  return (
    <>
      <div
        className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-xl transition-all duration-300 group cursor-pointer relative"
        onClick={handleProductClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <div className="relative overflow-hidden aspect-square bg-gray-100">
          <img
            src={displayImage}
            alt={product.name || 'Product'}
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
            onError={(e) => {
              setImageError(true);
              e.currentTarget.src = 'https://via.placeholder.com/400';
            }}
          />

          <div className="absolute top-2 left-2 flex flex-col gap-1">
            {product.isNew && (
              <span className="bg-green-500 text-white px-2 py-1 rounded-full text-xs font-semibold flex items-center space-x-1 shadow-md">
                <Sparkles className="w-3 h-3" />
                <span>New</span>
              </span>
            )}

            {discount > 0 && (
              <span className="bg-red-500 text-white px-2 py-1 rounded-full text-xs font-semibold shadow-md">
                -{discount}%
              </span>
            )}

            {rating >= 4.5 && reviews >= 10 && (
              <span className="bg-yellow-500 text-white px-2 py-1 rounded-full text-xs font-semibold flex items-center space-x-1 shadow-md">
                <TrendingUp className="w-3 h-3" />
                <span>Top Rated</span>
              </span>
            )}
          </div>

          <button
            onClick={handleWishlistToggle}
            disabled={isTogglingWishlist}
            className={`absolute top-2 right-2 p-2 rounded-full transition-all duration-200 ${
              isInWishlist(product.id)
                ? 'bg-red-500 text-white'
                : 'bg-white text-gray-600 hover:bg-red-50 hover:text-red-500'
            } shadow-md disabled:opacity-50 z-10`}
          >
            <Heart
              className={`w-4 h-4 ${isInWishlist(product.id) ? 'fill-current' : ''}`}
            />
          </button>

          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            <div className="absolute bottom-4 left-0 right-0 flex justify-center">
              <button
                onClick={handleProductClick}
                className="bg-white text-gray-800 px-4 py-2 rounded-lg font-medium flex items-center space-x-2 transform translate-y-2 group-hover:translate-y-0 transition-all duration-300 shadow-lg hover:bg-gray-50"
              >
                <Eye className="w-4 h-4" />
                <span>Quick View</span>
              </button>
            </div>
          </div>
        </div>

        <div className="p-4">
          <div className="text-xs text-gray-500 mb-1">{product.category}</div>

          <h3 className="font-semibold text-sm text-gray-800 mb-2 line-clamp-2 min-h-[40px]">
            {product.name || 'Unnamed Product'}
          </h3>

          <div className="flex items-center mb-2">
            <div className="flex items-center">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className={`w-3 h-3 ${
                    i < Math.floor(rating)
                      ? 'text-yellow-400 fill-current'
                      : 'text-gray-300'
                  }`}
                />
              ))}
            </div>
            <span className="text-xs text-gray-600 ml-1">
              {rating > 0 ? rating.toFixed(1) : '0.0'} ({reviews})
            </span>
          </div>

          <div className="mb-2">
            <div className="flex items-baseline space-x-2">
              <span className="text-xl font-bold text-orange-600">{formatPrice(price)}</span>
              {product.originalPrice && product.originalPrice > price && (
                <span className="text-sm text-gray-500 line-through">{formatPrice(product.originalPrice)}</span>
              )}
            </div>
          </div>

          <div className="text-xs text-gray-500 mb-3">
            Sold by <span className="text-gray-700 font-medium">{product.sellerName || 'Seller'}</span>
          </div>

          <button
            onClick={handleAddToCart}
            disabled={!product.inStock}
            className="w-full bg-orange-600 text-white py-2.5 px-4 rounded-lg hover:bg-orange-700 transition-colors flex items-center justify-center space-x-2 disabled:bg-gray-300 disabled:cursor-not-allowed font-medium shadow-sm hover:shadow-md"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>{product.inStock ? 'Add to Cart' : 'Out of Stock'}</span>
          </button>
        </div>
      </div>

      {showQuickView && (
        <ProductQuickView
          product={product}
          onClose={() => setShowQuickView(false)}
        />
      )}
    </>
  );
};

export default ProductCard;
