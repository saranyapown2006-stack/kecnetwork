import { useState, useEffect, useContext, useRef } from 'react';
import api from '../utils/api';
import { AuthContext } from '../context/AuthContext';
import { Image, Send, Heart, MessageCircle, Share2, Bookmark, MessageSquare, Loader2, X } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import RightBar from '../components/RightBar';

const Feed = () => {
  const { user } = useContext(AuthContext);
  const [posts, setPosts] = useState([]);
  const [newPost, setNewPost] = useState('');
  const [loading, setLoading] = useState(true);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [mediaFile, setMediaFile] = useState(null);
  const [mediaPreview, setMediaPreview] = useState(null);
  const fileInputRef = useRef(null);
  const postInputRef = useRef(null);

  // Comments State
  const [activeComments, setActiveComments] = useState({}); // { postId: boolean }
  const [commentsData, setCommentsData] = useState({}); // { postId: [] }
  const [newComment, setNewComment] = useState({}); // { postId: text }

  useEffect(() => {
    fetchPosts();
  }, []);

  const fetchPosts = async () => {
    try {
      const res = await api.get('/posts/feed');
      setPosts(res.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleMediaChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setMediaFile(file);
      setMediaPreview(URL.createObjectURL(file));
    }
  };

  const handlePostSubmit = async (e) => {
    e.preventDefault();
    if (!newPost.trim() && !mediaFile) return;

    try {
      setUploadingMedia(true);
      let mediaUrl = null;

      // Upload media to Cloudinary if selected
      if (mediaFile) {
        const formData = new FormData();
        formData.append('file', mediaFile);
        const uploadRes = await api.post('/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        mediaUrl = uploadRes.data.fileUrl;
      }

      await api.post('/posts', { 
        content: newPost, 
        media: mediaUrl ? [mediaUrl] : [] 
      });

      setNewPost('');
      setMediaFile(null);
      setMediaPreview(null);
      fetchPosts(); 
    } catch (err) {
      console.error(err);
      alert('Failed to create post');
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleLike = async (postId) => {
    try {
      await api.post(`/posts/${postId}/like`);
      setPosts(posts.map(post => {
        if (post.id === postId) {
          const isLiked = post.likes.includes(user.id);
          return {
            ...post,
            likes: isLiked ? post.likes.filter(id => id !== user.id) : [...post.likes, user.id]
          };
        }
        return post;
      }));
    } catch (err) {
      console.error(err);
    }
  };

  const handleSavePost = async (postId) => {
    try {
      const res = await api.post(`/posts/${postId}/save`);
      alert(res.data.message);
    } catch (err) {
      console.error(err);
    }
  };

  const handleShare = async (postId) => {
    try {
      await api.post(`/posts/${postId}/share`);
      const postUrl = `${window.location.origin}/post/${postId}`;
      navigator.clipboard.writeText(postUrl);
      alert('Post link copied to clipboard!');
      fetchPosts(); // Refresh to update share count
    } catch (err) {
      console.error(err);
    }
  };

  const toggleComments = async (postId) => {
    const isShowing = activeComments[postId];
    setActiveComments(prev => ({ ...prev, [postId]: !isShowing }));
    
    if (!isShowing && !commentsData[postId]) {
      try {
        const res = await api.get(`/posts/${postId}/comments`);
        setCommentsData(prev => ({ ...prev, [postId]: res.data.data }));
      } catch (err) {
        console.error(err);
      }
    }
  };

  const submitComment = async (postId) => {
    const text = newComment[postId];
    if (!text || !text.trim()) return;

    try {
      const res = await api.post(`/posts/${postId}/comment`, { text });
      setCommentsData(prev => ({
        ...prev,
        [postId]: [res.data.data, ...(prev[postId] || [])]
      }));
      setNewComment(prev => ({ ...prev, [postId]: '' }));
      
      // Update comment count
      setPosts(posts.map(post => 
        post.id === postId ? { ...post, commentsCount: post.commentsCount + 1 } : post
      ));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="max-w-7xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 relative">
        <Sidebar />

        <div className="col-span-1 lg:col-span-2 space-y-5">
          
          {/* Create Post Box */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5">
            <div className="flex gap-4">
              <img 
                src={user?.profilePicture !== 'no-photo.jpg' && user?.profilePicture ? user.profilePicture : 'https://ui-avatars.com/api/?name=' + user?.name + '&background=14b8a6&color=fff'} 
                alt="Profile" 
                className="h-12 w-12 rounded-full shadow-sm object-cover"
              />
              <form onSubmit={handlePostSubmit} className="flex-1">
                <textarea 
                  ref={postInputRef}
                  rows="2"
                  placeholder="Share an update, notes, or event..." 
                  className="w-full bg-slate-50 rounded-xl px-4 py-3 text-sm border border-slate-200 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-all resize-none"
                  value={newPost}
                  onChange={(e) => setNewPost(e.target.value)}
                />
                
                {mediaPreview && (
                  <div className="relative mt-2 rounded-xl overflow-hidden bg-slate-100 inline-block">
                    <img src={mediaPreview} alt="Preview" className="h-32 w-auto object-cover" />
                    <button type="button" onClick={() => {setMediaFile(null); setMediaPreview(null);}} className="absolute top-1 right-1 bg-black/50 text-white rounded-full p-1 hover:bg-black/70"><X className="w-4 h-4"/></button>
                  </div>
                )}

                <div className="mt-3 flex justify-between items-center">
                  <div className="flex gap-1 sm:gap-2">
                    <input 
                      type="file" 
                      accept="image/*,video/*" 
                      className="hidden" 
                      ref={fileInputRef} 
                      onChange={handleMediaChange} 
                    />
                    <button 
                      type="button" 
                      onClick={() => fileInputRef.current.click()}
                      className="p-2 sm:px-3 text-slate-500 hover:bg-slate-50 hover:text-emerald-600 rounded-lg transition-colors flex items-center gap-2"
                    >
                      <Image className="w-5 h-5 text-emerald-500" />
                      <span className="text-sm font-medium hidden sm:block">Media</span>
                    </button>
                    <button 
                      type="button" 
                      onClick={() => postInputRef.current?.focus()}
                      className="p-2 sm:px-3 text-slate-500 hover:bg-slate-50 hover:text-blue-600 rounded-lg transition-colors flex items-center gap-2"
                    >
                      <MessageSquare className="w-5 h-5 text-blue-500" />
                      <span className="text-sm font-medium hidden sm:block">Discuss</span>
                    </button>
                  </div>
                  <button 
                    type="submit" 
                    disabled={(!newPost.trim() && !mediaFile) || uploadingMedia}
                    className="bg-primary-600 hover:bg-primary-700 text-white px-5 py-2 rounded-full text-sm font-semibold shadow-sm flex items-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {uploadingMedia ? <><Loader2 className="w-4 h-4 animate-spin"/> Posting</> : <><Send className="w-4 h-4 mr-1" /> Post</>}
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Posts List */}
          {loading ? (
            <div className="flex flex-col space-y-4">
              {[1,2,3].map(i => (
                <div key={i} className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 h-48 animate-pulse"></div>
              ))}
            </div>
          ) : posts.length === 0 ? (
             <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-12 text-center">
               <h3 className="text-xl font-bold text-slate-800 mb-2">No Posts Yet</h3>
             </div>
          ) : (
            posts.map(post => (
              <div key={post.id} className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex gap-3">
                    <img 
                      src={post.user?.profilePicture !== 'no-photo.jpg' && post.user?.profilePicture ? post.user.profilePicture : 'https://ui-avatars.com/api/?name=' + post.user?.name + '&background=e2e8f0'} 
                      alt={post.user?.name} 
                      className="h-12 w-12 rounded-full object-cover shadow-sm cursor-pointer"
                    />
                    <div>
                      <h3 className="text-[15px] font-bold text-slate-900 leading-tight hover:text-primary-600 cursor-pointer">{post.user?.name}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">{post.user?.department} • {post.user?.role}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">{new Date(post.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <button onClick={() => handleSavePost(post.id)} title="Save Post" className="text-slate-400 hover:text-primary-600 p-2 rounded-full hover:bg-slate-50 transition-colors">
                    <Bookmark className="w-5 h-5" />
                  </button>
                </div>
                
                <div className="mt-3 mb-5">
                  <p className="text-slate-800 text-[15px] leading-relaxed whitespace-pre-wrap">{post.content}</p>
                  {post.media && post.media.length > 0 && (
                    <div className="mt-4 rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
                      <img src={post.media[0]} alt="Post media" className="w-full h-auto object-contain max-h-[500px]" />
                    </div>
                  )}
                </div>
                
                <div className="flex justify-between items-center text-slate-500 pt-1 border-t border-slate-100 pt-3 mt-3">
                  <button 
                    onClick={() => handleLike(post.id)}
                    className={`flex-1 flex items-center justify-center gap-2 text-sm font-medium hover:bg-slate-50 py-2 rounded-lg transition-colors ${post.likes.includes(user.id) ? 'text-primary-600' : ''}`}
                  >
                    <Heart className={`w-5 h-5 ${post.likes.includes(user.id) ? 'fill-current' : ''}`} />
                    <span className="hidden sm:block">{post.likes.length} Like</span>
                  </button>
                  <button 
                    onClick={() => toggleComments(post.id)}
                    className={`flex-1 flex items-center justify-center gap-2 text-sm font-medium hover:bg-slate-50 py-2 rounded-lg transition-colors ${activeComments[post.id] ? 'text-blue-600' : ''}`}
                  >
                    <MessageCircle className="w-5 h-5" />
                    <span className="hidden sm:block">{post.commentsCount} Comment</span>
                  </button>
                  <button onClick={() => handleShare(post.id)} className="flex-1 flex items-center justify-center gap-2 text-sm font-medium hover:bg-slate-50 py-2 rounded-lg transition-colors">
                    <Share2 className="w-5 h-5" />
                    <span className="hidden sm:block">{post.shares || 0} Share</span>
                  </button>
                </div>

                {/* Comments Section */}
                {activeComments[post.id] && (
                  <div className="mt-4 pt-4 border-t border-slate-100 space-y-4">
                    <div className="flex gap-3">
                      <img src={user?.profilePicture !== 'no-photo.jpg' && user?.profilePicture ? user.profilePicture : 'https://ui-avatars.com/api/?name=' + user?.name} className="w-8 h-8 rounded-full" alt="Me" />
                      <div className="flex-1 flex gap-2">
                        <input 
                          type="text" 
                          placeholder="Write a comment..." 
                          className="flex-1 bg-slate-50 border border-slate-200 rounded-full px-4 text-sm outline-none focus:border-primary-500"
                          value={newComment[post.id] || ''}
                          onChange={(e) => setNewComment({...newComment, [post.id]: e.target.value})}
                          onKeyDown={(e) => { if(e.key === 'Enter') submitComment(post.id); }}
                        />
                        <button onClick={() => submitComment(post.id)} className="bg-primary-600 text-white rounded-full p-2 hover:bg-primary-700">
                          <Send className="w-4 h-4"/>
                        </button>
                      </div>
                    </div>
                    <div className="space-y-3 pl-2">
                      {commentsData[post.id]?.map(c => (
                        <div key={c._id} className="flex gap-3 text-sm">
                          <img src={c.user?.profilePicture !== 'no-photo.jpg' && c.user?.profilePicture ? c.user.profilePicture : 'https://ui-avatars.com/api/?name=' + c.user?.name} className="w-8 h-8 rounded-full" alt="Avatar" />
                          <div className="bg-slate-50 px-4 py-2 rounded-2xl rounded-tl-none border border-slate-100 flex-1">
                            <span className="font-bold text-slate-800 mr-2">{c.user?.name}</span>
                            <span className="text-slate-600">{c.text}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
        <RightBar />
      </div>
    </div>
  );
};

export default Feed;
