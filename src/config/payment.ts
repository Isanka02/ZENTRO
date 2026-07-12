import { PaymentConfig } from '../types';

export const paymentConfig: PaymentConfig = {
  mode: process.env.NODE_ENV === 'production' ? 'live' : 'sandbox',
  merchantId: import.meta.env.VITE_PAYHERE_MERCHANT_ID || 'sandbox_merchant_id',
  merchantSecret: import.meta.env.VITE_PAYHERE_MERCHANT_SECRET || 'sandbox_secret'
};

// PayHere configuration
export const getPayHereConfig = () => ({
  sandbox: paymentConfig.mode === 'sandbox',
  merchant_id: paymentConfig.merchantId,
  return_url: `${window.location.origin}/order-confirmation`,
  cancel_url: `${window.location.origin}/checkout`,
  notify_url: `${window.location.origin}/api/payment/notify`
});

// Initialize PayHere
export const initializePayHere = () => {
  return new Promise((resolve, reject) => {
    if (typeof window !== 'undefined') {
      // Load PayHere script
      const script = document.createElement('script');
      script.src = paymentConfig.mode === 'sandbox' 
        ? 'https://www.payhere.lk/lib/payhere.js'
        : 'https://www.payhere.lk/lib/payhere.js';
      
      script.onload = () => resolve(window.payhere);
      script.onerror = () => reject(new Error('Failed to load PayHere'));
      
      document.head.appendChild(script);
    } else {
      reject(new Error('Window not available'));
    }
  });
};