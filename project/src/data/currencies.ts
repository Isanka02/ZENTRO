export const currencies = [
  { code: 'LKR', symbol: 'Rs.', name: 'Sri Lankan Rupee', rate: 1.00 },
  { code: 'USD', symbol: '$', name: 'US Dollar', rate: 0.0031 },
  { code: 'EUR', symbol: '€', name: 'Euro', rate: 0.0026 },
  { code: 'GBP', symbol: '£', name: 'British Pound', rate: 0.0022 },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', rate: 0.26 },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar', rate: 0.0042 },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', rate: 0.0047 },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen', rate: 0.46 },
  { code: 'CNY', symbol: '¥', name: 'Chinese Yuan', rate: 0.022 },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar', rate: 0.0041 }
];

export const getDefaultCurrency = () => {
  // Try to detect user's location/preference
  const userLocale = navigator.language || 'en-US';
  const countryCode = userLocale.split('-')[1];
  
  const currencyMap: { [key: string]: string } = {
    'US': 'USD',
    'GB': 'GBP',
    'LK': 'LKR',
    'IN': 'INR',
    'CA': 'CAD',
    'AU': 'AUD',
    'JP': 'JPY',
    'CN': 'CNY',
    'SG': 'SGD'
  };
  
  const defaultCode = currencyMap[countryCode] || 'LKR';
  return currencies.find(c => c.code === defaultCode) || currencies[0];
};