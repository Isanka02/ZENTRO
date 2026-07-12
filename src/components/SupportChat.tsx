import { useState, useEffect } from 'react';
import { MessageCircle, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import ChatWindow from './ChatWindow';

export default function SupportChat() {
  const { user } = useAuth();
  const [showChat, setShowChat] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      fetchUnreadCount();
      const interval = setInterval(fetchUnreadCount, 30000);
      return () => clearInterval(interval);
    }
  }, [user]);

  const fetchUnreadCount = async () => {
    if (!user) return;

    try {
      const { data: conversations } = await supabase
        .from('conversations')
        .select('id')
        .eq('customer_id', user.id)
        .eq('type', 'support')
        .eq('status', 'open');

      if (!conversations || conversations.length === 0) return;

      const { count } = await supabase
        .from('messages')
        .select('*', { count: 'exact', head: true })
        .in('conversation_id', conversations.map(c => c.id))
        .eq('read', false)
        .neq('sender_id', user.id);

      setUnreadCount(count || 0);
    } catch (error) {
      console.error('Error fetching unread count:', error);
    }
  };

  const handleOpenChat = async () => {
    if (!user) {
      alert('Please login to contact support');
      return;
    }

    setLoading(true);
    try {
      const { data: existingConversations } = await supabase
        .from('conversations')
        .select('id')
        .eq('customer_id', user.id)
        .eq('type', 'support')
        .eq('status', 'open')
        .order('created_at', { ascending: false })
        .limit(1);

      if (existingConversations && existingConversations.length > 0) {
        setConversationId(existingConversations[0].id);
      } else {
        const { data: newConversation, error } = await supabase
          .from('conversations')
          .insert([{
            type: 'support',
            customer_id: user.id,
            subject: 'Customer Support',
            status: 'open'
          }])
          .select()
          .single();

        if (error) throw error;
        setConversationId(newConversation.id);
      }

      setShowChat(true);
      setIsMinimized(false);
      setUnreadCount(0);
    } catch (error) {
      console.error('Error opening chat:', error);
      alert('Failed to open chat. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCloseChat = () => {
    setShowChat(false);
    setIsMinimized(false);
    setConversationId(null);
  };

  const handleMinimize = () => {
    setIsMinimized(!isMinimized);
  };

  if (!user) {
    return null;
  }

  return (
    <>
      {showChat && conversationId && (
        <ChatWindow
          conversationId={conversationId}
          conversationType="support"
          subject="Customer Support"
          recipientName="Zentro Support Team"
          onClose={handleCloseChat}
          onMinimize={handleMinimize}
          isMinimized={isMinimized}
        />
      )}

      {!showChat && (
        <button
          onClick={handleOpenChat}
          disabled={loading}
          className="fixed bottom-6 right-6 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-full p-4 shadow-lg hover:shadow-xl transition-all hover:scale-110 z-40 disabled:opacity-50"
        >
          <MessageCircle className="w-6 h-6" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
      )}
    </>
  );
}
