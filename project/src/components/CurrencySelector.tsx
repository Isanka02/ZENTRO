import React, { useState } from 'react';
import { ChevronDown, Globe } from 'lucide-react';
import { useCurrency } from '../context/CurrencyContext';

const CurrencySelector: React.FC = () => {
  const { selectedCurrency, currencies, setCurrency } = useCurrency();
  const [isOpen, setIsOpen] = useState(false);

  const handleCurrencyChange = (currency: typeof currencies[0]) => {
    setCurrency(currency);
    setIsOpen(false);
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-2 px-3 py-2 text-sm text-gray-700 hover:text-blue-600 transition-colors"
      >
        <Globe className="w-4 h-4" />
        <span className="hidden sm:inline">{selectedCurrency.code}</span>
        <span className="sm:hidden">{selectedCurrency.symbol}</span>
        <ChevronDown className="w-3 h-3" />
      </button>

      {isOpen && (
        <>
          <div 
            className="fixed inset-0 z-10" 
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-lg border z-20 max-h-80 overflow-y-auto">
            <div className="p-3 border-b">
              <h3 className="font-semibold text-gray-800 text-sm">Select Currency</h3>
            </div>
            <div className="py-2">
              {currencies.map((currency) => (
                <button
                  key={currency.code}
                  onClick={() => handleCurrencyChange(currency)}
                  className={`w-full px-4 py-2 text-left hover:bg-gray-50 flex items-center justify-between ${
                    selectedCurrency.code === currency.code ? 'bg-blue-50 text-blue-600' : 'text-gray-700'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <span className="font-medium text-lg">{currency.symbol}</span>
                    <div>
                      <div className="font-medium text-sm">{currency.code}</div>
                      <div className="text-xs text-gray-500">{currency.name}</div>
                    </div>
                  </div>
                  {selectedCurrency.code === currency.code && (
                    <div className="w-2 h-2 bg-blue-600 rounded-full" />
                  )}
                </button>
              ))}
            </div>
            <div className="p-3 border-t bg-gray-50">
              <p className="text-xs text-gray-600">
                Rates are approximate and updated regularly
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default CurrencySelector;