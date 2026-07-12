import { Product, User, Order } from '../types';

export const mockProducts: Product[] = [
  {
    id: '1',
    name: 'Premium Wireless Headphones',
    description: 'High-quality wireless headphones with noise cancellation and premium sound quality.',
    price: 299.99,
    originalPrice: 399.99,
    images: ['https://images.pexels.com/photos/3945667/pexels-photo-3945667.jpeg?auto=compress&cs=tinysrgb&w=800'],
    category: 'Electronics',
    sellerId: 'seller1',
    sellerName: 'TechStore Pro',
    rating: 4.5,
    reviews: 128,
    inStock: true,
    stockCount: 25
  },
  {
    id: '2',
    name: 'Smart Fitness Watch',
    description: 'Advanced fitness tracker with heart rate monitoring and GPS functionality.',
    price: 199.99,
    originalPrice: 249.99,
    images: ['https://images.pexels.com/photos/437037/pexels-photo-437037.jpeg?auto=compress&cs=tinysrgb&w=800'],
    category: 'Electronics',
    sellerId: 'seller2',
    sellerName: 'Fitness Gear',
    rating: 4.8,
    reviews: 89,
    inStock: true,
    stockCount: 15
  },
  {
    id: '3',
    name: 'Designer Backpack',
    description: 'Stylish and functional backpack perfect for work, travel, or everyday use.',
    price: 79.99,
    originalPrice: 99.99,
    images: ['https://images.pexels.com/photos/2905238/pexels-photo-2905238.jpeg?auto=compress&cs=tinysrgb&w=800'],
    category: 'Fashion',
    sellerId: 'seller3',
    sellerName: 'Style Hub',
    rating: 4.3,
    reviews: 45,
    inStock: true,
    stockCount: 8
  },
  {
    id: '4',
    name: 'Organic Coffee Beans',
    description: 'Premium organic coffee beans sourced from sustainable farms.',
    price: 24.99,
    images: ['https://images.pexels.com/photos/894695/pexels-photo-894695.jpeg?auto=compress&cs=tinysrgb&w=800'],
    category: 'Food & Beverages',
    sellerId: 'seller4',
    sellerName: 'Coffee Masters',
    rating: 4.7,
    reviews: 203,
    inStock: true,
    stockCount: 50
  },
  {
    id: '5',
    name: 'Modern Table Lamp',
    description: 'Elegant modern table lamp with adjustable brightness settings.',
    price: 129.99,
    images: ['https://images.pexels.com/photos/1112598/pexels-photo-1112598.jpeg?auto=compress&cs=tinysrgb&w=800'],
    category: 'Home & Garden',
    sellerId: 'seller5',
    sellerName: 'Home Decor Plus',
    rating: 4.4,
    reviews: 67,
    inStock: true,
    stockCount: 12
  },
  {
    id: '6',
    name: 'Wireless Gaming Mouse',
    description: 'High-precision wireless gaming mouse with customizable RGB lighting.',
    price: 89.99,
    images: ['https://images.pexels.com/photos/2115256/pexels-photo-2115256.jpeg?auto=compress&cs=tinysrgb&w=800'],
    category: 'Electronics',
    sellerId: 'seller1',
    sellerName: 'TechStore Pro',
    rating: 4.6,
    reviews: 156,
    inStock: true,
    stockCount: 30
  },
  {
    id: '7',
    name: 'Bluetooth Speaker',
    description: 'Portable Bluetooth speaker with excellent sound quality and long battery life.',
    price: 59.99,
    originalPrice: 79.99,
    images: ['https://images.pexels.com/photos/1649771/pexels-photo-1649771.jpeg?auto=compress&cs=tinysrgb&w=800'],
    category: 'Electronics',
    sellerId: 'seller1',
    sellerName: 'TechStore Pro',
    rating: 4.4,
    reviews: 92,
    inStock: true,
    stockCount: 18
  },
  {
    id: '8',
    name: 'Running Shoes',
    description: 'Comfortable running shoes with advanced cushioning technology.',
    price: 149.99,
    originalPrice: 199.99,
    images: ['https://images.pexels.com/photos/2529148/pexels-photo-2529148.jpeg?auto=compress&cs=tinysrgb&w=800'],
    category: 'Fashion',
    sellerId: 'seller3',
    sellerName: 'Style Hub',
    rating: 4.7,
    reviews: 234,
    inStock: true,
    stockCount: 42
  },
  {
    id: '9',
    name: 'Smartphone Case',
    description: 'Protective smartphone case with shock absorption and wireless charging support.',
    price: 19.99,
    originalPrice: 29.99,
    images: ['https://images.pexels.com/photos/788946/pexels-photo-788946.jpeg?auto=compress&cs=tinysrgb&w=800'],
    category: 'Electronics',
    sellerId: 'seller2',
    sellerName: 'Fitness Gear',
    rating: 4.2,
    reviews: 67,
    inStock: true,
    stockCount: 85
  },
  {
    id: '10',
    name: 'Kitchen Knife Set',
    description: 'Professional kitchen knife set with sharp stainless steel blades.',
    price: 89.99,
    originalPrice: 119.99,
    images: ['https://images.pexels.com/photos/2291367/pexels-photo-2291367.jpeg?auto=compress&cs=tinysrgb&w=800'],
    category: 'Home & Garden',
    sellerId: 'seller5',
    sellerName: 'Home Decor Plus',
    rating: 4.6,
    reviews: 145,
    inStock: true,
    stockCount: 23
  },
  {
    id: '11',
    name: 'Yoga Mat',
    description: 'Non-slip yoga mat with extra cushioning for comfortable workouts.',
    price: 39.99,
    originalPrice: 54.99,
    images: ['https://images.pexels.com/photos/3822622/pexels-photo-3822622.jpeg?auto=compress&cs=tinysrgb&w=800'],
    category: 'Sports & Outdoors',
    sellerId: 'seller2',
    sellerName: 'Fitness Gear',
    rating: 4.5,
    reviews: 178,
    inStock: true,
    stockCount: 34
  },
  {
    id: '12',
    name: 'Desk Organizer',
    description: 'Bamboo desk organizer with multiple compartments for office supplies.',
    price: 34.99,
    images: ['https://images.pexels.com/photos/1181406/pexels-photo-1181406.jpeg?auto=compress&cs=tinysrgb&w=800'],
    category: 'Home & Garden',
    sellerId: 'seller5',
    sellerName: 'Home Decor Plus',
    rating: 4.3,
    reviews: 89,
    inStock: true,
    stockCount: 56
  }
];

export const mockOrders: Order[] = [
  {
    id: 'order1',
    userId: 'user1',
    items: [
      { product: mockProducts[0], quantity: 1 },
      { product: mockProducts[1], quantity: 1 }
    ],
    total: 499.98,
    status: 'shipped',
    paymentMethod: 'Visa ending in 4242',
    deliveryAddress: {
      fullName: 'John Doe',
      phone: '+1234567890',
      address: '123 Main Street, Apt 4B',
      city: 'New York',
      postalCode: '10001',
      country: 'USA'
    },
    orderDate: new Date('2024-01-15'),
    estimatedDelivery: new Date('2024-01-20'),
    trackingNumber: 'ZTR123456789'
  }
];

export const categories = [
  'All Categories',
  'Electronics',
  'Fashion',
  'Food & Beverages',
  'Home & Garden',
  'Sports & Outdoors',
  'Books & Media',
  'Health & Beauty'
];