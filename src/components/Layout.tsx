import React from 'react';
import { motion } from 'motion/react';
import { Mic, Upload, FileText, Settings, LogOut, ChevronRight, Search, Plus, Clock, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { auth, signOut } from '../lib/firebase';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const Layout: React.FC<LayoutProps> = ({ children, activeTab, setActiveTab }) => {
  const { profile } = useAuth();

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'recording', label: 'Record', icon: Mic },
    { id: 'notes', label: 'My Notes', icon: FileText },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="flex h-screen bg-bg-main text-text-primary font-sans">
      {/* Sidebar */}
      <aside className="w-60 bg-sidebar-bg flex flex-col shrink-0">
        <div className="py-6 flex flex-col h-full">
          <div className="px-6 mb-8 flex items-center gap-3">
            <div className="w-8 h-8 bg-sidebar-active rounded-lg flex items-center justify-center shadow-lg shadow-sidebar-active/20">
              <Mic className="text-white w-5 h-5" />
            </div>
            <h1 className="text-white text-lg font-bold tracking-tight">Smart Noter Pro</h1>
          </div>

          <div className="space-y-6 flex-1">
            <div className="px-6">
              <p className="text-[10px] uppercase tracking-widest text-sidebar-text font-bold mb-4 opacity-50">Main Menu</p>
              <nav className="space-y-1">
                {menuItems.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all border-l-3 ${
                      activeTab === item.id
                        ? 'bg-sidebar-active/10 text-white border-sidebar-active'
                        : 'text-sidebar-text border-transparent hover:bg-white/5'
                    }`}
                  >
                    <item.icon className="w-5 h-5" />
                    <span className="text-sm font-medium">{item.label}</span>
                  </button>
                ))}
              </nav>
            </div>
          </div>

          <div className="mt-auto px-6 border-t border-white/5 pt-6">
            <div className="flex items-center gap-3 p-3 mb-4 rounded-xl bg-white/5 border border-white/10">
              <div className="w-10 h-10 rounded-lg bg-sidebar-active flex items-center justify-center text-white font-bold text-sm shadow-inner">
                {profile?.displayName?.charAt(0) || profile?.email?.charAt(0)}
              </div>
              <div className="overflow-hidden">
                <p className="text-white text-sm font-bold truncate">{profile?.displayName || 'User'}</p>
                <p className="text-xs text-sidebar-text truncate">{profile?.email}</p>
              </div>
            </div>
            <button
              onClick={() => signOut(auth)}
              className="w-full flex items-center gap-2 px-3 py-2 text-sidebar-text hover:text-white transition-colors text-sm font-medium"
            >
              <LogOut className="w-4 h-4" />
              <span>Log out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 bg-surface border-b border-border-theme flex items-center justify-between px-8 shrink-0 shadow-sm relative z-10">
          <h2 className="text-lg font-semibold tracking-tight capitalize">{activeTab}</h2>
          <div className="flex items-center gap-4">
            <div className="relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary group-focus-within:text-sidebar-active transition-colors" />
              <input
                type="text"
                placeholder="Search notes..."
                className="pl-10 pr-4 py-2 bg-bg-main border border-border-theme rounded-lg text-sm w-64 focus:ring-2 focus:ring-sidebar-active/20 focus:border-sidebar-active outline-none transition-all"
              />
            </div>
          </div>
        </header>

        <section className="flex-1 overflow-y-auto p-8 custom-scrollbar">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            {children}
          </motion.div>
        </section>
      </main>
    </div>
  );
};
