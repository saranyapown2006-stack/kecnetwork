import { useState, useEffect, useContext, useRef } from 'react';
import api from '../utils/api';
import { AuthContext } from '../context/AuthContext';
import { io } from 'socket.io-client';
import { Send, Users, User, Search, Hash, Plus, X } from 'lucide-react';

const Messages = () => {
  const { user } = useContext(AuthContext);
  const [conversations, setConversations] = useState([]);
  const [currentChat, setCurrentChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [socket, setSocket] = useState(null);
  
  // New Chat Modal States
  const [showModal, setShowModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const scrollRef = useRef();

  // 1. Initialize Socket & Join Default Groups
  useEffect(() => {
    const initChat = async () => {
      // Auto-join department and college groups on the backend
      try {
        await api.post('/chat/groups/init');
        const res = await api.get('/chat/conversations');
        setConversations(res.data.data);
      } catch (err) {
        console.error("Error initializing chats:", err);
      }
    };
    initChat();

    const newSocket = io('http://localhost:5000');
    setSocket(newSocket);

    return () => newSocket.close();
  }, []);

  // 2. Add User to Socket
  useEffect(() => {
    if (socket && user) {
      socket.emit('addUser', user.id);
      
      socket.on('getMessage', (data) => {
        setMessages((prev) => [...prev, data]);
        // Also update the last message in the conversation list
        setConversations(prevConvs => prevConvs.map(c => {
          if(c._id === data.conversationId) {
            return { ...c, lastMessage: data, updatedAt: new Date() };
          }
          return c;
        }).sort((a,b) => new Date(b.updatedAt) - new Date(a.updatedAt)));
      });
    }
  }, [socket, user]);

  // 3. Select Conversation & Fetch Messages
  useEffect(() => {
    const getMessages = async () => {
      if (!currentChat) return;
      try {
        const res = await api.get(`/chat/${currentChat._id}/messages`);
        setMessages(res.data.data);
        // If it's a group, join the socket room
        if (currentChat.isGroup && socket) {
          socket.emit('joinRoom', currentChat._id);
        }
      } catch (err) {
        console.error(err);
      }
    };
    getMessages();
  }, [currentChat, socket]);

  // 4. Auto-scroll
  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // 5. Send Message
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !currentChat) return;

    let receiverId = null;
    if (!currentChat.isGroup) {
      const otherUser = currentChat.participants.find(p => p._id !== user.id);
      receiverId = otherUser?._id;
    }

    const payload = {
      senderId: user.id,
      receiverId,
      conversationId: currentChat._id,
      content: newMessage,
      isGroup: currentChat.isGroup
    };

    // Emit to socket directly (server saves to DB)
    socket.emit('sendMessage', payload);
    setNewMessage('');
  };

  // 6. Search Users for New Chat
  useEffect(() => {
    const searchUsers = async () => {
      if (!searchQuery.trim()) {
        setSearchResults([]);
        return;
      }
      setSearching(true);
      try {
        const res = await api.get(`/users?search=${searchQuery}`);
        setSearchResults(res.data.data);
      } catch (err) {
        console.error(err);
      } finally {
        setSearching(false);
      }
    };

    const delayDebounceFn = setTimeout(() => {
      searchUsers();
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  // 7. Start New Conversation
  const startConversation = async (receiverId) => {
    try {
      const res = await api.post('/chat/conversations', { receiverId });
      const newChat = res.data.data;
      
      // Check if it's already in the list
      const exists = conversations.find(c => c._id === newChat._id);
      if (!exists) {
        // Need to fetch full conversation list to get populated names
        const convRes = await api.get('/chat/conversations');
        setConversations(convRes.data.data);
        const fullyPopulatedChat = convRes.data.data.find(c => c._id === newChat._id);
        setCurrentChat(fullyPopulatedChat);
      } else {
        setCurrentChat(exists);
      }
      setShowModal(false);
      setSearchQuery('');
    } catch (err) {
      console.error(err);
    }
  };

  // Helper to get chat name/photo
  const getChatDetails = (chat) => {
    if (chat.isGroup) {
      return {
        name: chat.groupName,
        img: 'https://ui-avatars.com/api/?name=' + chat.groupName + '&background=f8fafc',
        isGroup: true
      };
    } else {
      const otherUser = chat.participants.find(p => p._id !== user.id);
      return {
        name: otherUser?.name || 'Unknown User',
        img: otherUser?.profilePicture !== 'no-photo.jpg' ? otherUser?.profilePicture : 'https://ui-avatars.com/api/?name=' + otherUser?.name + '&background=f1f5f9',
        isGroup: false
      };
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 h-[calc(100vh-8rem)] flex overflow-hidden">
      
      {/* Left Sidebar - Conversation List */}
      <div className="w-1/3 border-r border-slate-200 flex flex-col bg-slate-50">
        <div className="p-4 border-b border-slate-200 bg-white">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold text-slate-900">Messaging</h2>
            <button 
              onClick={() => setShowModal(true)}
              className="bg-slate-100 hover:bg-slate-200 text-slate-700 p-2 rounded-full transition-colors"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>
          <div className="mt-3 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
            <input 
              type="text" 
              placeholder="Search messages..." 
              className="w-full bg-slate-100 border-none text-slate-700 text-sm rounded-lg pl-9 pr-4 py-2 focus:ring-2 focus:ring-primary-500 outline-none" 
            />
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto">
          {conversations.length === 0 ? (
            <div className="p-6 text-center text-slate-500 text-sm">No conversations yet.</div>
          ) : (
            conversations.map(chat => {
              const details = getChatDetails(chat);
              const isActive = currentChat?._id === chat._id;
              
              return (
                <div 
                  key={chat._id} 
                  onClick={() => setCurrentChat(chat)}
                  className={`flex items-center gap-3 p-4 border-b border-slate-100 cursor-pointer transition-colors ${isActive ? 'bg-primary-50 border-l-4 border-l-primary-600' : 'hover:bg-slate-100 border-l-4 border-l-transparent'}`}
                >
                  <div className="relative">
                    <img src={details.img} alt={details.name} className="w-12 h-12 rounded-full object-cover shadow-sm bg-white" />
                    {details.isGroup ? (
                      <div className="absolute -bottom-1 -right-1 bg-white rounded-full p-0.5 shadow-sm border border-slate-200">
                        <Hash className="w-3 h-3 text-primary-600" />
                      </div>
                    ) : (
                      <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-baseline">
                      <h4 className="text-sm font-bold text-slate-900 truncate">{details.name}</h4>
                      <span className="text-[10px] text-slate-400">
                        {chat.lastMessage ? new Date(chat.lastMessage.createdAt).toLocaleDateString() : ''}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {chat.lastMessage ? chat.lastMessage.content : 'Start a conversation...'}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
      
      {/* Right Side - Chat Window */}
      <div className="flex-1 flex flex-col bg-white">
        {!currentChat ? (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-500 bg-slate-50">
            <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm border border-slate-200">
              <Send className="w-8 h-8 text-primary-400 ml-1" />
            </div>
            <h3 className="text-xl font-bold text-slate-800">Your Messages</h3>
            <p className="text-sm mt-2 text-slate-500 max-w-sm text-center">Select a conversation from the left or start a new chat with an alumni or classmate.</p>
          </div>
        ) : (
          <>
            {/* Chat Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex justify-between items-center bg-white shadow-sm z-10">
              <div className="flex items-center gap-3">
                <img src={getChatDetails(currentChat).img} alt="" className="w-10 h-10 rounded-full shadow-sm" />
                <div>
                  <h3 className="font-bold text-slate-900 leading-tight">{getChatDetails(currentChat).name}</h3>
                  <p className="text-xs text-slate-500 flex items-center gap-1">
                    {currentChat.isGroup ? (
                      <><Users className="w-3 h-3" /> {currentChat.participants.length} members</>
                    ) : (
                      <><div className="w-2 h-2 bg-green-500 rounded-full"></div> Online</>
                    )}
                  </p>
                </div>
              </div>
            </div>

            {/* Chat Messages */}
            <div className="flex-1 overflow-y-auto p-6 bg-slate-50 space-y-4">
              {messages.length === 0 ? (
                <div className="text-center text-sm text-slate-400 mt-10">No messages yet. Be the first to say hello!</div>
              ) : (
                messages.map((m, index) => {
                  const isMine = m.senderId === user.id || m.senderId?._id === user.id;
                  const sender = m.senderId;

                  return (
                    <div key={index} ref={scrollRef} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                      {!isMine && currentChat.isGroup && sender && (
                        <span className="text-[10px] text-slate-500 ml-11 mb-1 font-medium">{sender.name} • {sender.department}</span>
                      )}
                      <div className={`flex gap-2 max-w-[70%] ${isMine ? 'flex-row-reverse' : 'flex-row'}`}>
                        {!isMine && sender && (
                          <img 
                            src={sender.profilePicture !== 'no-photo.jpg' ? sender.profilePicture : 'https://ui-avatars.com/api/?name=' + sender.name} 
                            alt="" 
                            className="w-8 h-8 rounded-full shadow-sm mt-auto" 
                          />
                        )}
                        <div className={`px-4 py-2.5 rounded-2xl shadow-sm ${isMine ? 'bg-primary-600 text-white rounded-br-sm' : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'}`}>
                          <p className="text-[15px] leading-relaxed">{m.content}</p>
                        </div>
                      </div>
                      <span className="text-[10px] text-slate-400 mt-1 mx-2">
                        {new Date(m.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                      </span>
                    </div>
                  );
                })
              )}
            </div>

            {/* Chat Input */}
            <div className="p-4 bg-white border-t border-slate-200">
              <form onSubmit={handleSubmit} className="flex gap-3">
                <input 
                  type="text" 
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type a message..." 
                  className="flex-1 bg-slate-100 border-none rounded-full px-5 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
                <button 
                  type="submit"
                  disabled={!newMessage.trim()}
                  className="bg-primary-600 hover:bg-primary-700 disabled:opacity-50 text-white w-12 h-12 rounded-full flex items-center justify-center transition-colors shadow-sm"
                >
                  <Send className="w-5 h-5 ml-0.5" />
                </button>
              </form>
            </div>
          </>
        )}
      </div>

      {/* New Chat Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden flex flex-col max-h-[80vh]">
            <div className="px-5 py-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
              <h3 className="font-bold text-slate-900">New Message</h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-4 border-b border-slate-100">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                <input 
                  type="text" 
                  autoFocus
                  placeholder="Search for a student, faculty, or alumni..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 text-sm rounded-lg pl-9 pr-4 py-2.5 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none" 
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2">
              {searching ? (
                <div className="text-center py-10 text-sm text-slate-500">Searching...</div>
              ) : searchResults.length > 0 ? (
                searchResults.map(person => (
                  <div 
                    key={person._id} 
                    onClick={() => startConversation(person._id)}
                    className="flex items-center gap-3 p-3 hover:bg-slate-50 rounded-xl cursor-pointer transition-colors"
                  >
                    <img 
                      src={person.profilePicture !== 'no-photo.jpg' ? person.profilePicture : 'https://ui-avatars.com/api/?name=' + person.name + '&background=f1f5f9'} 
                      alt="" 
                      className="w-10 h-10 rounded-full object-cover" 
                    />
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 leading-tight">{person.name}</h4>
                      <p className="text-[11px] text-slate-500">{person.role} • {person.department}</p>
                    </div>
                  </div>
                ))
              ) : searchQuery ? (
                <div className="text-center py-10 text-sm text-slate-500">No users found matching "{searchQuery}"</div>
              ) : (
                <div className="text-center py-10 text-sm text-slate-400">Type a name to start searching</div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Messages;
