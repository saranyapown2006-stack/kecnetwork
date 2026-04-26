import { useState, useEffect, useContext, useRef } from 'react';
import api from '../utils/api';
import { AuthContext } from '../context/AuthContext';
import { BookOpen, Download, Search, Star, Award, Heart, MessageSquare, X, Filter, UploadCloud, Loader2, Edit, Trash2 } from 'lucide-react';

const Notes = () => {
  const { user } = useContext(AuthContext);
  const [notes, setNotes] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Tabs & Filters
  const [activeTab, setActiveTab] = useState('all'); // 'all', 'trending', 'downloads'
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [semesterFilter, setSemesterFilter] = useState('');

  // Modal State
  const [selectedNote, setSelectedNote] = useState(null);
  const [commentText, setCommentText] = useState('');

  // Upload/Edit State
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadData, setUploadData] = useState({
    title: '',
    subject: '',
    department: '',
    semester: '',
    file: null
  });
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchNotesData();
  }, [activeTab, departmentFilter, semesterFilter]);

  // Debounced search
  useEffect(() => {
    const delay = setTimeout(() => fetchNotesData(), 500);
    return () => clearTimeout(delay);
  }, [search]);

  const fetchNotesData = async () => {
    setLoading(true);
    try {
      // Build query
      let query = `/notes?`;
      if (activeTab === 'trending') query += `sort=trending&`;
      if (activeTab === 'downloads') query += `sort=downloads&`;
      if (departmentFilter) query += `department=${departmentFilter}&`;
      if (semesterFilter) query += `semester=${semesterFilter}&`;
      if (search) query += `search=${search}&`;

      const [notesRes, leaderboardRes] = await Promise.all([
        api.get(query),
        api.get('/notes/leaderboard')
      ]);
      setNotes(notesRes.data.data);
      setLeaderboard(leaderboardRes.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleLike = async (noteId, e) => {
    if(e) e.stopPropagation();
    try {
      await api.post(`/notes/${noteId}/like`);
      // Update local state for immediate feedback
      setNotes(notes.map(n => {
        if (n._id === noteId) {
          const isLiked = n.likes.includes(user.id);
          return {
            ...n,
            likes: isLiked ? n.likes.filter(id => id !== user.id) : [...n.likes, user.id]
          };
        }
        return n;
      }));
      if (selectedNote?._id === noteId) {
        const isLiked = selectedNote.likes.includes(user.id);
        setSelectedNote({
          ...selectedNote,
          likes: isLiked ? selectedNote.likes.filter(id => id !== user.id) : [...selectedNote.likes, user.id]
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDownload = async (note, e) => {
    if(e) e.stopPropagation();
    try {
      await api.post(`/notes/${note._id}/download`);
      window.open(note.fileUrl, '_blank');
      setNotes(notes.map(n => n._id === note._id ? { ...n, downloads: n.downloads + 1 } : n));
      if (selectedNote?._id === note._id) {
        setSelectedNote({ ...selectedNote, downloads: selectedNote.downloads + 1 });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim() || !selectedNote) return;
    try {
      const res = await api.post(`/notes/${selectedNote._id}/comment`, { text: commentText });
      setSelectedNote(res.data.data); 
      setNotes(notes.map(n => n._id === selectedNote._id ? res.data.data : n));
      setCommentText('');
    } catch (err) {
      console.error(err);
    }
  };

  const openUploadModal = () => {
    setIsEditing(false);
    setEditingNoteId(null);
    setUploadData({ title: '', subject: '', department: '', semester: '', file: null });
    setShowUploadModal(true);
  };

  const openEditModal = (note, e) => {
    e.stopPropagation();
    setIsEditing(true);
    setEditingNoteId(note._id);
    setUploadData({
      title: note.title,
      subject: note.subject,
      department: note.department,
      semester: note.semester,
      file: null // Only require file if they want to update it
    });
    setShowUploadModal(true);
  };

  const handleDeleteNote = async (noteId, e) => {
    e.stopPropagation();
    if(!window.confirm("Are you sure you want to delete this note?")) return;
    try {
      await api.delete(`/notes/${noteId}`);
      alert("Note deleted successfully!");
      fetchNotesData();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete note");
    }
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!uploadData.title || !uploadData.subject || !uploadData.department || !uploadData.semester) {
      return alert("Please fill all required fields");
    }
    if (!isEditing && !uploadData.file) {
      return alert("Please select a file to upload");
    }

    try {
      setUploading(true);
      let fileUrl = undefined;

      // 1. Upload new file to Cloudinary if provided
      if (uploadData.file) {
        const formData = new FormData();
        formData.append('file', uploadData.file);
        const uploadRes = await api.post('/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        fileUrl = uploadRes.data.fileUrl;
      }

      const notePayload = {
        title: uploadData.title,
        subject: uploadData.subject,
        department: uploadData.department,
        semester: uploadData.semester
      };
      if (fileUrl) notePayload.fileUrl = fileUrl;

      // 2. Save/Update note in DB
      if (isEditing) {
        await api.put(`/notes/${editingNoteId}`, notePayload);
        alert("Note updated successfully!");
      } else {
        await api.post('/notes', notePayload);
        alert("Notes uploaded successfully!");
      }

      setShowUploadModal(false);
      fetchNotesData(); // Refresh list

    } catch (err) {
      console.error(err);
      alert("Failed to process notes");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto flex flex-col lg:flex-row gap-6">
      
      {/* Left Sidebar - Filters */}
      <div className="w-full lg:w-64 space-y-6">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 sticky top-24">
          <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
            <Filter className="w-4 h-4" /> Filter Notes
          </h3>
          
          <div className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Department</label>
              <select 
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 text-slate-700 text-sm rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="">All Departments</option>
                <option value="CSE">CSE</option>
                <option value="IT">IT</option>
                <option value="MECH">Mechanical</option>
                <option value="CIVIL">Civil</option>
                <option value="ECE">ECE</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Semester</label>
              <select 
                value={semesterFilter}
                onChange={(e) => setSemesterFilter(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 text-slate-700 text-sm rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="">All Semesters</option>
                {[1,2,3,4,5,6,7,8].map(sem => (
                  <option key={sem} value={sem}>Semester {sem}</option>
                ))}
              </select>
            </div>
            
            <button 
              onClick={() => {setDepartmentFilter(''); setSemesterFilter(''); setSearch(''); setActiveTab('all')}}
              className="w-full bg-slate-100 hover:bg-slate-200 text-slate-600 py-2 rounded-lg text-sm font-medium transition-colors"
            >
              Clear Filters
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 space-y-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col sm:flex-row gap-4 justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-6 h-6 text-primary-600" /> Study Materials
            </h1>
            <p className="text-sm text-slate-500 mt-1">Access notes, question banks, and assignments.</p>
          </div>
          <button onClick={openUploadModal} className="bg-primary-600 hover:bg-primary-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors shadow-sm flex items-center gap-2">
            <UploadCloud className="w-4 h-4"/> Upload Notes
          </button>
        </div>

        {/* Tabs & Search */}
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white p-2 rounded-xl shadow-sm border border-slate-200">
          <div className="flex w-full sm:w-auto overflow-x-auto">
            <button 
              onClick={() => setActiveTab('all')}
              className={`px-5 py-2 text-sm font-medium rounded-lg whitespace-nowrap transition-colors ${activeTab === 'all' ? 'bg-primary-50 text-primary-700' : 'text-slate-600 hover:bg-slate-50'}`}
            >
              Recent Notes
            </button>
            <button 
              onClick={() => setActiveTab('trending')}
              className={`px-5 py-2 text-sm font-medium rounded-lg whitespace-nowrap transition-colors flex items-center gap-2 ${activeTab === 'trending' ? 'bg-rose-50 text-rose-600' : 'text-slate-600 hover:bg-slate-50'}`}
            >
              <Heart className="w-4 h-4" /> Trending
            </button>
            <button 
              onClick={() => setActiveTab('downloads')}
              className={`px-5 py-2 text-sm font-medium rounded-lg whitespace-nowrap transition-colors flex items-center gap-2 ${activeTab === 'downloads' ? 'bg-blue-50 text-blue-600' : 'text-slate-600 hover:bg-slate-50'}`}
            >
              <Download className="w-4 h-4" /> Most Downloaded
            </button>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
            <input 
              type="text" 
              placeholder="Search subjects..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 text-slate-700 text-sm rounded-lg pl-9 pr-4 py-2 focus:ring-2 focus:ring-primary-500 outline-none" 
            />
          </div>
        </div>

        {/* Notes Grid */}
        {loading ? (
          <div className="text-center py-10">Loading notes...</div>
        ) : notes.length === 0 ? (
          <div className="bg-white p-10 rounded-2xl shadow-sm border border-slate-200 text-center">
            <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h2 className="text-lg font-bold text-slate-800">No notes found</h2>
            <p className="text-sm text-slate-500">Try adjusting your filters or upload a new note!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-2 gap-4">
            {notes.map((note) => {
              const isLiked = note.likes?.includes(user?.id);
              const isOwnerOrAdmin = user?.id === note.uploadedBy?._id || user?.role === 'Admin';
              
              return (
                <div 
                  key={note._id} 
                  onClick={() => setSelectedNote(note)}
                  className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 hover:border-primary-300 hover:shadow-md transition-all flex flex-col cursor-pointer relative"
                >
                  {isOwnerOrAdmin && (
                    <div className="absolute top-4 right-4 flex gap-1 z-10">
                      <button onClick={(e) => openEditModal(note, e)} className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"><Edit className="w-4 h-4" /></button>
                      <button onClick={(e) => handleDeleteNote(note._id, e)} className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  )}

                  <div className="flex justify-between items-start mb-3">
                    <h3 className="text-lg font-bold text-slate-900 leading-tight pr-14">{note.title}</h3>
                  </div>
                  
                  <div className="flex gap-2 mb-4">
                    <span className="text-xs font-bold bg-slate-100 text-slate-600 px-2 py-1 rounded uppercase tracking-wider shrink-0">{note.department}</span>
                    <span className="text-xs font-medium bg-primary-50 text-primary-700 px-2 py-1 rounded-md">{note.subject}</span>
                    <span className="text-xs font-medium bg-slate-100 text-slate-600 px-2 py-1 rounded-md">Sem {note.semester}</span>
                  </div>
                  
                  <div className="mt-auto pt-4 border-t border-slate-100 flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <img src={'https://ui-avatars.com/api/?name=' + note.uploadedBy?.name + '&background=f1f5f9'} alt="" className="w-8 h-8 rounded-full" />
                      <div>
                        <span className="block text-xs font-bold text-slate-700 leading-none">{note.uploadedBy?.name}</span>
                        <span className="block text-[10px] text-slate-400 mt-1">{new Date(note.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <button 
                        onClick={(e) => handleLike(note._id, e)}
                        className={`flex items-center gap-1 text-xs font-bold transition-colors ${isLiked ? 'text-rose-600' : 'text-slate-400 hover:text-rose-500'}`}
                      >
                        <Heart className="w-4 h-4" fill={isLiked ? "currentColor" : "none"} /> {note.likes?.length || 0}
                      </button>
                      <div className="flex items-center gap-1 text-xs font-bold text-slate-400">
                        <MessageSquare className="w-4 h-4" /> {note.comments?.length || 0}
                      </div>
                      <button 
                        onClick={(e) => handleDownload(note, e)}
                        className="flex items-center gap-1 text-xs font-bold text-primary-600 bg-primary-50 hover:bg-primary-100 px-3 py-1.5 rounded-lg transition-colors ml-2"
                      >
                        <Download className="w-3 h-3" /> {note.downloads}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Right Sidebar - Leaderboard */}
      <div className="w-full lg:w-80 space-y-6">
        <div className="bg-gradient-to-b from-slate-900 to-slate-800 rounded-2xl shadow-xl p-6 text-white sticky top-24">
          <h3 className="font-bold text-lg mb-6 flex items-center gap-2">
            <Award className="w-6 h-6 text-amber-400" /> Top Contributors
          </h3>
          
          <div className="space-y-5">
            {leaderboard.length === 0 ? (
              <p className="text-sm text-slate-400">No contributors yet.</p>
            ) : (
              leaderboard.map((u, index) => (
                <div key={u.user} className="flex items-center gap-3 relative">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${index === 0 ? 'bg-amber-400 text-amber-900 shadow-[0_0_15px_rgba(251,191,36,0.5)]' : index === 1 ? 'bg-slate-300 text-slate-800' : index === 2 ? 'bg-orange-400 text-orange-950' : 'bg-slate-700 text-slate-300'}`}>
                    {index + 1}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-white truncate">{u.name}</p>
                    <p className="text-[11px] text-amber-400 font-medium tracking-wide mt-0.5">{u.stars}</p>
                    <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-1">
                      <span>{u.totalNotes} Uploads</span>
                      <span>•</span>
                      <span>{u.totalLikes} Likes</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Upload/Edit Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[70] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="text-lg font-bold text-slate-900">{isEditing ? 'Edit Note' : 'Upload Notes'}</h2>
              <button onClick={() => setShowUploadModal(false)} className="text-slate-400 hover:text-slate-600 bg-white rounded-full p-1 shadow-sm"><X className="w-5 h-5"/></button>
            </div>
            <form onSubmit={handleUploadSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
                <input type="text" value={uploadData.title} onChange={e=>setUploadData({...uploadData, title: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:border-primary-500 focus:ring-1 focus:ring-primary-500" placeholder="e.g. Data Structures Unit 1" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Subject</label>
                <input type="text" value={uploadData.subject} onChange={e=>setUploadData({...uploadData, subject: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:border-primary-500 focus:ring-1 focus:ring-primary-500" placeholder="e.g. Computer Networks" required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Department</label>
                  <select value={uploadData.department} onChange={e=>setUploadData({...uploadData, department: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:border-primary-500 focus:ring-1 focus:ring-primary-500" required>
                    <option value="">Select</option>
                    <option value="CSE">CSE</option>
                    <option value="IT">IT</option>
                    <option value="ECE">ECE</option>
                    <option value="MECH">MECH</option>
                    <option value="CIVIL">CIVIL</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Semester</label>
                  <select value={uploadData.semester} onChange={e=>setUploadData({...uploadData, semester: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:border-primary-500 focus:ring-1 focus:ring-primary-500" required>
                    <option value="">Select</option>
                    {[1,2,3,4,5,6,7,8].map(s=><option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">{isEditing ? 'New File (Leave empty to keep current)' : 'File (PDF/DOC)'}</label>
                <input type="file" ref={fileInputRef} onChange={e=>setUploadData({...uploadData, file: e.target.files[0]})} accept=".pdf,.doc,.docx" className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100" />
              </div>
              <div className="pt-4">
                <button type="submit" disabled={uploading} className="w-full bg-primary-600 hover:bg-primary-700 disabled:opacity-50 text-white font-bold py-2.5 rounded-xl text-sm transition-colors flex justify-center items-center gap-2">
                  {uploading ? <><Loader2 className="w-4 h-4 animate-spin"/> {isEditing ? 'Updating...' : 'Uploading...'}</> : (isEditing ? 'Update Note' : 'Upload Note')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Note Detail Modal */}
      {selectedNote && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
            
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-start bg-slate-50">
              <div className="pr-8">
                <h2 className="text-2xl font-bold text-slate-900 leading-tight mb-2">{selectedNote.title}</h2>
                <div className="flex flex-wrap gap-2 mb-1">
                  <span className="text-xs font-bold bg-primary-100 text-primary-700 px-2 py-1 rounded uppercase">{selectedNote.department}</span>
                  <span className="text-xs font-bold bg-slate-200 text-slate-700 px-2 py-1 rounded">{selectedNote.subject}</span>
                  <span className="text-xs font-bold bg-slate-200 text-slate-700 px-2 py-1 rounded">Sem {selectedNote.semester}</span>
                </div>
              </div>
              <button onClick={() => setSelectedNote(null)} className="text-slate-400 hover:text-slate-600 bg-white rounded-full p-1 shadow-sm transition-colors absolute top-4 right-4">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 flex flex-col md:flex-row gap-8">
              
              <div className="w-full md:w-1/3 space-y-6">
                
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-center">
                  <img src={'https://ui-avatars.com/api/?name=' + selectedNote.uploadedBy?.name + '&background=e2e8f0'} alt="" className="w-16 h-16 rounded-full mx-auto mb-2" />
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Uploaded By</p>
                  <p className="text-sm font-bold text-slate-900">{selectedNote.uploadedBy?.name}</p>
                  <p className="text-[10px] text-slate-500 mt-1">{new Date(selectedNote.createdAt).toLocaleDateString()}</p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-rose-50 text-rose-700 p-3 rounded-xl text-center">
                    <Heart className="w-5 h-5 mx-auto mb-1" fill={selectedNote.likes.includes(user?.id) ? "currentColor" : "none"} />
                    <p className="text-lg font-bold">{selectedNote.likes.length}</p>
                    <p className="text-[10px] uppercase font-bold tracking-wider opacity-80">Likes</p>
                  </div>
                  <div className="bg-blue-50 text-blue-700 p-3 rounded-xl text-center">
                    <Download className="w-5 h-5 mx-auto mb-1" />
                    <p className="text-lg font-bold">{selectedNote.downloads}</p>
                    <p className="text-[10px] uppercase font-bold tracking-wider opacity-80">Downloads</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <button 
                    onClick={() => handleDownload(selectedNote)}
                    className="w-full bg-primary-600 hover:bg-primary-700 text-white py-3 rounded-xl text-sm font-bold shadow-sm transition-colors flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4" /> Download PDF
                  </button>
                  <button 
                    onClick={() => handleLike(selectedNote._id)}
                    className={`w-full py-3 rounded-xl text-sm font-bold border-2 transition-colors flex items-center justify-center gap-2 ${selectedNote.likes.includes(user?.id) ? 'bg-rose-50 border-rose-200 text-rose-600' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                  >
                    <Heart className="w-4 h-4" fill={selectedNote.likes.includes(user?.id) ? "currentColor" : "none"} /> 
                    {selectedNote.likes.includes(user?.id) ? 'Liked' : 'Like Note'}
                  </button>
                </div>
              </div>

              <div className="w-full md:w-2/3 flex flex-col h-[400px]">
                <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                  <MessageSquare className="w-5 h-5" /> Discussion ({selectedNote.comments?.length || 0})
                </h3>
                
                <div className="flex-1 overflow-y-auto space-y-4 pr-2 mb-4">
                  {selectedNote.comments?.length === 0 ? (
                    <div className="text-center py-10 bg-slate-50 rounded-xl border border-slate-100">
                      <p className="text-sm text-slate-500">No comments yet. Be the first to start the discussion!</p>
                    </div>
                  ) : (
                    selectedNote.comments?.map((comment, i) => (
                      <div key={i} className="flex gap-3 bg-white p-3 rounded-xl border border-slate-100 shadow-sm">
                        <img src={'https://ui-avatars.com/api/?name=' + comment.user?.name + '&background=f1f5f9'} alt="" className="w-8 h-8 rounded-full shrink-0" />
                        <div>
                          <div className="flex items-baseline gap-2">
                            <span className="text-sm font-bold text-slate-900">{comment.user?.name}</span>
                            <span className="text-[10px] text-slate-400">{new Date(comment.date).toLocaleDateString()}</span>
                          </div>
                          <p className="text-sm text-slate-700 mt-1">{comment.text}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={handleAddComment} className="mt-auto relative">
                  <input 
                    type="text" 
                    placeholder="Ask a question or leave a comment..." 
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-4 pr-24 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                  <button 
                    type="submit"
                    disabled={!commentText.trim()}
                    className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-primary-600 hover:bg-primary-700 disabled:bg-slate-300 text-white px-4 py-1.5 rounded-lg text-xs font-bold transition-colors"
                  >
                    Post
                  </button>
                </form>
              </div>

            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Notes;
