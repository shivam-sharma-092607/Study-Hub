import { useState, useEffect, FormEvent } from 'react';
import { useAuth } from '../App';
import { Schedule } from '../types';
import { Plus, Trash2, Clock, MapPin, Calendar, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

export function ScheduleView() {
  const { user } = useAuth();
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'weekly' | 'events'>('weekly');

  // Form state
  const [type, setType] = useState<Schedule['type']>('class');
  const [subject, setSubject] = useState('');
  const [day, setDay] = useState<Schedule['day']>('Monday');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [location, setLocation] = useState('');

  const fetchSchedule = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const res = await fetch('/api/data/schedule', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (Array.isArray(data)) {
        setSchedules(data);
      }
      setLoading(false);
    } catch (error) {
      console.error('Error fetching schedule:', error);
    }
  };

  useEffect(() => {
    if (user) {
      fetchSchedule();
    }
  }, [user]);

  const addSchedule = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !subject.trim() || !startTime || !endTime) return;

    const token = localStorage.getItem('token');
    try {
      const res = await fetch('/api/data/schedule', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          type,
          subject,
          day: type === 'class' ? day : null,
          date: type !== 'class' ? date : null,
          startTime,
          endTime,
          location,
        })
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to save schedule');
      }

      setSubject('');
      setDate('');
      setStartTime('');
      setEndTime('');
      setLocation('');
      setIsAdding(false);
      fetchSchedule();
    } catch (error: any) {
      console.error('Error adding schedule:', error);
      alert(`Failed to add schedule: ${error.message}. Please ensure you have run the required SQL commands in your Supabase dashboard.`);
    }
  };

  const deleteSchedule = async (id: string) => {
    const token = localStorage.getItem('token');
    try {
      await fetch(`/api/data/schedule/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchSchedule();
    } catch (error) {
      console.error('Error deleting schedule:', error);
    }
  };

  const days: Schedule['day'][] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900 dark:text-white mb-1 transition-colors">Schedule & Reminders</h1>
          <p className="text-xs text-gray-500 dark:text-gray-400 transition-colors">Manage your classes, important dates, and events.</p>
        </div>
        <button
          onClick={() => {
            setType(activeTab === 'weekly' ? 'class' : 'event');
            setIsAdding(true);
          }}
          className="bg-blue-600 text-white px-4 py-2 rounded-xl font-medium flex items-center gap-2 hover:bg-blue-700 transition-colors shadow-lg shadow-blue-100 dark:shadow-none text-xs"
        >
          <Plus className="w-4 h-4" />
          Add {activeTab === 'weekly' ? 'Class' : 'Event'}
        </button>
      </div>

      <div className="flex gap-3 p-1 bg-gray-100 dark:bg-white/5 rounded-xl w-fit transition-colors">
        <button 
          onClick={() => setActiveTab('weekly')}
          className={cn(
            "px-4 py-1.5 rounded-lg text-xs font-bold transition-all",
            activeTab === 'weekly' 
              ? "bg-white dark:bg-[#111114] text-blue-600 dark:text-blue-400 shadow-sm border border-transparent dark:border-white/10" 
              : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
          )}
        >
          Weekly Schedule
        </button>
        <button 
          onClick={() => setActiveTab('events')}
          className={cn(
            "px-4 py-1.5 rounded-lg text-xs font-bold transition-all",
            activeTab === 'events' 
              ? "bg-white dark:bg-[#111114] text-blue-600 dark:text-blue-400 shadow-sm border border-transparent dark:border-white/10" 
              : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
          )}
        >
          Important Dates & Events
        </button>
      </div>

      {activeTab === 'weekly' ? (
        <div className="grid grid-cols-1 lg:grid-cols-7 gap-4">
          {days.map((d) => {
            const dayClasses = schedules.filter(s => s.type === 'class' && s.day === d).sort((a, b) => a.startTime.localeCompare(b.startTime));
            return (
              <div key={d} className="space-y-3">
                <div className="bg-white dark:bg-[#111114] p-2 rounded-xl shadow-sm border border-gray-50 dark:border-white/5 text-center transition-colors">
                  <h3 className="text-[9px] font-black text-gray-900 dark:text-white uppercase tracking-[0.2em] transition-colors">{d.slice(0, 3)}</h3>
                </div>
                <div className="space-y-2">
                  {dayClasses.map((item) => (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-white dark:bg-[#111114] p-3 rounded-xl shadow-sm border border-gray-50 dark:border-white/5 group relative transition-colors"
                    >
                      <button 
                        onClick={() => deleteSchedule(item.id)}
                        className="absolute top-1.5 right-1.5 p-1 text-gray-300 dark:text-gray-600 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                      <h4 className="text-[11px] font-bold text-gray-900 dark:text-white mb-2 truncate pr-4 transition-colors">{item.subject}</h4>
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-1.5 text-[8px] text-gray-400 dark:text-gray-500 font-black uppercase tracking-wider transition-colors">
                          <Clock className="w-2.5 h-2.5" />
                          {item.startTime} - {item.endTime}
                        </div>
                        {item.location && (
                          <div className="flex items-center gap-1.5 text-[8px] text-gray-400 dark:text-gray-500 font-black uppercase tracking-wider transition-colors">
                            <MapPin className="w-2.5 h-2.5" />
                            {item.location}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  ))}
                  {dayClasses.length === 0 && (
                    <div className="h-16 border-2 border-dashed border-gray-100 dark:border-white/5 rounded-xl flex items-center justify-center text-gray-300 dark:text-gray-800 transition-colors">
                      <span className="text-[8px] font-black uppercase tracking-[0.2em] transition-colors">Free</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {schedules
            .filter(s => s.type !== 'class')
            .sort((a, b) => (a.date || '').localeCompare(b.date || ''))
            .map((item) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white dark:bg-[#111114] p-5 rounded-3xl shadow-sm border border-gray-50 dark:border-white/5 group relative transition-colors"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className={cn(
                    "w-10 h-10 rounded-xl flex items-center justify-center transition-colors",
                    item.type === 'event' ? "bg-blue-50 dark:bg-blue-600/10 text-blue-600 dark:text-blue-400" : "bg-orange-50 dark:bg-orange-600/10 text-orange-600 dark:text-orange-400"
                  )}>
                    <Calendar className="w-5 h-5" />
                  </div>
                  <button 
                    onClick={() => deleteSchedule(item.id)}
                    className="p-2 text-gray-300 dark:text-gray-600 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-xl transition-all opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="space-y-1 mb-4">
                  <span className={cn(
                    "text-[8px] font-black uppercase tracking-widest px-2 py-1 rounded-full",
                    item.type === 'event' ? "bg-blue-50 dark:bg-blue-600/10 text-blue-600" : "bg-orange-50 dark:bg-orange-600/10 text-orange-600"
                  )}>
                    {item.type}
                  </span>
                  <h4 className="text-base font-bold text-gray-900 dark:text-white transition-colors">{item.subject}</h4>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-[10px] font-bold text-gray-500 dark:text-gray-400 transition-colors">
                    <Calendar className="w-3.5 h-3.5" />
                    {item.date ? new Date(item.date).toLocaleDateString('en-US', { dateStyle: 'long' }) : 'No Date'}
                  </div>
                  <div className="flex items-center gap-2 text-[10px] font-bold text-gray-500 dark:text-gray-400 transition-colors">
                    <Clock className="w-3.5 h-3.5" />
                    {item.startTime} - {item.endTime}
                  </div>
                  {item.location && (
                    <div className="flex items-center gap-2 text-[10px] font-bold text-gray-500 dark:text-gray-400 transition-colors">
                      <MapPin className="w-3.5 h-3.5" />
                      {item.location}
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          {schedules.filter(s => s.type !== 'class').length === 0 && (
            <div className="col-span-full py-20 text-center bg-gray-50 dark:bg-white/5 rounded-[32px] border-2 border-dashed border-gray-100 dark:border-white/5 transition-colors">
              <Calendar className="w-12 h-12 text-gray-200 dark:text-gray-800 mx-auto mb-4" />
              <p className="text-gray-400 dark:text-gray-500 font-bold uppercase tracking-widest text-xs">No upcoming events or reminders</p>
            </div>
          )}
        </div>
      )}

      {/* Add Schedule Modal */}
      <AnimatePresence>
        {isAdding && (
          <div className="fixed inset-0 bg-black/40 dark:bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white dark:bg-[#111114] rounded-[32px] p-6 w-full max-w-xl shadow-2xl border border-gray-50 dark:border-white/5 transition-colors relative"
            >
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white transition-colors">Add {type === 'class' ? 'Class' : type === 'event' ? 'Event' : 'Reminder'}</h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Plan your academic schedule.</p>
                </div>
                <button onClick={() => setIsAdding(false)} className="w-10 h-10 flex items-center justify-center hover:bg-gray-50 dark:hover:bg-white/5 rounded-xl transition-colors">
                  <X className="w-5 h-5 text-gray-400 dark:text-gray-500" />
                </button>
              </div>

              <form onSubmit={addSchedule} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[9px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] transition-colors">Type</label>
                  <div className="flex gap-2">
                    {(['class', 'event', 'reminder'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setType(t)}
                        className={cn(
                          "flex-1 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all border",
                          type === t 
                            ? "bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-600/20" 
                            : "bg-gray-50 dark:bg-white/5 border-transparent text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300"
                        )}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[9px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] transition-colors">
                    {type === 'class' ? 'Subject Name' : 'Event Title'}
                  </label>
                  <input
                    autoFocus
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder={type === 'class' ? "e.g. Data Structures" : "e.g. Hackathon 2026"}
                    className="w-full bg-gray-50 dark:bg-white/5 border border-transparent dark:border-white/5 rounded-xl py-3 px-5 text-sm font-bold text-gray-900 dark:text-white focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-500/5 outline-none transition-all placeholder:text-gray-300 dark:placeholder:text-gray-600"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {type === 'class' ? (
                    <div className="space-y-2">
                      <label className="text-[9px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] transition-colors">Day</label>
                      <div className="relative">
                        <select
                          value={day}
                          onChange={(e) => setDay(e.target.value as Schedule['day'])}
                          className="w-full bg-gray-50 dark:bg-[#1a1a1e] border border-transparent dark:border-white/10 rounded-xl py-3 px-5 text-sm font-bold text-gray-900 dark:text-white focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-500/5 outline-none transition-all appearance-none cursor-pointer"
                        >
                          {days.map(d => (
                            <option key={d} value={d} className="bg-white dark:bg-[#1a1a1e] text-gray-900 dark:text-white">{d}</option>
                          ))}
                        </select>
                        <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                          <Calendar className="w-3.5 h-3.5" />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <label className="text-[9px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] transition-colors">Date</label>
                      <input
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full bg-gray-50 dark:bg-white/5 border border-transparent dark:border-white/5 rounded-xl py-3 px-5 text-sm font-bold text-gray-900 dark:text-white focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-500/5 outline-none transition-all"
                        required
                      />
                    </div>
                  )}
                  <div className="space-y-2">
                    <label className="text-[9px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] transition-colors">Location</label>
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Room 302"
                      className="w-full bg-gray-50 dark:bg-white/5 border border-transparent dark:border-white/5 rounded-xl py-3 px-5 text-sm font-bold text-gray-900 dark:text-white focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-500/5 outline-none transition-all placeholder:text-gray-300 dark:placeholder:text-gray-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[9px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] transition-colors">Start Time</label>
                    <input
                      type="time"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="w-full bg-gray-50 dark:bg-white/5 border border-transparent dark:border-white/5 rounded-xl py-3 px-5 text-sm font-bold text-gray-900 dark:text-white focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-500/5 outline-none transition-all"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[9px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] transition-colors">End Time</label>
                    <input
                      type="time"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="w-full bg-gray-50 dark:bg-white/5 border border-transparent dark:border-white/5 rounded-xl py-3 px-5 text-sm font-bold text-gray-900 dark:text-white focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-500/5 outline-none transition-all"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-blue-600 text-white rounded-xl py-4 font-bold text-base hover:bg-blue-700 transition-all shadow-2xl shadow-blue-600/20 active:scale-[0.98]"
                >
                  Add to Schedule
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
