import { useEffect, useState, useRef } from 'react';
import { chatAPI } from '../lib/api';
import { getSocket } from '../lib/socket';
import { useAuth } from '../contexts/AuthContext';
import { MessageCircle, Send, Hash, Users, User } from 'lucide-react';

export default function ChatPage() {
  const { user } = useAuth();
  const [chats, setChats] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef(null);
  const socket = getSocket();

  useEffect(() => {
    chatAPI.list().then(r => { setChats(r.data || []); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!activeChat) return;

    chatAPI.getMessages(activeChat.id, { page: 1, limit: 100 })
      .then(r => setMessages(r.data.messages || []))
      .catch(() => {});

    if (socket) {
      socket.emit('chat:join', { chatId: activeChat.id });
      socket.on('chat:message', (msg) => {
        setMessages(prev => [...prev, msg]);
      });
    }

    return () => {
      if (socket) {
        socket.emit('chat:leave', { chatId: activeChat.id });
        socket.off('chat:message');
      }
    };
  }, [activeChat?.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = (e) => {
    e.preventDefault();
    if (!input.trim() || !activeChat) return;

    if (socket) {
      socket.emit('chat:message', { chatId: activeChat.id, content: input.trim() });
    }
    setInput('');
  };

  const chatIcon = (chat) => {
    if (chat.type === 'SPORT_COMMUNITY') return <Hash className="w-4 h-4 text-primary-400" />;
    if (chat.type === 'MATCH') return <Users className="w-4 h-4 text-amber-400" />;
    return <User className="w-4 h-4 text-emerald-400" />;
  };

  return (
    <div className="flex h-[calc(100vh-120px)] gap-4">
      {/* Chat list */}
      <div className="w-72 flex-shrink-0 glass-card overflow-hidden flex flex-col">
        <div className="p-4 border-b border-white/5">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-primary-400" /> Chats
          </h2>
        </div>
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="p-4 text-white/30 text-sm">Loading...</div>
          ) : chats.length === 0 ? (
            <div className="p-4 text-white/30 text-sm">No chats yet</div>
          ) : chats.map((c) => (
            <button
              key={c.id}
              onClick={() => setActiveChat(c)}
              className={`w-full text-left p-3 border-b border-white/3 hover:bg-white/5 transition-colors ${activeChat?.id === c.id ? 'bg-white/5' : ''}`}
            >
              <div className="flex items-center gap-2">
                {chatIcon(c)}
                <span className="text-sm font-medium text-white truncate">{c.name}</span>
              </div>
              {c.messages?.[0] && (
                <p className="text-xs text-white/30 mt-1 truncate pl-6">
                  {c.messages[0].sender?.profile?.displayName}: {c.messages[0].content}
                </p>
              )}
              <div className="flex items-center justify-between mt-1 pl-6">
                <span className="text-[10px] text-white/20 uppercase">{c.type?.replace('_', ' ')}</span>
                <span className="text-[10px] text-white/20">{c._count?.members || 0} members</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Chat area */}
      <div className="flex-1 glass-card overflow-hidden flex flex-col">
        {activeChat ? (
          <>
            <div className="p-4 border-b border-white/5 flex items-center gap-3">
              {chatIcon(activeChat)}
              <div>
                <h3 className="text-sm font-bold text-white">{activeChat.name}</h3>
                <p className="text-[10px] text-white/30">{activeChat.type?.replace('_', ' ')}</p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((m) => {
                const isMe = m.senderId === user?.id || m.sender?.id === user?.id;
                return (
                  <div key={m.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[70%] ${isMe ? 'order-2' : ''}`}>
                      {!isMe && (
                        <p className="text-[10px] text-white/30 mb-1">{m.sender?.profile?.displayName || 'User'}</p>
                      )}
                      <div className={`rounded-2xl px-4 py-2.5 ${isMe ? 'bg-primary-500 text-white' : 'bg-white/8 text-white/90'}`}>
                        <p className="text-sm">{m.content}</p>
                      </div>
                      <p className="text-[10px] text-white/20 mt-1 px-1">
                        {new Date(m.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            <form onSubmit={sendMessage} className="p-4 border-t border-white/5 flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type a message..."
                className="input-field flex-1"
              />
              <button type="submit" disabled={!input.trim()} className="btn-primary px-4">
                <Send className="w-4 h-4" />
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-white/20">
            <div className="text-center">
              <MessageCircle className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>Select a chat to start messaging</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
