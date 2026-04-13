import { useState, useEffect } from 'react';
import { useAuth } from '../App';
import { Task, Mark, Schedule } from '../types';
import { calculateTotalMark, calculateTotalClassAvg } from '../lib/marks';
import { 
  CheckCircle2, 
  Clock, 
  TrendingUp, 
  BookOpen, 
  ArrowRight,
  Plus,
  Calendar as CalendarIcon,
  Play,
  Pause,
  RotateCcw,
  Settings2,
  X,
  Maximize2,
  MapPin,
  CheckSquare,
  BarChart3
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useTheme } from '../App';

interface DashboardProps {
  setActiveTab: (tab: string) => void;
}

export function Dashboard({ setActiveTab }: DashboardProps) {
  const { user } = useAuth();
  const { isDarkMode } = useTheme();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [marks, setMarks] = useState<Mark[]>([]);
  const [schedule, setSchedule] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(true);

  // Pomodoro Timer State
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isActive, setIsActive] = useState(false);
  const [isBreak, setIsBreak] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editMins, setEditMins] = useState('25');
  const [showFullScreen, setShowFullScreen] = useState(false);

  useEffect(() => {
    let interval: any = null;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0) {
      setIsActive(false);
      if (!isBreak) {
        setTimeLeft(5 * 60);
        setIsBreak(true);
      } else {
        setTimeLeft(25 * 60);
        setIsBreak(false);
      }
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft, isBreak]);

  const toggleTimer = () => {
    if (!isActive) {
      setShowFullScreen(true);
    }
    setIsActive(!isActive);
  };

  const resetTimer = () => {
    setIsActive(false);
    setIsBreak(false);
    setTimeLeft(parseInt(editMins) * 60 || 25 * 60);
  };

  const handleSaveTimer = () => {
    const mins = parseInt(editMins);
    if (!isNaN(mins) && mins > 0) {
      setTimeLeft(mins * 60);
      setIsEditing(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    if (!user) return;

    const fetchData = async () => {
      const token = localStorage.getItem('token');
      if (!token) return;

      try {
        const tasksRes = await fetch('/api/data/tasks', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const tasksData = await tasksRes.json();
        if (Array.isArray(tasksData)) {
          const pendingTasks = tasksData.filter((t: any) => t.status === 'pending');
          setTasks(pendingTasks);
        }

        const marksRes = await fetch('/api/data/marks', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const marksData = await marksRes.json();
        if (Array.isArray(marksData)) {
          setMarks(marksData);
        }

        const scheduleRes = await fetch('/api/data/schedule', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const scheduleData = await scheduleRes.json();
        if (Array.isArray(scheduleData)) {
          setSchedule(scheduleData);
        }
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user]);

  const chartData = marks.map(m => ({
    name: m.subject,
    score: calculateTotalMark(m)
  }));

  const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });
  const todayDate = new Date().toISOString().split('T')[0];
  const todaysSchedule = schedule.filter(s => 
    (s.type === 'class' && s.day === today) || 
    (s.type !== 'class' && s.date === todayDate)
  );

  return (
    <div className="space-y-6">
      <AnimatePresence>
        {showFullScreen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-[#0a0a0c] flex flex-col items-center justify-center text-white p-10 backdrop-blur-xl"
          >
            <button 
              onClick={() => setShowFullScreen(false)}
              className="absolute top-10 right-10 w-14 h-14 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center transition-all hover:scale-110 active:scale-90"
            >
              <X className="w-6 h-6" />
            </button>

            <div className="text-center space-y-12 max-w-4xl w-full">
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
              >
                <p className="text-sm font-bold uppercase tracking-[0.4em] text-blue-500 mb-4">
                  {isBreak ? 'Time to Recharge' : 'Deep Work Session'}
                </p>
                <h2 className="text-[16rem] font-black tabular-nums leading-none tracking-tighter drop-shadow-2xl">
                  {formatTime(timeLeft)}
                </h2>
              </motion.div>

              <motion.div 
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.4 }}
                className="flex items-center justify-center gap-8"
              >
                <button 
                  onClick={toggleTimer}
                  className="w-28 h-28 rounded-[32px] bg-white text-gray-900 flex items-center justify-center hover:scale-105 active:scale-95 transition-all shadow-2xl shadow-white/10"
                >
                  {isActive ? <Pause className="w-12 h-12 fill-current" /> : <Play className="w-12 h-12 ml-2 fill-current" />}
                </button>
                <button 
                  onClick={resetTimer}
                  className="w-20 h-20 rounded-[24px] bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10 hover:scale-105 active:scale-95 transition-all"
                >
                  <RotateCcw className="w-8 h-8" />
                </button>
              </motion.div>
            </div>
            
            {/* Ambient background glow */}
            <div className="absolute -z-10 w-[500px] h-[500px] bg-blue-600/10 blur-[120px] rounded-full top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"></div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Welcome Header & Pomodoro */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white mb-1 transition-colors">
            Hello, {user?.displayName?.split(' ')[0]}! 👋
          </h1>
          <p className="text-xs text-gray-500 dark:text-gray-400 font-medium transition-colors">Ready to crush your goals today?</p>
        </div>

        {/* Pomodoro Widget */}
        <motion.div 
          whileHover={{ y: -2 }}
          className="bg-gray-900 dark:bg-[#111114] p-4 rounded-[24px] shadow-xl shadow-gray-200 dark:shadow-none text-white flex items-center gap-6 min-w-[300px] relative overflow-hidden border border-transparent dark:border-white/5 transition-all"
        >
          <div className="flex-1">
            <div className="flex items-center justify-between mb-1">
              <p className="text-[9px] font-bold uppercase tracking-widest text-blue-400">
                {isBreak ? 'Break' : 'Focus'}
              </p>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setIsEditing(!isEditing)} 
                  className="text-gray-500 hover:text-white transition-colors p-1"
                  title="Edit Duration"
                >
                  <Settings2 className="w-3 h-3" />
                </button>
                <button 
                  onClick={() => setShowFullScreen(true)} 
                  className="text-gray-500 hover:text-white transition-colors p-1"
                  title="Full Screen"
                >
                  <Maximize2 className="w-3 h-3" />
                </button>
              </div>
            </div>
            
            {isEditing ? (
              <div className="flex items-center gap-2">
                <input 
                  type="text" 
                  value={editMins}
                  onChange={(e) => setEditMins(e.target.value)}
                  className="w-12 bg-white/10 border border-white/10 rounded-lg py-1 px-2 text-xs font-bold focus:ring-2 focus:ring-blue-500/50 outline-none"
                  autoFocus
                />
                <button 
                  onClick={handleSaveTimer} 
                  className="text-[9px] font-bold uppercase bg-blue-600 px-2 py-1 rounded-lg hover:bg-blue-700 transition-all"
                >
                  Save
                </button>
              </div>
            ) : (
              <div className="flex items-baseline gap-1">
                <h3 className="text-2xl font-black tabular-nums tracking-tight">{formatTime(timeLeft)}</h3>
              </div>
            )}
          </div>
          <div className="flex flex-col gap-1.5">
            <button 
              onClick={toggleTimer}
              className="bg-blue-600 hover:bg-blue-700 rounded-xl p-3 flex items-center justify-center transition-all shadow-lg shadow-blue-600/20 hover:scale-105 active:scale-95"
            >
              {isActive ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 ml-0.5 fill-current" />}
            </button>
            <button 
              onClick={resetTimer} 
              className="bg-white/5 hover:bg-white/10 rounded-lg p-1.5 flex items-center justify-center transition-all text-gray-400 hover:text-white"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>
          
          {/* Progress bar at bottom */}
          <div className="absolute bottom-0 left-0 h-1 bg-white/5 w-full">
            <motion.div 
              className="h-full bg-blue-600"
              initial={{ width: 0 }}
              animate={{ width: `${(timeLeft / (parseInt(editMins) * 60)) * 100}%` }}
              transition={{ duration: 1 }}
            />
          </div>
        </motion.div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Today's Schedule Board */}
        <div className="lg:col-span-2 bg-white dark:bg-[#111114] p-6 rounded-[32px] shadow-sm border border-gray-50 dark:border-white/5 transition-colors">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-purple-50 dark:bg-purple-600/10 rounded-xl flex items-center justify-center text-purple-600 dark:text-purple-400 transition-colors">
                <CalendarIcon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white transition-colors">Today's Schedule</h3>
                <p className="text-[9px] font-medium text-gray-400 dark:text-gray-500 uppercase tracking-widest transition-colors">{todaysSchedule.length} Classes Today</p>
              </div>
            </div>
            <button 
              onClick={() => setActiveTab('schedule')}
              className="group flex items-center gap-1.5 text-xs font-bold text-blue-600 dark:text-blue-400 hover:text-blue-700 transition-all"
            >
              Full Schedule <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {todaysSchedule.length > 0 ? (
              todaysSchedule.sort((a, b) => a.startTime.localeCompare(b.startTime)).map((item) => (
                <div key={item.id} className="p-4 bg-gray-50 dark:bg-white/5 rounded-[24px] border border-transparent dark:border-white/5 hover:border-blue-100 dark:hover:border-blue-900/30 transition-all group">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-8 h-8 bg-white dark:bg-gray-900 rounded-lg flex items-center justify-center shadow-sm transition-colors">
                      <Clock className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 dark:text-gray-500 transition-colors">{item.startTime} - {item.endTime}</p>
                      <h4 className="text-sm font-bold text-gray-900 dark:text-white transition-colors">{item.subject}</h4>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] font-semibold text-gray-500 dark:text-gray-400 transition-colors">
                    <MapPin className="w-3 h-3" />
                    {item.location || item.room || 'Online Session'}
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-2 py-10 text-center bg-gray-50 dark:bg-white/5 rounded-[24px] border-2 border-dashed border-gray-100 dark:border-white/5 transition-colors">
                <p className="text-gray-400 dark:text-gray-500 font-bold uppercase tracking-widest text-[10px]">No classes today</p>
              </div>
            )}
          </div>
        </div>

        {/* Tasks Board */}
        <div className="bg-white dark:bg-[#111114] p-6 rounded-[32px] shadow-sm border border-gray-50 dark:border-white/5 transition-colors">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-50 dark:bg-green-600/10 rounded-xl flex items-center justify-center text-green-600 dark:text-green-400 transition-colors">
                <CheckSquare className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white transition-colors">Tasks</h3>
                <p className="text-[9px] font-medium text-gray-400 dark:text-gray-500 uppercase tracking-widest transition-colors">{tasks.length} Pending</p>
              </div>
            </div>
          </div>

          <div className="space-y-3 mb-6">
            {tasks.length > 0 ? (
              tasks.slice(0, 3).map((task) => (
                <div key={task.id} className="flex items-center gap-3 p-3.5 bg-gray-50 dark:bg-white/5 rounded-[18px] border border-transparent dark:border-white/5 hover:border-blue-100 dark:hover:border-blue-900/30 transition-all group">
                  <div className={cn(
                    "w-2.5 h-2.5 rounded-full shadow-sm",
                    task.priority === 'high' ? 'bg-red-500' : task.priority === 'medium' ? 'bg-orange-500' : 'bg-blue-500'
                  )} />
                  <span className="text-xs font-bold text-gray-700 dark:text-gray-300 truncate transition-colors">{task.title}</span>
                </div>
              ))
            ) : (
              <div className="py-6 text-center">
                <p className="text-gray-400 dark:text-gray-500 font-bold uppercase tracking-widest text-[10px]">All caught up!</p>
              </div>
            )}
          </div>

          <button 
            onClick={() => setActiveTab('tasks')}
            className="w-full py-3.5 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-[18px] font-bold text-xs hover:bg-black dark:hover:bg-gray-100 transition-all shadow-xl shadow-gray-200 dark:shadow-none flex items-center justify-center gap-2 active:scale-95"
          >
            <Plus className="w-4 h-4" /> Add New Task
          </button>
        </div>

        {/* Current Semester Performance Table */}
        <div className="lg:col-span-3 bg-white dark:bg-[#111114] p-6 rounded-[32px] shadow-sm border border-gray-50 dark:border-white/5 transition-colors">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-orange-50 dark:bg-orange-600/10 rounded-xl flex items-center justify-center text-orange-600 dark:text-orange-400 transition-colors">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white transition-colors">Current Semester Performance</h3>
                <p className="text-[9px] font-medium text-gray-400 dark:text-gray-500 uppercase tracking-widest transition-colors">
                  Semester {marks.length > 0 ? Math.max(...marks.map(m => parseInt(m.semester))) : '-'} Overview
                </p>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-separate border-spacing-y-2">
              <thead>
                <tr>
                  <th className="px-4 py-1 text-[9px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em]">Subject</th>
                  <th className="px-4 py-1 text-[9px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em]">Assessments</th>
                  <th className="px-4 py-1 text-[9px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] text-right">Class Avg</th>
                  <th className="px-4 py-1 text-[9px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] text-right">Total Score</th>
                </tr>
              </thead>
              <tbody>
                {marks.length > 0 ? (
                  marks
                    .filter(m => parseInt(m.semester) === Math.max(...marks.map(m => parseInt(m.semester))))
                    .map((mark) => (
                      <tr key={mark.id} className="group">
                        <td className="px-4 py-3 bg-gray-50 dark:bg-white/5 rounded-l-[18px] border-y border-l border-transparent dark:border-white/5 group-hover:border-blue-500/20 transition-all">
                          <div className="flex items-center gap-2.5">
                            <div className="w-7 h-7 bg-white dark:bg-gray-900 rounded-lg flex items-center justify-center shadow-sm">
                              <BookOpen className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                            </div>
                            <span className="text-sm font-bold text-gray-900 dark:text-white">{mark.subject}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 bg-gray-50 dark:bg-white/5 border-y border-transparent dark:border-white/5 group-hover:border-blue-500/20 transition-all">
                          <div className="flex flex-wrap gap-1.5">
                            {mark.assessments.map((a, i) => (
                              <div key={i} className="px-2.5 py-0.5 bg-white dark:bg-gray-900 rounded-full border border-gray-100 dark:border-white/5 flex items-center gap-1.5">
                                <span className="text-[8px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-wider">{a.name}</span>
                                <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400">{a.score}/{a.total}</span>
                              </div>
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-3 bg-gray-50 dark:bg-white/5 border-y border-transparent dark:border-white/5 group-hover:border-blue-500/20 text-right transition-all">
                          <span className="text-base font-black text-gray-400 dark:text-gray-500">{calculateTotalClassAvg(mark).toFixed(1)}</span>
                          <span className="text-[8px] font-bold text-gray-400 dark:text-gray-500 ml-0.5">%</span>
                        </td>
                        <td className="px-4 py-3 bg-gray-50 dark:bg-white/5 rounded-r-[18px] border-y border-r border-transparent dark:border-white/5 group-hover:border-blue-500/20 text-right transition-all">
                          <span className="text-lg font-black text-gray-900 dark:text-white">{calculateTotalMark(mark).toFixed(1)}</span>
                          <span className="text-[9px] font-bold text-gray-400 dark:text-gray-500 ml-0.5">%</span>
                        </td>
                      </tr>
                    ))
                ) : (
                  <tr>
                    <td colSpan={4} className="py-10 text-center bg-gray-50 dark:bg-white/5 rounded-[24px] border-2 border-dashed border-gray-100 dark:border-white/5">
                      <p className="text-gray-400 dark:text-gray-500 font-bold uppercase tracking-widest text-[10px]">No academic data</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Academic Performance - Full Width Bottom */}
        <div className="lg:col-span-3 bg-white dark:bg-[#111114] p-6 rounded-[32px] shadow-sm border border-gray-50 dark:border-white/5 transition-colors">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-50 dark:bg-blue-600/10 rounded-xl flex items-center justify-center text-blue-600 dark:text-blue-400 transition-colors">
                <BarChart3 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white transition-colors">Academic Performance</h3>
                <p className="text-[9px] font-medium text-gray-400 dark:text-gray-500 uppercase tracking-widest transition-colors">Your Progress Over Time</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-blue-600"></div>
                <span className="text-[9px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest transition-colors">My Score</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-gray-200 dark:bg-gray-700 transition-colors"></div>
                <span className="text-[9px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest transition-colors">Class Average</span>
              </div>
            </div>
          </div>
          
          <div className="h-[250px] w-full">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.15}/>
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? "#ffffff05" : "#f1f5f9"} />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: isDarkMode ? '#4b5563' : '#94a3b8', fontSize: 10, fontWeight: 700 }}
                    dy={15}
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: isDarkMode ? '#4b5563' : '#94a3b8', fontSize: 10, fontWeight: 700 }}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: isDarkMode ? '#111114' : '#fff', 
                      borderRadius: '24px', 
                      border: isDarkMode ? '1px solid rgba(255,255,255,0.05)' : 'none',
                      boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)',
                      padding: '20px'
                    }}
                    itemStyle={{ fontSize: '14px', fontWeight: 'bold' }}
                    labelStyle={{ color: isDarkMode ? '#6b7280' : '#64748b', marginBottom: '8px', fontSize: '10px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em' }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="score" 
                    stroke="#2563eb" 
                    strokeWidth={4} 
                    fillOpacity={1} 
                    fill="url(#colorScore)" 
                    animationDuration={2000}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-gray-400">
                <TrendingUp className="w-12 h-12 mb-4 opacity-20" />
                <p>No marks data available yet</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
