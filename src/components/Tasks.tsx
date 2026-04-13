import { useState, useEffect, FormEvent } from 'react';
import { useAuth, useTheme } from '../App';
import { Task, Priority } from '../types';
import { 
  Plus, 
  Trash2, 
  CheckCircle2, 
  Circle, 
  Clock, 
  AlertCircle,
  Filter,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

export function Tasks() {
  const { user } = useAuth();
  const { isDarkMode } = useTheme();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [loading, setLoading] = useState(true);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [deadline, setDeadline] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');

  const fetchTasks = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const res = await fetch('/api/data/tasks', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (Array.isArray(data)) {
        setTasks(data);
      }
      setLoading(false);
    } catch (error) {
      console.error('Error fetching tasks:', error);
    }
  };

  useEffect(() => {
    if (user) {
      fetchTasks();
    }
  }, [user]);

  const addTask = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !title.trim()) return;

    const token = localStorage.getItem('token');
    try {
      await fetch('/api/data/tasks', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          title,
          description,
          deadline: deadline ? new Date(deadline).toISOString() : null,
          priority,
          status: 'pending',
        })
      });
      setTitle('');
      setDescription('');
      setDeadline('');
      setPriority('medium');
      setIsAdding(false);
      fetchTasks();
    } catch (error) {
      console.error('Error adding task:', error);
    }
  };

  const toggleTask = async (task: Task) => {
    const token = localStorage.getItem('token');
    try {
      await fetch(`/api/data/tasks/${task.id}`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          status: task.status === 'pending' ? 'completed' : 'pending'
        })
      });
      fetchTasks();
    } catch (error) {
      console.error('Error updating task:', error);
    }
  };

  const deleteTask = async (id: string) => {
    const token = localStorage.getItem('token');
    try {
      await fetch(`/api/data/tasks/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchTasks();
    } catch (error) {
      console.error('Error deleting task:', error);
    }
  };

  const filteredTasks = tasks.filter(t => {
    if (filter === 'all') return true;
    return t.status === filter;
  });

  const priorityColors = {
    low: 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400',
    medium: 'bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400',
    high: 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400'
  };

  return (
    <div className="space-y-6 h-full flex flex-col">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900 dark:text-white mb-1 transition-colors">Tasks</h1>
          <p className="text-xs text-gray-500 dark:text-gray-400 transition-colors">Manage your study goals and deadlines.</p>
        </div>
        <button
          onClick={() => setIsAdding(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-xl font-medium flex items-center gap-2 hover:bg-blue-700 transition-colors shadow-lg shadow-blue-100 dark:shadow-none text-xs"
        >
          <Plus className="w-4 h-4" />
          New Task
        </button>
      </div>

      <div className="flex items-center gap-3 border-b border-gray-100 dark:border-white/5 pb-3 transition-colors">
        {(['all', 'pending', 'completed'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-bold transition-all",
              filter === f 
                ? "bg-white dark:bg-[#111114] text-gray-900 dark:text-white shadow-sm border border-gray-50 dark:border-white/10" 
                : "text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            )}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto pr-2 custom-scrollbar">
        <AnimatePresence mode="popLayout">
          {filteredTasks.map((task) => (
            <motion.div
              key={task.id}
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={cn(
                "bg-white dark:bg-[#111114] p-4 rounded-2xl shadow-sm border border-gray-50 dark:border-white/5 flex items-center gap-4 group transition-all",
                task.status === 'completed' && "opacity-60 grayscale-[0.5]"
              )}
            >
              <button 
                onClick={() => toggleTask(task)}
                className="shrink-0 transition-transform active:scale-90"
              >
                {task.status === 'completed' ? (
                  <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
                    <CheckCircle2 className="w-3 h-3 text-white" />
                  </div>
                ) : (
                  <div className="w-5 h-5 border-2 border-gray-200 dark:border-white/10 rounded-full hover:border-blue-500 dark:hover:border-blue-400 transition-colors" />
                )}
              </button>

              <div className="flex-1 min-w-0">
                <h3 className={cn(
                  "text-base font-bold text-gray-900 dark:text-white truncate mb-0.5 transition-colors",
                  task.status === 'completed' && "line-through text-gray-400 dark:text-gray-500"
                )}>
                  {task.title}
                </h3>
                <div className="flex items-center gap-3">
                  {task.deadline && (
                    <div className="flex items-center gap-1 text-[9px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider transition-colors">
                      <Clock className="w-2.5 h-2.5" />
                      {new Date(task.deadline).toLocaleDateString()}
                    </div>
                  )}
                  <span className={cn(
                    "text-[8px] font-black uppercase tracking-[0.1em] px-1.5 py-0.5 rounded-md transition-colors",
                    priorityColors[task.priority]
                  )}>
                    {task.priority}
                  </span>
                </div>
              </div>

              <button 
                onClick={() => deleteTask(task.id)}
                className="p-1.5 text-gray-300 dark:text-gray-600 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-all opacity-0 group-hover:opacity-100"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>

        {!loading && filteredTasks.length === 0 && (
          <div className="h-64 flex flex-col items-center justify-center text-gray-400 dark:text-gray-600 transition-colors">
            <AlertCircle className="w-12 h-12 mb-4 opacity-10" />
            <p className="font-bold uppercase tracking-widest text-xs">No tasks found</p>
          </div>
        )}
      </div>

      {/* Add Task Modal */}
      <AnimatePresence>
        {isAdding && (
          <div className="fixed inset-0 bg-black/40 dark:bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white dark:bg-[#111114] rounded-[32px] p-6 w-full max-w-xl shadow-2xl border border-gray-50 dark:border-white/5 transition-colors relative overflow-hidden"
            >
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white transition-colors">New Task</h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Add a new goal to your list.</p>
                </div>
                <button onClick={() => setIsAdding(false)} className="w-10 h-10 flex items-center justify-center hover:bg-gray-50 dark:hover:bg-white/5 rounded-xl transition-colors">
                  <X className="w-5 h-5 text-gray-400 dark:text-gray-500" />
                </button>
              </div>

              <form onSubmit={addTask} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[9px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] transition-colors">Task Title</label>
                  <input
                    autoFocus
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="What needs to be done?"
                    className="w-full bg-gray-50 dark:bg-white/5 border border-transparent dark:border-white/5 rounded-xl py-3 px-5 text-sm font-bold text-gray-900 dark:text-white focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-500/5 outline-none transition-all placeholder:text-gray-300 dark:placeholder:text-gray-600"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[9px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] transition-colors">Deadline</label>
                    <input
                      type="date"
                      value={deadline}
                      onChange={(e) => setDeadline(e.target.value)}
                      className="w-full bg-gray-50 dark:bg-white/5 border border-transparent dark:border-white/5 rounded-xl py-3 px-5 text-sm font-bold text-gray-900 dark:text-white focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-500/5 outline-none transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[9px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] transition-colors">Priority</label>
                    <div className="relative">
                      <select
                        value={priority}
                        onChange={(e) => setPriority(e.target.value as Priority)}
                        className="w-full bg-gray-50 dark:bg-[#1a1a1e] border border-transparent dark:border-white/10 rounded-xl py-3 px-5 text-sm font-bold text-gray-900 dark:text-white focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-500/5 outline-none transition-all appearance-none cursor-pointer"
                      >
                        <option value="low" className="bg-white dark:bg-[#1a1a1e] text-gray-900 dark:text-white">Low Priority</option>
                        <option value="medium" className="bg-white dark:bg-[#1a1a1e] text-gray-900 dark:text-white">Medium Priority</option>
                        <option value="high" className="bg-white dark:bg-[#1a1a1e] text-gray-900 dark:text-white">High Priority</option>
                      </select>
                      <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                        <Filter className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[9px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] transition-colors">Description</label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Add some details..."
                    className="w-full bg-gray-50 dark:bg-white/5 border border-transparent dark:border-white/5 rounded-xl py-3 px-5 min-h-[100px] text-sm font-bold text-gray-900 dark:text-white focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-500/5 outline-none transition-all resize-none placeholder:text-gray-300 dark:placeholder:text-gray-600"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-blue-600 text-white rounded-xl py-4 font-bold text-base hover:bg-blue-700 transition-all shadow-2xl shadow-blue-600/20 active:scale-[0.98]"
                >
                  Create Task
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
