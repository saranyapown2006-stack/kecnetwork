import { useState, useEffect } from 'react';
import { UserPlus, Calendar, ExternalLink } from 'lucide-react';
import api from '../utils/api';
import { Link } from 'react-router-dom';

const RightBar = () => {
  const [alumni, setAlumni] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRightBarData = async () => {
      try {
        const [alumniRes, eventsRes] = await Promise.all([
          api.get('/users/alumni'),
          api.get('/events')
        ]);
        
        // Take top 3 alumni
        setAlumni(alumniRes.data.data.slice(0, 3));
        // Take top 2 upcoming events
        setEvents(eventsRes.data.data.filter(e => e.status === 'upcoming').slice(0, 2));
      } catch (err) {
        console.error("Error fetching rightbar data:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchRightBarData();
  }, []);

  if (loading) return <div className="hidden lg:block lg:col-span-1">Loading...</div>;

  return (
    <div className="hidden lg:block lg:col-span-1 space-y-4 sticky top-20">
      {/* Suggestions */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5">
        <h3 className="text-sm font-bold text-slate-900 mb-4">Add to your network</h3>
        <div className="space-y-4">
          {alumni.length === 0 ? (
            <p className="text-xs text-slate-500">No suggestions available right now.</p>
          ) : (
            alumni.map((person) => (
              <div key={person.id} className="flex gap-3">
                <img 
                  src={person.profilePicture !== 'no-photo.jpg' ? person.profilePicture : 'https://ui-avatars.com/api/?name=' + person.name + '&background=f1f5f9&color=475569'} 
                  alt={person.name} 
                  className="w-10 h-10 rounded-full object-cover"
                />
                <div className="flex-1">
                  <h4 className="text-sm font-bold text-slate-800 leading-tight hover:underline cursor-pointer">{person.name}</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">Alumni • {person.department}</p>
                  <button className="mt-2 flex items-center gap-1 border border-slate-400 text-slate-600 hover:bg-slate-50 hover:border-slate-600 px-3 py-1 rounded-full text-xs font-medium transition-colors">
                    <UserPlus className="w-3 h-3" /> Connect
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Campus Events */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-sm font-bold text-slate-900">Upcoming Events</h3>
          <Calendar className="w-4 h-4 text-slate-400" />
        </div>
        <ul className="space-y-4">
          {events.length === 0 ? (
            <p className="text-xs text-slate-500">No upcoming events.</p>
          ) : (
            events.map((event, index) => (
              <li key={event.id} className="group cursor-pointer border-b border-slate-100 pb-3 last:border-0 last:pb-0">
                <div className="flex items-start gap-2">
                  <div className={`w-1.5 h-1.5 rounded-full mt-1.5 ${index === 0 ? 'bg-primary-500' : 'bg-slate-300'}`}></div>
                  <div>
                    <p className="text-sm font-medium text-slate-800 group-hover:text-primary-600 transition-colors leading-tight">{event.title}</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">{new Date(event.date).toLocaleDateString()} • {event.location}</p>
                  </div>
                </div>
              </li>
            ))
          )}
        </ul>
        <Link to="/events" className="mt-4 flex items-center gap-1 text-xs font-medium text-primary-600 hover:text-primary-700 transition-colors w-full justify-center">
          View all events <ExternalLink className="w-3 h-3" />
        </Link>
      </div>
    </div>
  );
};

export default RightBar;
