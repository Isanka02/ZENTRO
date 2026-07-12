import { useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

interface ContactSellerButtonProps {
  productId: string;
  productName: string;
  sellerId: string;
  sellerName?: string;
  className?: string;
}

export default function ContactSellerButton({
  productId,
  productName,
  sellerId,
  sellerName,
  className = ''
}: ContactSellerButtonProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const handleContactSeller = async () => {
    if (!user) {
      alert('Please login to contact the seller');
      navigate('/login');
      return;
    }

    if (user.id === sellerId) {
      alert('You cannot message yourself');
      return;
    }

    setLoading(true);
    try {
      const { data: existingConversation } = await supabase
        .from('conversations')
        .select('id')
        .eq('type', 'seller')
        .eq('customer_id', user.id)
        .eq('seller_id', sellerId)
        .eq('product_id', productId)
        .eq('status', 'open')
        .maybeSingle();

      let conversationId: string;

      if (existingConversation) {
        conversationId = existingConversation.id;
      } else {
        const { data: newConversation, error } = await supabase
          .from('conversations')
          .insert([{
            type: 'seller',
            customer_id: user.id,
            seller_id: sellerId,
            product_id: productId,
            subject: `Inquiry about ${productName}`,
            status: 'open'
          }])
          .select()
          .single();

        if (error) throw error;
        conversationId = newConversation.id;

        await supabase
          .from('messages')
          .insert([{
            conversation_id: conversationId,
            sender_id: user.id,
            content: `Hi! I'm interested in "${productName}". Can you provide more information?`
          }]);
      }

      navigate('/messages');
    } catch (error) {
      console.error('Error creating conversation:', error);
      alert('Failed to start conversation. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleContactSeller}
      disabled={loading}
      className={`flex items-center space-x-2 transition-colors disabled:opacity-50 ${className}`}
    >
      <MessageCircle className="w-5 h-5" />
      <span>{loading ? 'Loading...' : `Contact ${sellerName || 'Seller'}`}</span>
    </button>
  );
}
