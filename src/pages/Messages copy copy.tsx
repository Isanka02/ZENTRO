import { useState, useEffect } from 'react';
import { MessageCircle, Search, User, Package, Send } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import ChatWindow from '../components/ChatWindow';

interface Conversation {
  id: string;
  type: 'support' | 'seller';
  subject: string;
  status: string;
  last_message_at: string;
  created_at: string;
  customer_id: string;
  seller_id: string | null;
  product_id: string | null;
  customer?: {
    full_name: string;
    email: string;
  };
  seller?: {
    full_name: string;
  };
  product?: {
    name: string;
  };
  unread_count?: number;
}

export default function Messages() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [filteredConversations, setFilteredConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'support' | 'seller'>('all');

  useEffect(() => {
    if (user) {
      fetchConversations();
    }
  }, [user]);

  useEffect(() => {
    filterConversations();
  }, [conversations, searchQuery, filter]);

  const fetchConversations = async () => {
    if (!user) return;

    try {
      setLoading(true);

      let query = supabase
        .from('conversations')
        .select(`
          *,
          customer:profiles!customer_id(full_name, email),
          seller:profiles!seller_id(full_name),
          product:products(name)
        `)
        .order('last_message_at', { ascending: false });

      if (user.role === 'admin') {
        query = query.eq('type', 'support');
      } else if (user.role === 'seller') {
        query = query.or(`seller_id.eq.${user.id},customer_id.eq.${user.id}`);
      } else {
        query = query.eq('customer_id', user.id);
      }

      const { data, error } = await query;
      if (error) throw error;

      const conversationsWithUnread = await Promise.all(
        (data || []).map(async (conv) => {
          const { count } = await supabase
            .from('messages')
            .select('*', { count: 'exact', head: true })
            .eq('conversation_id', conv.id)
            .eq('read', false)
            .neq('sender_id', user.id);

          return { ...conv, unread_count: count || 0 };
        })
      );

      setConversations(conversationsWithUnread);
    } catch (error) {
      console.error('Error fetching conversations:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterConversations = () => {
    let filtered = conversations;

    if (filter !== 'all') {
      filtered = filtered.filter(conv => conv.type === filter);
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(conv =>
        conv.subject.toLowerCase().includes(query) ||
        conv.customer?.full_name?.toLowerCase().includes(query) ||
        conv.seller?.full_name?.toLowerCase().includes(query) ||
        conv.product?.name?.toLowerCase().includes(query)
      );
    }

    setFilteredConversations(filtered);
  };

  const getRecipientName = (conversation: Conversation) => {
    if (conversation.type === 'support') {
      return user?.role === 'admin'
        ? conversation.customer?.full_name || 'Customer'
        : 'Zentro Support';
    } else {
      return user?.id === conversation.customer_id
        ? conversation.seller?.full_name || 'Seller'
        : conversation.customer?.full_name || 'Customer';
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <MessageCircle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Please Log In</h2>
          <p className="text-gray-600">You need to be logged in to view messages</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading messages...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-bold text-gray-800 mb-8">Messages</h1>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 bg-white rounded-lg shadow-md">
              <div className="p-4 border-b">
                <div className="relative mb-4">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="text"
                    placeholder="Search conversations..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div className="flex space-x-2">
                  {['all', 'support', 'seller'].map((f) => (
                    <button
                      key={f}
                      onClick={() => setFilter(f as typeof filter)}
                      className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                        filter === f
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {f.charAt(0).toUpperCase() + f.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-y-auto max-h-[600px]">
                {filteredConversations.length === 0 ? (
                  <div className="p-8 text-center text-gray-500">
                    <MessageCircle className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">No conversations found</p>
                  </div>
                ) : (
                  filteredConversations.map((conv) => (
                    <div
                      key={conv.id}
                      onClick={() => setSelectedConversation(conv)}
                      className={`p-4 border-b cursor-pointer transition-colors hover:bg-gray-50 ${
                        selectedConversation?.id === conv.id ? 'bg-blue-50' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center space-x-2 flex-1">
                          <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${
                            conv.type === 'support' ? 'bg-blue-100' : 'bg-purple-100'
                          }`}>
                            {conv.type === 'support' ? (
                              <MessageCircle className={`w-5 h-5 ${
                                conv.type === 'support' ? 'text-blue-600' : 'text-purple-600'
                              }`} />
                            ) : (
                              <Package className="w-5 h-5 text-purple-600" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-gray-800 text-sm truncate">
                              {getRecipientName(conv)}
                            </p>
                            <p className="text-xs text-gray-600 truncate">{conv.subject}</p>
                          </div>
                        </div>
                        {conv.unread_count! > 0 && (
                          <span className="bg-blue-600 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center flex-shrink-0">
                            {conv.unread_count! > 9 ? '9+' : conv.unread_count}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between text-xs text-gray-500">
                        <span className={`px-2 py-1 rounded-full ${
                          conv.status === 'open' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
                        }`}>
                          {conv.status}
                        </span>
                        <span>
                          {new Date(conv.last_message_at).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric'
                          })}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="lg:col-span-2">
              {selectedConversation ? (
                <div className="bg-white rounded-lg shadow-md h-[700px]">
                  <ChatWindow
                    conversationId={selectedConversation.id}
                    conversationType={selectedConversation.type}
                    subject={selectedConversation.subject}
                    recipientName={getRecipientName(selectedConversation)}
                    onClose={() => setSelectedConversation(null)}
                  />
                </div>
              ) : (
                <div className="bg-white rounded-lg shadow-md h-[700px] flex items-center justify-center">
                  <div className="text-center text-gray-500">
                    <Send className="w-16 h-16 mx-auto mb-4 opacity-50" />
                    <p className="text-lg font-medium">Select a conversation</p>
                    <p className="text-sm mt-1">Choose a conversation from the list to start messaging</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
