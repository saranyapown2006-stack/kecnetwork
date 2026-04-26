import { useState, useEffect, useContext } from 'react';
import api from '../utils/api';
import { AuthContext } from '../context/AuthContext';
import { Calendar, MapPin, Users, Plus, Edit, Trash2, Tag, Search, Filter, X, Loader2 } from 'lucide-react';

const Events = () => {
  const { user } = useContext(AuthContext);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('upcoming');
  const [showForm, setShowForm] = useState(false);
  const [creating, setCreating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingEventId, setEditingEventId] = useState(null);
  
  // Filters
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  // Event Form State
  const [eventData, setEventData] = useState({
    title: '',
    description: '',
    date: '',
    time: '',
    location: '',
    capacity: 100,
    eventType: 'Workshop',
    department: 'CSE'
  });

  useEffect(() => {
    fetchEvents();
  }, [activeTab, departmentFilter, typeFilter]);

  // Debounced Search
  useEffect(() => {
    const delay = setTimeout(() => fetchEvents(), 500);
    return () => clearTimeout(delay);
  }, [search]);

  const fetchEvents = async () => {
    setLoading(true);
    try {
      if (activeTab === 'registered' && user?.role === 'Student') {
        const res = await api.get('/events/my-registrations');
        setEvents(res.data.data);
      } else {
        let url = `/events?status=upcoming`;
        if (departmentFilter) url += `&department=${departmentFilter}`;
        if (typeFilter) url += `&eventType=${typeFilter}`;
        if (search) url += `&search=${search}`;

        const res = await api.get(url);
        let fetchedEvents = res.data.data;

        if (activeTab === 'popular') {
          fetchedEvents = fetchedEvents.sort((a, b) => b.registeredUsers.length - a.registeredUsers.length);
        }

        setEvents(fetchedEvents);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (eventId) => {
    try {
      await api.post(`/events/${eventId}/register`);
      alert("Successfully registered!");
      fetchEvents();
    } catch (err) {
      alert(err.response?.data?.message || "Registration failed");
    }
  };

  const handleDelete = async (eventId) => {
    if (!window.confirm("Are you sure you want to delete this event?")) return;
    try {
      await api.delete(`/events/${eventId}`);
      fetchEvents();
    } catch (err) {
      alert(err.response?.data?.message || "Delete failed");
    }
  };

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      if (isEditing) {
        await api.put(`/events/${editingEventId}`, eventData);
        alert('Event updated successfully!');
      } else {
        await api.post('/events', eventData);
        alert('Event created successfully!');
      }
      setShowForm(false);
      setEventData({
        title: '', description: '', date: '', time: '', location: '', capacity: 100, eventType: 'Workshop', department: 'All'
      });
      fetchEvents();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to process event');
    } finally {
      setCreating(false);
    }
  };

  const openEditModal = (event) => {
    setIsEditing(true);
    setEditingEventId(event._id);
    
    // Format date for input type="date" (YYYY-MM-DD)
    let formattedDate = '';
    if (event.date) {
      const d = new Date(event.date);
      formattedDate = d.toISOString().split('T')[0];
    }

    setEventData({
      title: event.title || '',
      description: event.description || '',
      date: formattedDate,
      time: event.time || '',
      location: event.location || '',
      capacity: event.capacity || 100,
      eventType: event.eventType || 'Workshop',
      department: event.department || 'All'
    });
    setShowForm(true);
  };

  const openCreateModal = () => {
    setIsEditing(false);
    setEditingEventId(null);
    setEventData({
      title: '', description: '', date: '', time: '', location: '', capacity: 100, eventType: 'Workshop', department: 'All'
    });
    setShowForm(true);
  };

  return (
    <div className="max-w-7xl mx-auto flex flex-col lg:flex-row gap-6 relative">
      
      {/* Main Content */}
      <div className="flex-1 space-y-6">
        
        {/* Header */}
        <div className="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Campus Events</h1>
            <p className="text-sm text-slate-500 mt-1">Discover symposiums, workshops, and cultural fests.</p>
          </div>
          {user?.role === 'Admin' && (
            <button 
              onClick={openCreateModal}
              className="bg-primary-600 hover:bg-primary-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors shadow-sm"
            >
              <Plus className="w-5 h-5" />
              Create Event
            </button>
          )}
        </div>

        {/* Tabs & Search */}
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white p-2 rounded-xl shadow-sm border border-slate-200">
          <div className="flex w-full sm:w-auto overflow-x-auto">
            <button 
              onClick={() => setActiveTab('upcoming')}
              className={`px-5 py-2 text-sm font-medium rounded-lg whitespace-nowrap transition-colors ${activeTab === 'upcoming' ? 'bg-primary-50 text-primary-700' : 'text-slate-600 hover:bg-slate-50'}`}
            >
              Upcoming
            </button>
            <button 
              onClick={() => setActiveTab('popular')}
              className={`px-5 py-2 text-sm font-medium rounded-lg whitespace-nowrap transition-colors ${activeTab === 'popular' ? 'bg-primary-50 text-primary-700' : 'text-slate-600 hover:bg-slate-50'}`}
            >
              Popular
            </button>
            {user?.role === 'Student' && (
              <button 
                onClick={() => setActiveTab('registered')}
                className={`px-5 py-2 text-sm font-medium rounded-lg whitespace-nowrap transition-colors ${activeTab === 'registered' ? 'bg-primary-50 text-primary-700' : 'text-slate-600 hover:bg-slate-50'}`}
              >
                My Registrations
              </button>
            )}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
            <input 
              type="text" 
              placeholder="Search events..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 text-slate-700 text-sm rounded-lg pl-9 pr-4 py-2 focus:ring-2 focus:ring-primary-500 outline-none" 
            />
          </div>
        </div>

        {/* Event Grid */}
        {loading ? (
          <div className="text-center py-20 text-slate-500">Loading events...</div>
        ) : events.length === 0 ? (
          <div className="bg-white p-16 rounded-2xl shadow-sm border border-slate-200 text-center">
            <Calendar className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-slate-800">No events found</h2>
            <p className="text-sm text-slate-500 max-w-sm mx-auto mt-2">There are currently no events matching your criteria. Please check back later.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {events.map((event) => {
              const isFull = event.registeredUsers.length >= event.capacity;
              const isRegistered = event.registeredUsers.includes(user?.id);

              return (
                <div key={event._id} className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col hover:shadow-md transition-shadow relative">
                  
                  {/* Admin Controls */}
                  {user?.role === 'Admin' && (
                    <div className="absolute top-4 right-4 flex gap-2 z-10">
                      <button onClick={() => openEditModal(event)} className="bg-white/90 backdrop-blur-sm p-1.5 rounded shadow-sm text-slate-700 hover:text-blue-600"><Edit className="w-4 h-4" /></button>
                      <button onClick={() => handleDelete(event._id)} className="bg-white/90 backdrop-blur-sm p-1.5 rounded shadow-sm text-slate-700 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  )}

                  <div className="h-32 bg-slate-800 relative">
                    <div className="absolute top-4 left-4 bg-white/95 backdrop-blur-sm px-3 py-1.5 rounded text-sm font-bold text-slate-900 shadow-sm">
                      {new Date(event.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </div>
                    <div className="absolute bottom-4 left-4 bg-primary-600 text-white px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-wider shadow-sm">
                      {event.eventType}
                    </div>
                  </div>
                  
                  <div className="p-6 flex-1 flex flex-col">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="text-xl font-bold text-slate-900 leading-tight">{event.title}</h3>
                    </div>
                    
                    <p className="text-sm text-slate-500 line-clamp-2 mb-5 flex-1">{event.description}</p>
                    
                    <div className="space-y-3 mt-auto bg-slate-50 p-4 rounded-xl border border-slate-100 mb-5">
                      <div className="flex items-center gap-3 text-sm text-slate-700 font-medium">
                        <MapPin className="w-4 h-4 text-slate-400" />
                        {event.location}
                      </div>
                      <div className="flex items-center gap-3 text-sm text-slate-700 font-medium">
                        <Users className="w-4 h-4 text-slate-400" />
                        {event.registeredUsers?.length || 0} / {event.capacity} Registered
                        {isFull && !isRegistered && <span className="ml-auto text-xs font-bold text-red-500 bg-red-50 px-2 py-0.5 rounded">FULL</span>}
                      </div>
                      <div className="flex items-center gap-3 text-sm text-slate-700 font-medium">
                        <Tag className="w-4 h-4 text-slate-400" />
                        {event.department}
                      </div>
                    </div>

                    {/* Registration Logic */}
                    {user?.role === 'Student' ? (
                      isRegistered ? (
                        <button disabled className="w-full bg-emerald-100 text-emerald-700 py-2.5 rounded-xl text-sm font-bold border border-emerald-200">
                          ✓ You are registered
                        </button>
                      ) : isFull ? (
                        <button disabled className="w-full bg-slate-100 text-slate-400 py-2.5 rounded-xl text-sm font-bold cursor-not-allowed">
                          Registration Closed (Full)
                        </button>
                      ) : (
                        <button 
                          onClick={() => handleRegister(event._id)}
                          className="w-full bg-slate-900 hover:bg-slate-800 text-white py-2.5 rounded-xl text-sm font-bold transition-colors shadow-sm"
                        >
                          Register Now
                        </button>
                      )
                    ) : (
                      <button disabled className="w-full bg-slate-50 text-slate-400 py-2.5 rounded-xl text-sm font-bold border border-slate-100">
                        View Only (Students Can Register)
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Right Sidebar - Filters */}
      <div className="w-full lg:w-72 space-y-6">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 sticky top-24">
          <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
            <Filter className="w-4 h-4" /> Filters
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
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Event Type</label>
              <select 
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 text-slate-700 text-sm rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="">All Types</option>
                <option value="Workshop">Workshop</option>
                <option value="Seminar">Seminar</option>
                <option value="Technical">Technical Fest</option>
                <option value="Cultural">Cultural</option>
                <option value="Sports">Sports</option>
              </select>
            </div>
            
            <button 
              onClick={() => {setDepartmentFilter(''); setTypeFilter(''); setSearch('');}}
              className="w-full bg-slate-100 hover:bg-slate-200 text-slate-600 py-2 rounded-lg text-sm font-medium transition-colors"
            >
              Clear Filters
            </button>
          </div>
        </div>
      </div>

      {/* Admin Event Creation Modal */}
      {showForm && user?.role === 'Admin' && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="text-lg font-bold text-slate-900">{isEditing ? 'Edit Event' : 'Create New Event'}</h2>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600 bg-white rounded-full p-1 shadow-sm"><X className="w-5 h-5"/></button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6">
              <form id="createEventForm" onSubmit={handleCreateEvent} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Event Title</label>
                  <input type="text" value={eventData.title} onChange={e => setEventData({...eventData, title: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:border-primary-500 focus:ring-1 focus:ring-primary-500" required />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                  <textarea rows="3" value={eventData.description} onChange={e => setEventData({...eventData, description: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:border-primary-500 focus:ring-1 focus:ring-primary-500 resize-none" required />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Date</label>
                    <input type="date" value={eventData.date} onChange={e => setEventData({...eventData, date: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:border-primary-500 focus:ring-1 focus:ring-primary-500" required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Time</label>
                    <input type="time" value={eventData.time} onChange={e => setEventData({...eventData, time: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:border-primary-500 focus:ring-1 focus:ring-primary-500" required />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Location</label>
                    <input type="text" value={eventData.location} onChange={e => setEventData({...eventData, location: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:border-primary-500 focus:ring-1 focus:ring-primary-500" placeholder="e.g. Main Auditorium" required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Capacity</label>
                    <input type="number" value={eventData.capacity} onChange={e => setEventData({...eventData, capacity: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:border-primary-500 focus:ring-1 focus:ring-primary-500" min="1" required />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Event Type</label>
                    <select value={eventData.eventType} onChange={e => setEventData({...eventData, eventType: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:border-primary-500 focus:ring-1 focus:ring-primary-500" required>
                      <option value="Workshop">Workshop</option>
                      <option value="Seminar">Seminar</option>
                      <option value="Technical">Technical</option>
                      <option value="Cultural">Cultural</option>
                      <option value="Sports">Sports</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Department</label>
                    <select value={eventData.department} onChange={e => setEventData({...eventData, department: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:border-primary-500 focus:ring-1 focus:ring-primary-500" required>
                      <option value="All">All Departments</option>
                      <option value="CSE">CSE</option>
                      <option value="IT">IT</option>
                      <option value="ECE">ECE</option>
                      <option value="MECH">MECH</option>
                      <option value="CIVIL">CIVIL</option>
                    </select>
                  </div>
                </div>
              </form>
            </div>
            
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-200 rounded-lg transition-colors">Cancel</button>
              <button type="submit" form="createEventForm" disabled={creating} className="px-5 py-2 text-sm font-bold text-white bg-primary-600 hover:bg-primary-700 rounded-lg shadow-sm flex items-center gap-2 transition-colors disabled:opacity-50">
                {creating ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving</> : (isEditing ? 'Update Event' : 'Create Event')}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Events;
