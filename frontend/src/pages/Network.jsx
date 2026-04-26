import { useState, useEffect, useContext } from 'react';
import api from '../utils/api';
import { AuthContext } from '../context/AuthContext';
import { Users, Search, MapPin, Briefcase, UserPlus, Check, X, UserCheck } from 'lucide-react';

const Network = () => {
  const { user, refreshUser } = useContext(AuthContext);
  const [alumni, setAlumni] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('users'); // alumni, users, requests
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  useEffect(() => {
    const delay = setTimeout(() => {
      fetchData();
    }, 500);
    return () => clearTimeout(delay);
  }, [search]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'alumni') {
        const res = await api.get(`/users/alumni?search=${search}`);
        setAlumni(res.data.data);
      } else {
        const res = await api.get(`/users?search=${search}`);
        setAllUsers(res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleFollowRequest = async (userId) => {
    try {
      await api.post(`/users/${userId}/follow-request`);
      await refreshUser();
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Error sending request');
    }
  };

  const handleAcceptRequest = async (userId) => {
    try {
      await api.post(`/users/${userId}/accept-request`);
      await refreshUser();
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleRejectRequest = async (userId) => {
    try {
      await api.post(`/users/${userId}/reject-request`);
      await refreshUser();
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleUnfollow = async (userId) => {
    try {
      await api.post(`/users/${userId}/follow`); // Our backend toggleFollow acts as unfollow if already following
      await refreshUser();
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const renderUserCard = (person) => {
    // We check arrays using IDs
    const personId = person.id || person._id;
    const myId = user?.id || user?._id;

    const isFollowing = user?.following?.some(id => id === personId || id._id === personId);
    
    // Check if the OTHER person has requested us (so we can accept)
    const isRequestingMe = user?.friendRequests?.some(req => req === personId || req._id === personId);
    
    // Check if WE have requested the other person
    const hasRequested = person.friendRequests?.some(req => req === myId || req._id === myId);

    return (
      <div key={personId} className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col hover:shadow-md transition-shadow">
        <div className="h-20 bg-slate-800"></div>
        <div className="px-5 pb-5 flex-1 flex flex-col">
          <div className="relative flex justify-center -mt-10 mb-3">
            <img 
              src={person.profilePicture && person.profilePicture !== 'no-photo.jpg' ? person.profilePicture : 'https://ui-avatars.com/api/?name=' + person.name + '&background=f1f5f9'} 
              alt={person.name} 
              className="h-20 w-20 rounded-full border-4 border-white object-cover bg-white shadow-sm"
            />
          </div>
          <div className="text-center flex-1">
            <h3 className="text-lg font-bold text-slate-900 leading-tight">{person.name}</h3>
            <p className="text-xs text-primary-600 font-medium mt-1">{person.department} • {person.role}</p>
            
            {(person.company || person.jobRole) && (
              <div className="mt-3 flex flex-col items-center gap-1 text-xs text-slate-600">
                {person.jobRole && <span className="flex items-center gap-1"><Briefcase className="w-3 h-3" /> {person.jobRole}</span>}
                {person.company && <span className="flex items-center gap-1 font-medium">@ {person.company}</span>}
              </div>
            )}
          </div>
          
          <div className="mt-5">
            {isRequestingMe && activeTab === 'requests' ? (
              <div className="flex gap-2">
                <button onClick={() => handleAcceptRequest(personId)} className="flex-1 bg-primary-600 text-white hover:bg-primary-700 py-1.5 rounded-full text-sm font-bold flex items-center justify-center gap-1 transition-colors">
                  <Check className="w-4 h-4"/> Accept
                </button>
                <button onClick={() => handleRejectRequest(personId)} className="flex-1 bg-slate-100 text-slate-600 hover:bg-slate-200 py-1.5 rounded-full text-sm font-bold flex items-center justify-center gap-1 transition-colors">
                  <X className="w-4 h-4"/> Reject
                </button>
              </div>
            ) : isFollowing ? (
              <button onClick={() => handleUnfollow(personId)} className="w-full border-2 border-slate-200 text-slate-600 hover:bg-slate-50 py-1.5 rounded-full text-sm font-bold flex items-center justify-center gap-1 transition-colors">
                <UserCheck className="w-4 h-4"/> Following
              </button>
            ) : hasRequested ? (
              <button disabled className="w-full border-2 border-slate-200 text-slate-400 py-1.5 rounded-full text-sm font-bold flex items-center justify-center gap-1 cursor-not-allowed">
                Requested
              </button>
            ) : (
              <button onClick={() => handleFollowRequest(personId)} className="w-full border-2 border-primary-600 text-primary-600 hover:bg-primary-50 py-1.5 rounded-full text-sm font-bold flex items-center justify-center gap-1 transition-colors">
                <UserPlus className="w-4 h-4"/> Connect
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  const displayUsers = activeTab === 'alumni' ? alumni : 
                       activeTab === 'requests' ? allUsers.filter(u => user?.friendRequests?.some(req => req === u.id || req._id === u.id)) : 
                       allUsers.filter(u => !user?.friendRequests?.some(req => req === u.id || req._id === u.id));

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-6 h-6 text-primary-600" /> My Network
          </h1>
        </div>
        
        <div className="flex border-b border-slate-200 mb-6">
          <button onClick={() => setActiveTab('users')} className={`pb-3 px-4 text-sm font-medium border-b-2 transition-colors ${activeTab === 'users' ? 'border-primary-600 text-primary-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
            Discover People
          </button>
          <button onClick={() => setActiveTab('alumni')} className={`pb-3 px-4 text-sm font-medium border-b-2 transition-colors ${activeTab === 'alumni' ? 'border-primary-600 text-primary-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
            Alumni Directory
          </button>
          <button onClick={() => setActiveTab('requests')} className={`pb-3 px-4 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${activeTab === 'requests' ? 'border-primary-600 text-primary-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
            Requests 
            {user?.friendRequests?.length > 0 && (
              <span className="bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full">{user.friendRequests.length}</span>
            )}
          </button>
        </div>

        <div className="flex gap-3 overflow-x-auto pb-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
            <input 
              type="text" 
              placeholder="Search by name or department..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 text-slate-700 text-sm rounded-lg pl-9 pr-4 py-2 focus:ring-primary-500 focus:border-primary-500 outline-none" 
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-10 text-slate-500 font-medium">Loading network...</div>
      ) : displayUsers.length === 0 ? (
        <div className="bg-white p-16 rounded-2xl shadow-sm border border-slate-200 text-center">
          <Users className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-slate-800">No users found</h2>
          <p className="text-sm text-slate-500 max-w-sm mx-auto mt-2">Try adjusting your search criteria or checking back later.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {displayUsers.map(renderUserCard)}
        </div>
      )}
    </div>
  );
};

export default Network;
