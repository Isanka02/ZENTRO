import React, { createContext, useContext, useState, useEffect } from 'react';
import { CartItem, Product } from '../types';

interface CartContextType {
  items: CartItem[];
  addToCart: (product: Product, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  total: number;
  itemCount: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>([]);

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem('zentro_cart');
      if (savedCart) {
        const parsed = JSON.parse(savedCart);
        if (Array.isArray(parsed)) {
          const validItems = parsed.filter(item =>
            item &&
            item.product &&
            item.product.id &&
            typeof item.quantity === 'number' &&
            item.quantity > 0
          );
          setItems(validItems);
        }
      }
    } catch (error) {
      console.error('Error loading cart from localStorage:', error);
      localStorage.removeItem('zentro_cart');
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('zentro_cart', JSON.stringify(items));
  }, [items]);

  const addToCart = (product: Product, quantity = 1) => {
    if (!product || !product.id) {
      console.error('Invalid product:', product);
      return;
    }

    const safeProduct = {
      ...product,
      name: product.name || 'Unnamed Product',
      price: product.price || 0,
      images: Array.isArray(product.images) && product.images.length > 0
        ? product.images
        : ['https://via.placeholder.com/400'],
      rating: product.rating || 0,
      reviews: product.reviews || 0,
      category: product.category || 'Uncategorized',
      sellerName: product.sellerName || 'Seller',
      inStock: product.inStock !== false,
      stockCount: product.stockCount || 0,
    };

    setItems(current => {
      const existingItem = current.find(item => item.product.id === safeProduct.id);
      if (existingItem) {
        return current.map(item =>
          item.product.id === safeProduct.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...current, { product: safeProduct, quantity }];
    });
  };

  const removeFromCart = (productId: string) => {
    setItems(current => current.filter(item => item.product.id !== productId));
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setItems(current =>
      current.map(item =>
        item.product.id === productId
          ? { ...item, quantity }
          : item
      )
    );
  };

  const clearCart = () => {
    setItems([]);
  };

  const total = items.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <CartContext.Provider value={{
      items,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      total,
      itemCount
    }}>
      {children}
    </CartContext.Provider>
  );
};