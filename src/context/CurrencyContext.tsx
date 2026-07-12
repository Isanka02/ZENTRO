import React, { createContext, useContext, useState, useEffect } from 'react';
import { Currency, CurrencyContextType } from '../types';
import { currencies, getDefaultCurrency } from '../data/currencies';

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

export const useCurrency = () => {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error('useCurrency must be used within a CurrencyProvider');
  }
  return context;
};

export const CurrencyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [selectedCurrency, setSelectedCurrency] = useState<Currency>(getDefaultCurrency());

  useEffect(() => {
    const savedCurrency = localStorage.getItem('zentro_currency');
    if (savedCurrency) {
      const currency = currencies.find(c => c.code === savedCurrency);
      if (currency) {
        setSelectedCurrency(currency);
      }
    }
  }, []);

  const setCurrency = (currency: Currency) => {
    setSelectedCurrency(currency);
    localStorage.setItem('zentro_currency', currency.code);
  };

  const convertPrice = (price: number): number => {
    return price * selectedCurrency.rate;
  };

  const formatPrice = (price: number): string => {
    const convertedPrice = convertPrice(price);
    
    // Format based on currency
    if (selectedCurrency.code === 'JPY' || selectedCurrency.code === 'CNY') {
      return `${selectedCurrency.symbol}${Math.round(convertedPrice).toLocaleString()}`;
    } else if (selectedCurrency.code === 'LKR' || selectedCurrency.code === 'INR') {
      return `${selectedCurrency.symbol} ${convertedPrice.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
    } else {
      return `${selectedCurrency.symbol}${convertedPrice.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
  };

  return (
    <CurrencyContext.Provider value={{
      selectedCurrency,
      currencies,
      setCurrency,
      convertPrice,
      formatPrice
    }}>
      {children}
    </CurrencyContext.Provider>
  );
};