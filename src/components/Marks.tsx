import { useState, useEffect, FormEvent } from 'react';
import { useAuth, useTheme } from '../App';
import { Mark, MarkComponent } from '../types';
import { Plus, Trash2, GraduationCap, TrendingUp, BarChart2, X, Settings2, Edit2, Award, Target, BookOpen } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LineChart, Line, Legend } from 'recharts';
import { cn } from '../lib/utils';
import { calculateTotalMark } from '../lib/marks';

export function Marks() {
  const { user } = useAuth();
  const { isDarkMode } = useTheme();
  const [marks, setMarks] = useState<Mark[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [editingMark, setEditingMark] = useState<Mark | null>(null);
  const [selectedSubjectForGraph, setSelectedSubjectForGraph] = useState<Mark | null>(null);
  const [loading, setLoading] = useState(true);

  // Form state
  const [subject, setSubject] = useState('');
  const [semester, setSemester] = useState('1');
  const [assessmentType, setAssessmentType] = useState('CAT');
  const [assessmentName, setAssessmentName] = useState('CAT 1');
  const [score, setScore] = useState('0');
  const [total, setTotal] = useState('50');
  const [weightage, setWeightage] = useState('15');
  const [classAvg, setClassAvg] = useState('0');

  const fetchMarks = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const res = await fetch('/api/data/marks', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (Array.isArray(data)) {
        setMarks(data);
      }
      setLoading(false);
    } catch (error) {
      console.error('Error fetching marks:', error);
    }
  };

  useEffect(() => {
    if (user) {
      fetchTasks();
    }
  }, [user]);

  const fetchTasks = () => {
    fetchMarks();
  };

  const resetForm = () => {
    setSubject('');
    setSemester('1');
    setAssessmentType('CAT');
    setAssessmentName('CAT 1');
    setScore('0');
    setTotal('50');
    setWeightage('15');
    setClassAvg('0');
    setEditingMark(null);
  };

  const handleTypeChange = (type: string) => {
    setAssessmentType(type);
    if (type === 'CAT') {
      setAssessmentName('CAT 1');
      setTotal('50');
      setWeightage('15');
    } else if (type === 'FAT') {
      setAssessmentName('FAT');
      setTotal('100');
      setWeightage('40');
    } else if (type === 'Quiz' || type === 'Project') {
      setAssessmentName(type + ' 1');
      setTotal('100');
      setWeightage('30'); // Default for internal components
    } else {
      setAssessmentName('Other');
      setTotal('100');
      setWeightage('10');
    }
  };

  const handleEditAssessment = (mark: Mark, assessment: MarkComponent) => {
    setEditingMark(mark);
    setSubject(mark.subject);
    setSemester(mark.semester);
    setAssessmentType(assessment.type);
    setAssessmentName(assessment.name);
    setScore(assessment.score.toString());
    setTotal(assessment.total.toString());
    setWeightage(assessment.weightage.toString());
    setClassAvg(assessment.classAvg.toString());
    setIsAdding(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !subject.trim()) return;

    const token = localStorage.getItem('token');
    const body = {
      subject,
      semester,
      assessment: {
        type: assessmentType,
        name: assessmentName,
        score: Number(score),
        total: Number(total),
        weightage: Number(weightage),
        classAvg: Number(classAvg)
      }
    };

    try {
      await fetch('/api/data/marks', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(body)
      });
      
      resetForm();
      setIsAdding(false);
      fetchMarks();
    } catch (error) {
      console.error('Error saving mark:', error);
    }
  };

  const deleteMark = async (id: string) => {
    const token = localStorage.getItem('token');
    try {
      await fetch(`/api/data/marks/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchMarks();
    } catch (error) {
      console.error('Error deleting mark:', error);
    }
  };

  const chartData = marks.map(m => {
    const total = calculateTotalMark(m);
    const data: any = {
      name: m.subject,
      percentage: total,
    };
    m.assessments.forEach(a => {
      data[a.name] = (a.score / a.total) * a.weightage;
    });
    return data;
  });

  const semesterData = Array.from(new Set(marks.map(m => m.semester))).sort().map(sem => {
    const semMarks = marks.filter(m => m.semester === sem);
    const avg = semMarks.reduce((acc, m) => acc + calculateTotalMark(m), 0) / semMarks.length;
    return {
      semester: `Sem ${sem}`,
      average: Number(avg.toFixed(1))
    };
  });

  const stats = {
    average: marks.length > 0 ? marks.reduce((acc, m) => acc + calculateTotalMark(m), 0) / marks.length : 0,
    highest: marks.length > 0 ? Math.max(...marks.map(m => calculateTotalMark(m))) : 0,
    lowest: marks.length > 0 ? Math.min(...marks.map(m => calculateTotalMark(m))) : 0,
    total: marks.length
  };

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900 dark:text-white mb-1 transition-colors">Academic Performance</h1>
          <p className="text-xs text-gray-500 dark:text-gray-400 transition-colors">Track your grades and progress across subjects.</p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setIsAdding(true);
          }}
          className="bg-blue-600 text-white px-4 py-2 rounded-xl font-medium flex items-center gap-2 hover:bg-blue-700 transition-colors shadow-lg shadow-blue-100 dark:shadow-none text-xs"
        >
          <Plus className="w-4 h-4" />
          Add Marks
        </button>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: 'Average Score', value: `${stats.average.toFixed(1)}`, icon: TrendingUp, color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-50 dark:bg-blue-600/10' },
          { label: 'Highest Score', value: `${stats.highest.toFixed(1)}`, icon: Award, color: 'text-green-600 dark:text-green-400', bg: 'bg-green-50 dark:bg-green-600/10' },
          { label: 'Lowest Score', value: `${stats.lowest.toFixed(1)}`, icon: Target, color: 'text-orange-600 dark:text-orange-400', bg: 'bg-orange-50 dark:bg-orange-600/10' },
          { label: 'Total Subjects', value: stats.total, icon: BookOpen, color: 'text-purple-600 dark:text-purple-400', bg: 'bg-purple-50 dark:bg-purple-600/10' },
        ].map((stat, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-white dark:bg-[#111114] p-4 rounded-[24px] border border-gray-50 dark:border-white/5 shadow-sm flex items-center gap-3 transition-colors"
          >
            <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center transition-colors", stat.bg, stat.color)}>
              <stat.icon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[9px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest transition-colors">{stat.label}</p>
              <p className="text-lg font-bold text-gray-900 dark:text-white transition-colors">{stat.value}</p>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Chart Section */}
        <div className="lg:col-span-2 bg-white dark:bg-[#111114] p-6 rounded-[32px] shadow-sm border border-gray-50 dark:border-white/5 transition-colors">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-blue-50 dark:bg-blue-600/10 rounded-xl flex items-center justify-center text-blue-600 dark:text-blue-400 transition-colors">
              <BarChart2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white transition-colors">Subject-wise Comparison</h3>
              <p className="text-[9px] font-medium text-gray-400 dark:text-gray-500 uppercase tracking-widest transition-colors">Overall Performance</p>
            </div>
          </div>
          <div className="h-[250px] w-full">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? "#ffffff05" : "#f1f5f9"} />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: isDarkMode ? '#4b5563' : '#94a3b8', fontSize: 10, fontWeight: 700 }}
                    angle={-45}
                    textAnchor="end"
                    interval={0}
                    dy={10}
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: isDarkMode ? '#4b5563' : '#94a3b8', fontSize: 10, fontWeight: 700 }}
                    domain={[0, 100]}
                  />
                  <Tooltip 
                    cursor={{ fill: isDarkMode ? '#ffffff05' : '#f8fafc' }}
                    contentStyle={{ 
                      borderRadius: '24px', 
                      border: isDarkMode ? '1px solid rgba(255,255,255,0.05)' : 'none', 
                      backgroundColor: isDarkMode ? '#111114' : '#ffffff',
                      color: isDarkMode ? '#ffffff' : '#000000',
                      boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)',
                      padding: '20px'
                    }}
                    itemStyle={{ fontSize: '14px', fontWeight: 'bold' }}
                    labelStyle={{ color: isDarkMode ? '#6b7280' : '#64748b', marginBottom: '8px', fontSize: '10px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em' }}
                    formatter={(value: number, name: string) => {
                      const labels: any = {
                        percentage: 'Total',
                        cat1: 'CAT 1',
                        cat2: 'CAT 2',
                        fat: 'FAT',
                        additional: 'Additional'
                      };
                      return [`${value.toFixed(1)}%`, labels[name] || name];
                    }}
                  />
                  <Legend verticalAlign="top" align="right" iconType="circle" wrapperStyle={{ paddingBottom: '30px' }} />
                  <Bar dataKey="percentage" name="Total" radius={[12, 12, 0, 0]} barSize={48}>
                    {chartData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-gray-400 dark:text-gray-600 transition-colors">
                <TrendingUp className="w-12 h-12 mb-4 opacity-10" />
                <p className="font-bold uppercase tracking-widest text-xs">No marks data available</p>
              </div>
            )}
          </div>
        </div>

        {/* Semester Progress Chart */}
        <div className="bg-white dark:bg-[#111114] p-6 rounded-[32px] shadow-sm border border-gray-50 dark:border-white/5 transition-colors">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-purple-50 dark:bg-purple-600/10 rounded-xl flex items-center justify-center text-purple-600 dark:text-purple-400 transition-colors">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white transition-colors">Progress</h3>
              <p className="text-[9px] font-medium text-gray-400 dark:text-gray-500 uppercase tracking-widest transition-colors">Semester Trends</p>
            </div>
          </div>
          <div className="h-[250px] w-full">
            {semesterData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={semesterData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? "#ffffff05" : "#f1f5f9"} />
                  <XAxis 
                    dataKey="semester" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: isDarkMode ? '#4b5563' : '#94a3b8', fontSize: 10, fontWeight: 700 }}
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: isDarkMode ? '#4b5563' : '#94a3b8', fontSize: 10, fontWeight: 700 }}
                    domain={[0, 100]}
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
                  <Line 
                    type="monotone" 
                    dataKey="average" 
                    stroke="#8b5cf6" 
                    strokeWidth={4} 
                    dot={{ fill: '#8b5cf6', strokeWidth: 2, r: 6 }}
                    activeDot={{ r: 8 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-gray-400 dark:text-gray-600 transition-colors">
                <p className="font-bold uppercase tracking-widest text-xs">Not enough data</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Marks List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {marks.map((mark) => {
          const total = calculateTotalMark(mark);
          const totalClassAvg = mark.assessments.reduce((acc, curr) => {
            return acc + (curr.classAvg / curr.total) * curr.weightage;
          }, 0);

          return (
            <motion.div
              key={mark.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-[#111114] p-5 rounded-[24px] shadow-sm border border-gray-50 dark:border-white/5 group relative transition-colors"
            >
              <div className="absolute top-5 right-5 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-all">
                <button 
                  onClick={() => setSelectedSubjectForGraph(mark)}
                  className="p-1.5 text-gray-300 dark:text-gray-600 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-500/10 rounded-lg transition-all"
                  title="View Details"
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                </button>
                <button 
                  onClick={() => deleteMark(mark.id)}
                  className="p-1.5 text-gray-300 dark:text-gray-600 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-all"
                  title="Delete"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-gray-50 dark:bg-white/5 rounded-xl flex items-center justify-center text-gray-400 dark:text-gray-500 transition-colors">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-base font-bold text-gray-900 dark:text-white transition-colors">{mark.subject}</h4>
                  <p className="text-[9px] text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] font-black transition-colors">Semester {mark.semester}</p>
                </div>
              </div>
              
              <div className="space-y-3 mb-6">
                {mark.assessments.map((comp, idx) => (
                  <div key={idx} className="space-y-1.5 group/item relative pr-5">
                    <button 
                      onClick={() => handleEditAssessment(mark, comp)}
                      className="absolute right-0 top-0 p-1 text-gray-300 dark:text-gray-600 hover:text-blue-500 opacity-0 group-hover/item:opacity-100 transition-all"
                    >
                      <Edit2 className="w-2.5 h-2.5" />
                    </button>
                    <div className="flex justify-between text-[10px] font-bold">
                      <span className="text-gray-500 dark:text-gray-400 transition-colors">{comp.name} ({comp.weightage}%)</span>
                      <span className="text-gray-900 dark:text-white transition-colors">{comp.score}/{comp.total}</span>
                    </div>
                    <div className="flex justify-between text-[8px] font-bold">
                      <span className="text-gray-300 dark:text-gray-600 transition-colors">Class Avg: {comp.classAvg}</span>
                      <span className="text-blue-500 dark:text-blue-400 transition-colors">{((comp.score / comp.total) * comp.weightage).toFixed(1)}</span>
                    </div>
                    <div className="h-1 bg-gray-50 dark:bg-white/5 rounded-full overflow-hidden">
                      <motion.div 
                        className="h-full bg-blue-500"
                        initial={{ width: 0 }}
                        animate={{ width: `${(comp.score / comp.total) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-end justify-between pt-4 border-t border-gray-50 dark:border-white/5 transition-colors">
                <div>
                  <p className="text-2xl font-black text-gray-900 dark:text-white transition-colors">{total.toFixed(1)}</p>
                  <p className="text-[9px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest transition-colors">Total Weightage</p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-blue-600 dark:text-blue-400 transition-colors">{totalClassAvg.toFixed(1)}</p>
                  <p className="text-[9px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest transition-colors">Class Avg</p>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Add Marks Modal */}
      <AnimatePresence>
        {isAdding && (
          <div className="fixed inset-0 bg-black/40 dark:bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white dark:bg-[#111114] rounded-[32px] p-6 w-full max-w-xl shadow-2xl overflow-y-auto max-h-[90vh] border border-gray-50 dark:border-white/5 transition-colors relative"
            >
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white transition-colors">
                    {editingMark ? 'Edit Marks' : 'Add Assessment'}
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Record your academic achievements.</p>
                </div>
                <button onClick={() => {
                  setIsAdding(false);
                  setEditingMark(null);
                }} className="w-10 h-10 flex items-center justify-center hover:bg-gray-50 dark:hover:bg-white/5 rounded-xl transition-colors">
                  <X className="w-5 h-5 text-gray-400 dark:text-gray-500" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[9px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] transition-colors">Subject Name</label>
                    <input
                      autoFocus
                      type="text"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="e.g. Mathematics"
                      className="w-full bg-gray-50 dark:bg-white/5 border border-transparent dark:border-white/5 rounded-xl py-3 px-5 text-sm font-bold text-gray-900 dark:text-white focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-500/5 outline-none transition-all placeholder:text-gray-300 dark:placeholder:text-gray-600"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[9px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] transition-colors">Semester</label>
                    <div className="relative">
                      <select
                        value={semester}
                        onChange={(e) => setSemester(e.target.value)}
                        className="w-full bg-gray-50 dark:bg-[#1a1a1e] border border-transparent dark:border-white/10 rounded-xl py-3 px-5 text-sm font-bold text-gray-900 dark:text-white focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-500/5 outline-none transition-all appearance-none cursor-pointer"
                      >
                        {[1, 2, 3, 4, 5, 6, 7, 8].map(s => (
                          <option key={s} value={s} className="bg-white dark:bg-[#1a1a1e] text-gray-900 dark:text-white">Semester {s}</option>
                        ))}
                      </select>
                      <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                        <GraduationCap className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-gray-50 dark:bg-white/5 p-6 rounded-[24px] space-y-6 transition-colors border border-transparent dark:border-white/5">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[9px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] transition-colors">Assessment Type</label>
                      <div className="relative">
                        <select
                          value={assessmentType}
                          onChange={(e) => handleTypeChange(e.target.value)}
                          className="w-full bg-white dark:bg-[#1a1a1e] border border-transparent dark:border-white/10 rounded-xl py-3 px-5 text-sm font-bold text-gray-900 dark:text-white focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-500/5 outline-none transition-all appearance-none cursor-pointer"
                        >
                          <option value="CAT" className="bg-white dark:bg-[#1a1a1e] text-gray-900 dark:text-white">CAT (15%)</option>
                          <option value="Quiz" className="bg-white dark:bg-[#1a1a1e] text-gray-900 dark:text-white">Quiz</option>
                          <option value="Project" className="bg-white dark:bg-[#1a1a1e] text-gray-900 dark:text-white">Project</option>
                          <option value="FAT" className="bg-white dark:bg-[#1a1a1e] text-gray-900 dark:text-white">FAT (40%)</option>
                          <option value="Other" className="bg-white dark:bg-[#1a1a1e] text-gray-900 dark:text-white">Other</option>
                        </select>
                        <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                          <Target className="w-3.5 h-3.5" />
                        </div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[9px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] transition-colors">Assessment Name</label>
                      <input
                        type="text"
                        value={assessmentName}
                        onChange={(e) => setAssessmentName(e.target.value)}
                        placeholder="e.g. CAT 1"
                        className="w-full bg-white dark:bg-gray-900 border border-transparent dark:border-white/5 rounded-xl py-3 px-5 text-sm font-bold text-gray-900 dark:text-white focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-500/5 outline-none transition-all placeholder:text-gray-300 dark:placeholder:text-gray-600"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-4">
                    <div className="space-y-2">
                      <label className="text-[9px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] transition-colors">Score</label>
                      <input
                        type="number"
                        value={score}
                        onChange={(e) => setScore(e.target.value)}
                        className="w-full bg-white dark:bg-gray-900 border border-transparent dark:border-white/5 rounded-lg py-2 px-3 text-sm font-bold text-gray-900 dark:text-white focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-500/5 outline-none transition-all"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[9px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] transition-colors">Total</label>
                      <input
                        type="number"
                        value={total}
                        onChange={(e) => setTotal(e.target.value)}
                        className="w-full bg-white dark:bg-gray-900 border border-transparent dark:border-white/5 rounded-lg py-2 px-3 text-sm font-bold text-gray-900 dark:text-white focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-500/5 outline-none transition-all"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[9px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] transition-colors">Weight %</label>
                      <input
                        type="number"
                        value={weightage}
                        onChange={(e) => setWeightage(e.target.value)}
                        className="w-full bg-white dark:bg-gray-900 border border-transparent dark:border-white/5 rounded-lg py-2 px-3 text-sm font-bold text-gray-900 dark:text-white focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-500/5 outline-none transition-all"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[9px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] transition-colors">Class Avg</label>
                      <input
                        type="number"
                        value={classAvg}
                        onChange={(e) => setClassAvg(e.target.value)}
                        className="w-full bg-white dark:bg-gray-900 border border-transparent dark:border-white/5 rounded-lg py-2 px-3 text-sm font-bold text-gray-900 dark:text-white focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-500/5 outline-none transition-all"
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-blue-600 text-white rounded-xl py-4 font-bold text-base hover:bg-blue-700 transition-all shadow-2xl shadow-blue-600/20 active:scale-[0.98]"
                >
                  {editingMark ? 'Update Assessment' : 'Save Assessment'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Subject Details Modal */}
      <AnimatePresence>
        {selectedSubjectForGraph && (
          <div className="fixed inset-0 bg-black/40 dark:bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white dark:bg-[#111114] rounded-[32px] p-6 w-full max-w-2xl shadow-2xl border border-gray-50 dark:border-white/5 transition-colors relative"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-50 dark:bg-blue-600/10 rounded-xl flex items-center justify-center text-blue-600 dark:text-blue-400 transition-colors">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white transition-colors">
                      {selectedSubjectForGraph.subject} Analysis
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Performance tracking with class average.</p>
                  </div>
                </div>
                <button onClick={() => setSelectedSubjectForGraph(null)} className="w-10 h-10 flex items-center justify-center hover:bg-gray-50 dark:hover:bg-white/5 rounded-xl transition-colors">
                  <X className="w-5 h-5 text-gray-400 dark:text-gray-500" />
                </button>
              </div>

              <div className="h-[250px] w-full mb-6">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart 
                    data={selectedSubjectForGraph.assessments.map(a => ({
                      name: a.name,
                      score: Number(((a.score / a.total) * 100).toFixed(1)),
                      classAvg: Number(((a.classAvg / a.total) * 100).toFixed(1))
                    }))}
                    margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? "#ffffff05" : "#f1f5f9"} />
                    <XAxis 
                      dataKey="name" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: isDarkMode ? '#4b5563' : '#94a3b8', fontSize: 10, fontWeight: 700 }}
                    />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: isDarkMode ? '#4b5563' : '#94a3b8', fontSize: 10, fontWeight: 700 }}
                      domain={[0, 100]}
                    />
                    <Tooltip 
                      cursor={{ fill: isDarkMode ? '#ffffff05' : '#f8fafc' }}
                      contentStyle={{ 
                        backgroundColor: isDarkMode ? '#111114' : '#fff', 
                        borderRadius: '16px', 
                        border: isDarkMode ? '1px solid rgba(255,255,255,0.05)' : 'none',
                        boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)',
                        padding: '12px'
                      }}
                      itemStyle={{ fontSize: '12px', fontWeight: 'bold' }}
                      labelStyle={{ color: isDarkMode ? '#6b7280' : '#64748b', marginBottom: '4px', fontSize: '9px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em' }}
                    />
                    <Legend verticalAlign="top" align="right" iconType="circle" wrapperStyle={{ paddingBottom: '20px', fontSize: '10px' }} />
                    <Bar 
                      dataKey="score" 
                      name="My Score" 
                      fill="#3b82f6" 
                      radius={[4, 4, 0, 0]} 
                      barSize={24}
                      animationDuration={1500}
                    />
                    <Bar 
                      dataKey="classAvg" 
                      name="Class Average" 
                      fill={isDarkMode ? "#ffffff10" : "#e2e8f0"} 
                      radius={[4, 4, 0, 0]} 
                      barSize={24}
                      animationDuration={1500}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="p-4 bg-gray-50 dark:bg-white/5 rounded-[24px] border border-transparent dark:border-white/5">
                  <p className="text-[9px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-0.5">Total Weightage</p>
                  <p className="text-xl font-black text-gray-900 dark:text-white">{calculateTotalMark(selectedSubjectForGraph).toFixed(1)}%</p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-white/5 rounded-[24px] border border-transparent dark:border-white/5">
                  <p className="text-[9px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-0.5">Class Avg Total</p>
                  <p className="text-xl font-black text-blue-600 dark:text-blue-400">
                    {selectedSubjectForGraph.assessments.reduce((acc, curr) => acc + (curr.classAvg / curr.total) * curr.weightage, 0).toFixed(1)}%
                  </p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-white/5 rounded-[24px] border border-transparent dark:border-white/5">
                  <p className="text-[9px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-0.5">Assessments</p>
                  <p className="text-xl font-black text-gray-900 dark:text-white">{selectedSubjectForGraph.assessments.length}</p>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
