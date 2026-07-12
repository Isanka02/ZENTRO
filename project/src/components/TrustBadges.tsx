import { Shield, Award, Clock, ThumbsUp } from 'lucide-react';

export default function TrustBadges() {
  const badges = [
    {
      icon: Shield,
      title: 'Secure Payments',
      description: 'SSL Encrypted',
    },
    {
      icon: Award,
      title: 'Quality Guaranteed',
      description: 'Top-rated sellers',
    },
    {
      icon: Clock,
      title: 'Fast Delivery',
      description: '24/7 Support',
    },
    {
      icon: ThumbsUp,
      title: '10K+ Reviews',
      description: '4.8 Average Rating',
    },
  ];

  return (
    <section className="bg-gray-50 py-8 border-t">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {badges.map((badge, index) => (
            <div
              key={index}
              className="text-center"
            >
              <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-3 shadow-sm">
                <badge.icon className="w-8 h-8 text-blue-600" />
              </div>
              <h3 className="font-semibold text-gray-800 mb-1">{badge.title}</h3>
              <p className="text-sm text-gray-600">{badge.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
