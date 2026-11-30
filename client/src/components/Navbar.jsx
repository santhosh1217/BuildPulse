import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import {
  Activity,
  Layers,
  History,
  Settings,
  LogOut,
  Shield,
  Eye,
  Radio
} from 'lucide-react';

export function Navbar() {
  const { user, logout, isAdmin } = useAuth();
  const { connected } = useSocket();
  const location = useLocation();

  const navItems = [
    { label: 'Dashboard', path: '/', icon: Activity },
    { label: 'Services', path: '/services', icon: Layers },
    { label: 'Deployments', path: '/deployments', icon: History },
    ...(isAdmin ? [{ label: 'Settings', path: '/settings', icon: Settings }] : [])
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#0b0f19]/80 backdrop-blur-md border-b border-gray-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center shadow-lg shadow-indigo-500/25 group-hover:scale-105 transition-transform">
              <span className="text-xl">🚀</span>
            </div>
            <div>
              <span className="text-lg font-bold bg-clip-text text-transparent bg-gradient-to-r from-white via-gray-100 to-indigo-300">
                BuildPulse
              </span>
            </div>
          </Link>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-indigo-600/15 text-indigo-400 border border-indigo-500/30 shadow-sm'
                      : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/60'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right Section: Status, User, Logout */}
        <div className="flex items-center gap-4">
          {/* Real-time Indicator */}
          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-gray-800/80 border border-gray-700">
            <Radio className={`w-3.5 h-3.5 ${connected ? 'text-emerald-400 animate-pulse' : 'text-amber-400'}`} />
            <span className={connected ? 'text-emerald-400' : 'text-amber-400'}>
              {connected ? 'Live WS' : 'Connecting'}
            </span>
          </div>

          {/* User Profile & Role */}
          <div className="flex items-center gap-3 pl-2 border-l border-gray-800">
            <div className="text-right hidden sm:block">
              <div className="text-xs font-semibold text-gray-200 leading-tight">{user?.name}</div>
              <div className="flex items-center justify-end gap-1 mt-0.5">
                {isAdmin ? (
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-400">
                    <Shield className="w-2.5 h-2.5" /> Admin
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    <Eye className="w-2.5 h-2.5" /> Viewer
                  </span>
                )}
              </div>
            </div>

            <button
              onClick={logout}
              title="Logout"
              className="p-2 rounded-lg text-gray-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors border border-transparent hover:border-rose-500/20"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
