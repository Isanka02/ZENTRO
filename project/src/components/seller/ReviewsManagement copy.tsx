import { useState, useEffect } from 'react';
import { Star, MessageSquare, ThumbsUp, AlertCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';

interface Review {
  id: string;
  rating: number;
  comment: string;
  created_at: string;
  seller_response: string | null;
  seller_response_at: string | null;
  products: {
    id: string;
    name: string;
    images: string[];
  };
  profiles: {
    full_name: string;
    email: string;
  };
}

export default function ReviewsManagement() {
  const { user } = useAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [respondingTo, setRespondingTo] = useState<string | null>(null);
  const [response, setResponse] = useState('');
  const [filter, setFilter] = useState<'all' | 'responded' | 'pending'>('all');

  useEffect(() => {
    fetchReviews();
  }, [user]);

  const fetchReviews = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('product_reviews')
        .select(`
          *,
          products!inner(id, name, images, seller_id),
          profiles(full_name, email)
        `)
        .eq('products.seller_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setReviews(data || []);
    } catch (error) {
      console.error('Error fetching reviews:', error);
    } finally {
      setLoading(false);
    }
  };

  const submitResponse = async (reviewId: string) => {
    if (!response.trim()) {
      alert('Please enter a response');
      return;
    }

    try {
      const { error } = await supabase
        .from('product_reviews')
        .update({
          seller_response: response,
          seller_response_at: new Date().toISOString()
        })
        .eq('id', reviewId);

      if (error) throw error;

      await fetchReviews();
      setRespondingTo(null);
      setResponse('');
      alert('Response posted successfully');
    } catch (error) {
      console.error('Error submitting response:', error);
      alert('Failed to post response');
    }
  };

  const getRatingColor = (rating: number) => {
    if (rating >= 4) return 'text-green-600';
    if (rating >= 3) return 'text-yellow-600';
    return 'text-red-600';
  };

  const filteredReviews = reviews.filter(review => {
    if (filter === 'responded') return review.seller_response !== null;
    if (filter === 'pending') return review.seller_response === null;
    return true;
  });

  const averageRating = reviews.length > 0
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : 0;
  const pendingCount = reviews.filter(r => !r.seller_response).length;

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600">Total Reviews</span>
            <MessageSquare className="w-5 h-5 text-blue-600" />
          </div>
          <p className="text-3xl font-bold text-gray-800">{reviews.length}</p>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600">Average Rating</span>
            <Star className="w-5 h-5 text-yellow-600" />
          </div>
          <p className="text-3xl font-bold text-gray-800">{averageRating.toFixed(1)}</p>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6 border-2 border-orange-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600">Pending Responses</span>
            <AlertCircle className="w-5 h-5 text-orange-600" />
          </div>
          <p className="text-3xl font-bold text-orange-600">{pendingCount}</p>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-lg font-semibold text-gray-800">Customer Reviews</h3>
          <div className="flex space-x-2">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 text-sm rounded-lg transition-colors ${
                filter === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              All Reviews
            </button>
            <button
              onClick={() => setFilter('pending')}
              className={`px-4 py-2 text-sm rounded-lg transition-colors ${
                filter === 'pending'
                  ? 'bg-orange-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Pending ({pendingCount})
            </button>
            <button
              onClick={() => setFilter('responded')}
              className={`px-4 py-2 text-sm rounded-lg transition-colors ${
                filter === 'responded'
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Responded
            </button>
          </div>
        </div>

        {filteredReviews.length === 0 ? (
          <div className="text-center py-12">
            <MessageSquare className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-800 mb-2">No reviews found</h3>
            <p className="text-gray-600">Reviews will appear here when customers rate your products</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredReviews.map((review) => (
              <div key={review.id} className="border rounded-lg p-4 hover:bg-gray-50 transition-colors">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-start space-x-3">
                    <img
                      src={review.products?.images?.[0] || 'https://via.placeholder.com/60'}
                      alt={review.products?.name}
                      className="w-16 h-16 object-cover rounded"
                    />
                    <div>
                      <p className="font-medium text-gray-900">{review.products?.name}</p>
                      <div className="flex items-center space-x-2 mt-1">
                        <div className="flex">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`w-4 h-4 ${
                                i < review.rating
                                  ? 'text-yellow-400 fill-current'
                                  : 'text-gray-300'
                              }`}
                            />
                          ))}
                        </div>
                        <span className={`text-sm font-semibold ${getRatingColor(review.rating)}`}>
                          {review.rating}/5
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mt-1">
                        By {review.profiles?.full_name} • {new Date(review.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  {!review.seller_response && (
                    <span className="px-2 py-1 bg-orange-100 text-orange-800 text-xs rounded-full">
                      Needs Response
                    </span>
                  )}
                </div>

                <div className="ml-19">
                  <p className="text-gray-800 mb-3">{review.comment}</p>

                  {review.seller_response ? (
                    <div className="bg-blue-50 p-3 rounded-lg">
                      <p className="text-sm font-medium text-blue-900 mb-1 flex items-center">
                        <ThumbsUp className="w-4 h-4 mr-2" />
                        Your Response
                        <span className="text-xs text-blue-700 ml-2">
                          • {new Date(review.seller_response_at!).toLocaleDateString()}
                        </span>
                      </p>
                      <p className="text-sm text-blue-800">{review.seller_response}</p>
                    </div>
                  ) : respondingTo === review.id ? (
                    <div className="space-y-3">
                      <textarea
                        value={response}
                        onChange={(e) => setResponse(e.target.value)}
                        placeholder="Write your response to this review..."
                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                        rows={3}
                      />
                      <div className="flex space-x-2">
                        <button
                          onClick={() => submitResponse(review.id)}
                          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                        >
                          Post Response
                        </button>
                        <button
                          onClick={() => {
                            setRespondingTo(null);
                            setResponse('');
                          }}
                          className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => setRespondingTo(review.id)}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm flex items-center space-x-2"
                    >
                      <MessageSquare className="w-4 h-4" />
                      <span>Respond to Review</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
