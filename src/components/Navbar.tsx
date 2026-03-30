import React from 'react';
import { auth, signOut } from '../firebase';
import { UserProfile } from '../types';
import { LogOut, GraduationCap, School, User as UserIcon, Bell, Search, Menu } from 'lucide-react';
import { cn } from '../lib/utils';

interface NavbarProps {
  user: UserProfile;
}

export default function Navbar({ user }: NavbarProps) {
  const handleLogout = () => signOut(auth);

  return (
    <nav className="bg-white border-b border-slate-100 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center text-white shadow-lg shadow-primary/20">
                <School className="w-6 h-6" />
              </div>
              <span className="text-xl font-bold tracking-tight">EventHub</span>
            </div>
            
            <div className="hidden md:flex items-center gap-1">
              <NavLink href="#" active>Explore</NavLink>
              <NavLink href="#">My Events</NavLink>
              <NavLink href="#">Calendar</NavLink>
              {user.role === 'organizer' && <NavLink href="#">Organize</NavLink>}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 gap-2 w-64">
              <Search className="w-4 h-4 text-slate-500" />
              <input 
                type="text" 
                placeholder="Search courses..." 
                className="bg-transparent border-none focus:ring-0 text-sm w-full placeholder:text-slate-500 text-slate-700"
              />
            </div>
            
            <button className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-50 rounded-xl transition-all relative">
              <Bell className="w-5 h-5" />
              <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
            </button>

            <div className="h-8 w-px bg-slate-200 mx-2"></div>

            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                <div className="text-sm font-bold leading-none text-slate-900">{user.displayName}</div>
                <div className="text-xs text-slate-600 mt-1 font-semibold capitalize">{user.role}</div>
              </div>
              <div className="relative group">
                <button className="w-10 h-10 rounded-xl overflow-hidden border-2 border-slate-200 group-hover:border-primary transition-all">
                  {user.photoURL ? (
                    <img src={user.photoURL} alt={user.displayName || ''} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <div className="w-full h-full bg-slate-100 flex items-center justify-center">
                      <UserIcon className="w-5 h-5 text-slate-500" />
                    </div>
                  )}
                </button>
                
                <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-xl shadow-xl border border-slate-100 py-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all transform origin-top-right scale-95 group-hover:scale-100">
                  <button className="w-full px-4 py-2 text-left text-sm hover:bg-slate-50 flex items-center gap-2">
                    <UserIcon className="w-4 h-4" /> Profile Settings
                  </button>
                  <div className="h-px bg-slate-100 my-1"></div>
                  <button 
                    onClick={handleLogout}
                    className="w-full px-4 py-2 text-left text-sm text-red-500 hover:bg-red-50 flex items-center gap-2"
                  >
                    <LogOut className="w-4 h-4" /> Sign Out
                  </button>
                </div>
              </div>
            </div>
            
            <button className="md:hidden p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-xl transition-all">
              <Menu className="w-6 h-6" />
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}

function NavLink({ href, children, active }: { href: string; children: React.ReactNode; active?: boolean }) {
  return (
    <a 
      href={href} 
      className={cn(
        "px-4 py-2 rounded-xl text-sm font-medium transition-all",
        active ? "bg-primary/10 text-primary" : "text-slate-500 hover:text-slate-900 hover:bg-slate-50"
      )}
    >
      {children}
    </a>
  );
}
