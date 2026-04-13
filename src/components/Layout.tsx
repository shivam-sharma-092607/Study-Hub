import { ReactNode } from 'react';
import { useAuth, useTheme } from '../App';
import { cn } from '../lib/utils';
import { 
  LayoutDashboard, 
  CheckSquare, 
  BarChart3, 
  Calendar, 
  Youtube, 
  LogOut, 
  User as UserIcon,
  Search,
  Bell,
  Sun,
  Moon
} from 'lucide-react';
import { motion } from 'motion/react';

interface LayoutProps {
  children: ReactNode;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export function Layout({ children, activeTab, setActiveTab }: LayoutProps) {
  const { user, logout } = useAuth();
  const { isDarkMode, toggleTheme } = useTheme();

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'tasks', label: 'Tasks', icon: CheckSquare },
    { id: 'marks', label: 'Marks', icon: BarChart3 },
    { id: 'schedule', label: 'Schedule', icon: Calendar },
    { id: 'resources', label: 'Resources', icon: Youtube },
  ];

  return (
    <div className="flex h-screen bg-[#f8f9fa] dark:bg-[#0a0a0c] overflow-hidden font-sans transition-colors duration-500">
      {/* Sidebar */}
      <aside className="w-56 bg-white dark:bg-[#111114] border-r border-gray-100 dark:border-white/5 flex flex-col transition-colors duration-500">
        <div className="p-4">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
              <BarChart3 className="w-4 h-4" />
            </div>
            <span className="text-base font-bold tracking-tight text-gray-900 dark:text-white">Study-hub</span>
          </div>

          <nav className="space-y-0.5">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={cn(
                  "w-full flex items-center gap-2.5 px-3 py-2 rounded-xl transition-all duration-300 group relative",
                  activeTab === item.id 
                    ? "bg-blue-50 dark:bg-blue-600/10 text-blue-600 dark:text-blue-400" 
                    : "text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-white/5 hover:text-gray-900 dark:hover:text-white"
                )}
              >
                {activeTab === item.id && (
                  <motion.div 
                    layoutId="activeNav"
                    className="absolute left-0 w-1 h-5 bg-blue-600 rounded-r-full"
                  />
                )}
                <item.icon className={cn(
                  "w-4 h-4 transition-colors",
                  activeTab === item.id ? "text-blue-600 dark:text-blue-400" : "text-gray-400 dark:text-gray-500 group-hover:text-gray-900 dark:group-hover:text-white"
                )} />
                <span className="font-bold text-xs">{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="mt-auto p-4 border-t border-gray-50 dark:border-white/5">
          <div className="flex items-center gap-2 mb-3 p-2 rounded-lg bg-gray-50 dark:bg-white/5 border border-transparent dark:border-white/5">
            {user?.photoURL ? (
              <img src={user.photoURL} alt="" className="w-7 h-7 rounded-md object-cover" referrerPolicy="no-referrer" />
            ) : (
              <div className="w-7 h-7 bg-blue-100 dark:bg-blue-900/30 rounded-md flex items-center justify-center">
                <UserIcon className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-bold text-gray-900 dark:text-white truncate">{user?.displayName}</p>
              <p className="text-[7px] font-black text-gray-400 dark:text-gray-500 truncate uppercase tracking-widest">{user?.role}</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-gray-400 dark:text-gray-500 hover:bg-red-50 dark:hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400 transition-all duration-300 group"
          >
            <LogOut className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-1" />
            <span className="font-bold text-[10px]">Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-14 bg-white/80 dark:bg-[#111114]/80 backdrop-blur-md border-b border-gray-100 dark:border-white/5 flex items-center justify-between px-6 shrink-0 z-10 transition-colors duration-500">
          <div className="relative w-72">
            {activeTab !== 'dashboard' && (
              <div className="relative group">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-400 group-focus-within:text-blue-600 transition-colors" />
                <input 
                  type="text" 
                  placeholder="Search..." 
                  className="w-full bg-gray-50 dark:bg-white/5 border border-transparent dark:border-white/5 rounded-lg py-1.5 pl-9 pr-3 text-[10px] font-medium text-gray-900 dark:text-white focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-500/5 focus:bg-white dark:focus:bg-[#111114] outline-none transition-all placeholder:text-gray-400"
                />
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={toggleTheme}
              className="w-8 h-8 rounded-lg bg-gray-50 dark:bg-white/5 border border-transparent dark:border-white/5 hover:border-blue-200 dark:hover:border-blue-900/50 flex items-center justify-center text-gray-500 dark:text-gray-400 transition-all hover:scale-105 active:scale-95"
              title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
              {isDarkMode ? <Sun className="w-3.5 h-3.5 text-yellow-500" /> : <Moon className="w-3.5 h-3.5 text-blue-600" />}
            </button>
            <button className="w-8 h-8 rounded-lg bg-gray-50 dark:bg-white/5 border border-transparent dark:border-white/5 hover:border-blue-200 dark:hover:border-blue-900/50 flex items-center justify-center text-gray-500 dark:text-gray-400 transition-all relative hover:scale-105 active:scale-95">
              <Bell className="w-3.5 h-3.5" />
              <span className="absolute top-2 right-2.5 w-1.5 h-1.5 bg-red-500 rounded-full border-2 border-white dark:border-[#111114]"></span>
            </button>
            <div className="h-4 w-px bg-gray-100 dark:bg-white/10 mx-1"></div>
            <div className="flex items-center gap-2.5 px-4 py-2 rounded-2xl bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 shadow-sm transition-all hover:bg-gray-100 dark:hover:bg-white/10">
              <Calendar className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span className="text-xs font-bold text-gray-800 dark:text-gray-100 uppercase tracking-wider">
                {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
              </span>
            </div>
          </div>
        </header>

        {/* Viewport */}
        <div className="flex-1 overflow-y-auto p-4 bg-[#f8f9fa] dark:bg-[#0a0a0c] transition-colors duration-500 custom-scrollbar">
          <div className="max-w-6xl mx-auto h-full">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
