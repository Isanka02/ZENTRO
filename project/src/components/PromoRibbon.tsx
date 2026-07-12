import { Truck, RotateCcw, Shield } from 'lucide-react';

export default function PromoRibbon() {
  const promos = [
    {
      icon: Truck,
      text: 'Free Delivery',
      subtext: 'On orders over Rs. 5,000',
    },
    {
      icon: RotateCcw,
      text: '7-Day Returns',
      subtext: 'Easy returns policy',
    },
    {
      icon: Shield,
      text: 'Secure Checkout',
      subtext: '100% protected payments',
    },
  ];

  return (
    <section className="bg-white border-b shadow-sm">
      <div className="container mx-auto px-4 py-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {promos.map((promo, index) => (
            <div
              key={index}
              className="flex items-center justify-center space-x-3 py-2"
            >
              <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                <promo.icon className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <div className="font-semibold text-gray-800">{promo.text}</div>
                <div className="text-sm text-gray-600">{promo.subtext}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
