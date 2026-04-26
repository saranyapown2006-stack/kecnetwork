import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { Link, useLocation } from 'react-router-dom';
import { Home, Users, BookOpen, Calendar, MessageSquare, LogOut, Shield } from 'lucide-react';

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);
  const location = useLocation();

  const navLinks = [
    { name: 'Feed', path: '/feed', icon: <Home className="w-5 h-5" /> },
    { name: 'Network', path: '/network', icon: <Users className="w-5 h-5" /> },
    { name: 'Notes', path: '/notes', icon: <BookOpen className="w-5 h-5" /> },
    { name: 'Events', path: '/events', icon: <Calendar className="w-5 h-5" /> },
    { name: 'Messages', path: '/messages', icon: <MessageSquare className="w-5 h-5" /> },
  ];

  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link to="/feed" className="flex-shrink-0 flex items-center gap-2">
              <div className="h-8 w-8 bg-primary-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-xl">C</span>
              </div>
              <span className="text-xl font-bold text-slate-800 tracking-tight hidden sm:block">
                CampusConnect
              </span>
            </Link>
          </div>

          <div className="flex flex-1 justify-center px-2 lg:ml-6 lg:justify-end items-center space-x-1 sm:space-x-4">
            {navLinks.map((link) => {
              const isActive = location.pathname === link.path;
              return (
                <Link
                  key={link.name}
                  to={link.path}
                  className={`flex flex-col items-center justify-center w-16 h-full border-b-2 transition-colors ${
                    isActive
                      ? 'border-primary-600 text-primary-600'
                      : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
                  }`}
                >
                  {link.icon}
                  <span className="text-[10px] font-medium mt-1 hidden md:block">{link.name}</span>
                </Link>
              );
            })}
          </div>

          <div className="flex items-center gap-4 ml-4">
            {user?.role === 'Admin' && (
              <Link to="/admin" className="flex items-center gap-1 text-xs font-semibold text-rose-600 bg-rose-50 px-2 py-1 rounded-md">
                <Shield className="w-4 h-4" />
                Admin
              </Link>
            )}
            
            <div className="flex items-center gap-2 pl-4 border-l border-slate-200">
              <div className="hidden sm:flex flex-col items-end">
                <span className="text-sm font-semibold text-slate-800">{user?.name}</span>
                <span className="text-xs text-slate-500">{user?.role}</span>
              </div>
              <div className="h-8 w-8 rounded-full bg-slate-200 overflow-hidden cursor-pointer">
                <img 
                  src={user?.profilePicture !== 'no-photo.jpg' ? user?.profilePicture : 'https://ui-avatars.com/api/?name=' + user?.name + '&background=14b8a6&color=fff'} 
                  alt="Profile" 
                  className="h-full w-full object-cover"
                />
              </div>
              <button onClick={logout} className="ml-2 text-slate-400 hover:text-red-500 transition-colors">
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
