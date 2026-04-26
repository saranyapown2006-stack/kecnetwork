import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { Bookmark, Settings } from 'lucide-react';

const Sidebar = () => {
  const { user } = useContext(AuthContext);

  return (
    <div className="hidden lg:block lg:col-span-1 space-y-4 sticky top-20">
      {/* Profile Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="h-20 bg-gradient-to-r from-slate-800 to-slate-900 relative">
          <div className="absolute top-4 right-4">
            <Settings className="w-5 h-5 text-slate-300 hover:text-white cursor-pointer transition-colors" />
          </div>
        </div>
        <div className="px-5 pb-5">
          <div className="relative flex justify-center -mt-10 mb-3">
            <img 
              src={user?.profilePicture !== 'no-photo.jpg' ? user?.profilePicture : 'https://ui-avatars.com/api/?name=' + user?.name + '&background=1e293b&color=fff&size=120'} 
              alt="Profile" 
              className="h-20 w-20 rounded-full border-4 border-white object-cover shadow-md bg-white"
            />
          </div>
          <div className="text-center">
            <h2 className="text-lg font-bold text-slate-900 hover:text-primary-600 cursor-pointer transition-colors">{user?.name}</h2>
            <p className="text-xs font-medium text-slate-500 mt-0.5">{user?.role}</p>
            <p className="text-[11px] text-slate-400 mt-1">{user?.department}</p>
          </div>
          
          <div className="mt-5 border-t border-slate-100 pt-4 space-y-3">
            <div className="flex justify-between items-center group cursor-pointer">
              <span className="text-xs text-slate-500 font-medium group-hover:text-primary-600 transition-colors">Followers</span>
              <span className="text-xs font-bold text-primary-600">{user?.followers?.length || 0}</span>
            </div>
            <div className="flex justify-between items-center group cursor-pointer">
              <span className="text-xs text-slate-500 font-medium group-hover:text-primary-600 transition-colors">Following</span>
              <span className="text-xs font-bold text-primary-600">{user?.following?.length || 0}</span>
            </div>
          </div>
          
          <div className="mt-4 border-t border-slate-100 pt-4">
            <div className="flex items-center gap-2 cursor-pointer hover:bg-slate-50 p-2 -mx-2 rounded-lg transition-colors">
              <Bookmark className="w-4 h-4 text-slate-500" />
              <span className="text-xs font-medium text-slate-700">Saved items</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
