import { useState, useEffect, FormEvent } from 'react';
import { useAuth, useTheme } from '../App';
import { Resource } from '../types';
import { Youtube, Search, Play, BookOpen, ExternalLink, X, Plus, Trash2, ChevronRight, FileText, Globe } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

export function Resources() {
  const { user } = useAuth();
  const { isDarkMode } = useTheme();
  const [resources, setResources] = useState<Resource[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState<'videos' | 'pyq'>('videos');
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
  const [selectedPyqSubject, setSelectedPyqSubject] = useState<string | null>(null);
  const [selectedVideo, setSelectedVideo] = useState<Resource | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form state
  const [type, setType] = useState<'video' | 'pyq'>('video');
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [module, setModule] = useState('');
  const [url, setUrl] = useState('');
  const [isGlobal, setIsGlobal] = useState(false);

  const fetchResources = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/data/resources', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (Array.isArray(data)) {
        setResources(data);
      }
    } catch (error) {
      console.error('Error fetching resources:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResources();
  }, []);

  const handleAddResource = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/data/resources', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ type, title, subject, module, url, isGlobal })
      });
      if (res.ok) {
        setIsModalOpen(false);
        fetchResources();
        // Reset form
        setTitle('');
        setSubject('');
        setModule('');
        setUrl('');
        setIsGlobal(false);
      }
    } catch (error) {
      console.error('Error adding resource:', error);
    }
  };

  const handleDeleteResource = async (id: string) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/data/resources/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) fetchResources();
    } catch (error) {
      console.error('Error deleting resource:', error);
    }
  };

  const filteredResources = resources.filter(r => 
    (r.title.toLowerCase().includes(search.toLowerCase()) || 
     r.subject.toLowerCase().includes(search.toLowerCase())) &&
    r.type === (activeSection === 'videos' ? 'video' : 'pyq')
  );

  const subjects = Array.from(new Set(resources.filter(r => r.type === 'video').map(r => r.subject))) as string[];
  const pyqSubjects = Array.from(new Set(resources.filter(r => r.type === 'pyq').map(r => r.subject))) as string[];

  const getYoutubeId = (url: string) => {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
  };

  return (
    <div className="space-y-6 h-full flex flex-col">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900 dark:text-white mb-1 transition-colors">Resources</h1>
          <p className="text-xs text-gray-500 dark:text-gray-400 transition-colors">Access curated videos and previous year questions.</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => { setType(activeSection === 'videos' ? 'video' : 'pyq'); setIsModalOpen(true); }}
            className="bg-blue-600 text-white px-4 py-2 rounded-xl font-bold flex items-center gap-2 hover:bg-blue-700 transition-all shadow-lg shadow-blue-100 dark:shadow-none text-xs"
          >
            <Plus className="w-4 h-4" /> Add {activeSection === 'videos' ? 'Video' : 'PYQ'}
          </button>
        </div>
      </div>

      <div className="flex gap-3 p-1 bg-gray-100 dark:bg-white/5 rounded-xl w-fit transition-colors">
        <button 
          onClick={() => { setActiveSection('videos'); setSelectedSubject(null); setSelectedPyqSubject(null); }}
          className={cn(
            "px-4 py-1.5 rounded-lg text-xs font-bold transition-all",
            activeSection === 'videos' 
              ? "bg-white dark:bg-[#111114] text-blue-600 dark:text-blue-400 shadow-sm border border-transparent dark:border-white/10" 
              : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
          )}
        >
          Videos
        </button>
        <button 
          onClick={() => { setActiveSection('pyq'); setSelectedSubject(null); setSelectedPyqSubject(null); }}
          className={cn(
            "px-4 py-1.5 rounded-lg text-xs font-bold transition-all",
            activeSection === 'pyq' 
              ? "bg-white dark:bg-[#111114] text-blue-600 dark:text-blue-400 shadow-sm border border-transparent dark:border-white/10" 
              : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
          )}
        >
          PYQs
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-gray-500 transition-colors" />
        <input 
          type="text"
          placeholder="Search resources..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-white dark:bg-[#111114] border border-gray-100 dark:border-white/5 rounded-2xl py-4 pl-12 pr-4 text-sm font-medium focus:ring-4 focus:ring-blue-500/5 outline-none transition-all transition-colors"
        />
      </div>   

      <div className="flex-1 overflow-y-auto">
        {activeSection === 'videos' ? (
          !selectedSubject ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {subjects.filter(s => s.toLowerCase().includes(search.toLowerCase())).map(subject => (
                <motion.div
                  key={subject}
                  whileHover={{ y: -5 }}
                  onClick={() => setSelectedSubject(subject)}
                  className="bg-white dark:bg-[#111114] p-5 rounded-2xl shadow-sm border border-gray-50 dark:border-white/5 cursor-pointer group hover:border-blue-500/20 dark:hover:border-blue-500/20 transition-all"
                >
                  <div className="w-12 h-12 bg-blue-50 dark:bg-blue-600/10 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-blue-600 group-hover:text-white transition-all">
                    <Youtube className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1 transition-colors">{subject}</h3>
                  <p className="text-gray-500 dark:text-gray-400 text-xs font-medium mb-6 transition-colors">
                    {resources.filter(r => r.subject === subject && r.type === 'video').length} Videos available
                  </p>
                  <div className="flex items-center text-blue-600 dark:text-blue-400 font-black text-[10px] uppercase tracking-widest gap-2 group-hover:gap-3 transition-all">
                    View Modules <ChevronRight className="w-3 h-3" />
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="space-y-6">
              <button 
                onClick={() => setSelectedSubject(null)}
                className="text-[9px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] hover:text-blue-600 dark:hover:text-blue-400 transition-colors flex items-center gap-2"
              >
                ← Back to Subjects
              </button>
              <h2 className="text-2xl font-black text-gray-900 dark:text-white transition-colors">{selectedSubject}</h2>
              
              {Array.from(new Set(resources.filter(r => r.subject === selectedSubject && r.type === 'video').map(r => r.module || 'General'))).map(moduleName => (
                <div key={moduleName} className="space-y-4">
                  <h4 className="text-[9px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.3em] ml-2 transition-colors">{moduleName}</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {resources
                      .filter(r => r.subject === selectedSubject && r.type === 'video' && (r.module || 'General') === moduleName)
                      .map(video => (
                        <motion.div
                          key={video._id}
                          whileHover={{ y: -5 }}
                          className="bg-white dark:bg-[#111114] rounded-2xl overflow-hidden shadow-sm border border-gray-50 dark:border-white/5 group flex flex-col transition-colors"
                        >
                          <div 
                            className="aspect-video relative cursor-pointer overflow-hidden"
                            onClick={() => setSelectedVideo(video)}
                          >
                            <img 
                              src={`https://img.youtube.com/vi/${getYoutubeId(video.url)}/maxresdefault.jpg`} 
                              alt={video.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                              referrerPolicy="no-referrer"
                            />
                            <div className="absolute inset-0 bg-black/20 group-hover:bg-black/40 transition-colors flex items-center justify-center">
                              <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center scale-90 group-hover:scale-100 transition-transform">
                                <Play className="w-6 h-6 text-white fill-current" />
                              </div>
                            </div>
                            <div className="absolute top-4 left-4 flex flex-col gap-2">
                              {video.isGlobal && (
                                <span className="bg-blue-600/90 backdrop-blur-md text-white text-[7px] font-black uppercase tracking-widest px-2 py-1 rounded-full flex items-center gap-1">
                                  <Globe className="w-2 h-2" /> Global
                                </span>
                              )}
                              <span className={cn(
                                "backdrop-blur-md text-white text-[7px] font-black uppercase tracking-widest px-2 py-1 rounded-full w-fit",
                                video.creatorRole === 'admin' ? "bg-purple-600/90" : "bg-gray-600/90"
                              )}>
                                {video.creatorRole || 'User'}
                              </span>
                            </div>
                          </div>
                          <div className="p-4 flex-1 flex flex-col">
                            <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-4 line-clamp-2 transition-colors leading-tight">{video.title}</h3>
                            <div className="flex items-center justify-between mt-auto pt-4 border-t border-gray-50 dark:border-white/5 transition-colors">
                              <button 
                                onClick={() => setSelectedVideo(video)}
                                className="text-[9px] font-black text-blue-600 dark:text-blue-400 uppercase tracking-widest hover:text-blue-700 dark:hover:text-blue-300 transition-colors"
                              >
                                Watch Now
                              </button>
                              {(user?.role === 'admin' || video.userId === user?.userId) && (
                                <button 
                                  onClick={() => handleDeleteResource(video._id)}
                                  className="p-1.5 text-gray-300 dark:text-gray-600 hover:text-red-500 dark:hover:text-red-500/20 rounded-lg transition-all"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        </motion.div>
                      ))}
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          !selectedPyqSubject ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {pyqSubjects.filter(s => s.toLowerCase().includes(search.toLowerCase())).map(subject => (
                <motion.div
                  key={subject}
                  whileHover={{ y: -5 }}
                  onClick={() => setSelectedPyqSubject(subject)}
                  className="bg-white dark:bg-[#111114] p-5 rounded-2xl shadow-sm border border-gray-50 dark:border-white/5 cursor-pointer group hover:border-purple-500/20 dark:hover:border-purple-500/20 transition-all"
                >
                  <div className="w-12 h-12 bg-purple-50 dark:bg-purple-600/10 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-purple-600 group-hover:text-white transition-all">
                    <BookOpen className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1 transition-colors">{subject}</h3>
                  <p className="text-gray-500 dark:text-gray-400 text-xs font-medium mb-6 transition-colors">
                    {resources.filter(r => r.subject === subject && r.type === 'pyq').length} Documents available
                  </p>
                  <div className="flex items-center text-purple-600 dark:text-purple-400 font-black text-[10px] uppercase tracking-widest gap-2 group-hover:gap-3 transition-all">
                    View Exams <ChevronRight className="w-3 h-3" />
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="space-y-6">
              <button 
                onClick={() => setSelectedPyqSubject(null)}
                className="text-[9px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] hover:text-purple-600 dark:hover:text-purple-400 transition-colors flex items-center gap-2"
              >
                ← Back to Subjects
              </button>
              <h2 className="text-2xl font-black text-gray-900 dark:text-white transition-colors">{selectedPyqSubject}</h2>
              
              {Array.from(new Set(resources.filter(r => r.subject === selectedPyqSubject && r.type === 'pyq').map(r => r.title))).map(examName => (
                <div key={examName} className="space-y-4">
                  <h4 className="text-[9px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.3em] ml-2 transition-colors">{examName}</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {resources
                      .filter(r => r.subject === selectedPyqSubject && r.type === 'pyq' && r.title === examName)
                      .map(pyq => (
                        <motion.div
                          key={pyq._id}
                          whileHover={{ y: -5 }}
                          className="bg-white dark:bg-[#111114] p-5 rounded-2xl shadow-sm border border-gray-50 dark:border-white/5 flex flex-col transition-colors"
                        >
                          <div className="w-12 h-12 bg-purple-50 dark:bg-purple-600/10 text-purple-600 dark:text-purple-400 rounded-xl flex items-center justify-center mb-6 transition-colors">
                            <FileText className="w-6 h-6" />
                          </div>
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                            {pyq.module && (
                              <span className="text-[8px] font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest bg-gray-50 dark:bg-white/5 px-2 py-1 rounded-full transition-colors">
                                {pyq.module}
                              </span>
                            )}
                            </div>
                            <span className={cn(
                              "text-[7px] font-black uppercase tracking-widest px-2 py-1 rounded-full transition-colors",
                              pyq.creatorRole === 'admin' 
                                ? "bg-purple-50 dark:bg-purple-600/10 text-purple-600 dark:text-purple-400" 
                                : "bg-gray-50 dark:bg-white/5 text-gray-400 dark:text-gray-500"
                            )}>
                              {pyq.creatorRole || 'User'}
                            </span>
                          </div>
                          <h3 className="text-base font-bold text-gray-900 dark:text-white mb-2 transition-colors leading-tight">{pyq.title}</h3>
                          {pyq.isGlobal && (
                            <p className="text-[9px] font-bold text-gray-400 dark:text-gray-500 flex items-center gap-1.5 mb-4 transition-colors uppercase tracking-wider">
                              <Globe className="w-3 h-3" /> Shared with everyone
                            </p>
                          )}
                          <div className="flex items-center justify-between pt-4 border-t border-gray-50 dark:border-white/5 mt-auto transition-colors">
                            <a 
                              href={pyq.url} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="text-[9px] font-black text-gray-900 dark:text-white uppercase tracking-widest flex items-center gap-1.5 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                            >
                              View Document <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                            {(user?.role === 'admin' || pyq.userId === user?.userId) && (
                              <button 
                                onClick={() => handleDeleteResource(pyq._id)}
                                className="p-1.5 text-gray-300 dark:text-gray-600 hover:text-red-500 dark:hover:text-red-500/20 rounded-lg transition-all"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </motion.div>
                      ))}
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {filteredResources.length === 0 && !loading && (
          <div className="h-64 flex flex-col items-center justify-center text-gray-400 dark:text-gray-600 transition-colors">
            <Search className="w-12 h-12 mb-4 opacity-10" />
            <p className="font-bold uppercase tracking-widest text-xs">No {activeSection} found</p>
          </div>
        )}
      </div>

      {/* Add Resource Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 bg-black/40 dark:bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white dark:bg-[#111114] rounded-[32px] p-6 w-full max-w-xl shadow-2xl border border-gray-50 dark:border-white/5 transition-colors relative"
            >
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white transition-colors">Add {type === 'video' ? 'Video' : 'PYQ'}</h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Share knowledge with the community.</p>
                </div>
                <button onClick={() => setIsModalOpen(false)} className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 dark:hover:bg-white/5 rounded-xl transition-colors">
                  <X className="w-5 h-5 text-gray-400 dark:text-gray-500" />
                </button>
              </div>

              <form onSubmit={handleAddResource} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[9px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] transition-colors">
                    {type === 'video' ? 'Title' : 'Exam Name'}
                  </label>
                  <input 
                    type="text" 
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={type === 'video' ? "e.g. Intro to React" : "e.g. Midsem 2023"}
                    className="w-full bg-gray-50 dark:bg-white/5 border border-transparent dark:border-white/5 rounded-xl py-3 px-5 text-sm font-bold text-gray-900 dark:text-white focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-500/5 outline-none transition-all placeholder:text-gray-300 dark:placeholder:text-gray-600"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[9px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] transition-colors">Subject</label>
                  <input 
                    type="text" 
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g. Web Development"
                    className="w-full bg-gray-50 dark:bg-white/5 border border-transparent dark:border-white/5 rounded-xl py-3 px-5 text-sm font-bold text-gray-900 dark:text-white focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-500/5 outline-none transition-all placeholder:text-gray-300 dark:placeholder:text-gray-600"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[9px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] transition-colors">Module (Optional)</label>
                  <input 
                    type="text" 
                    value={module}
                    onChange={(e) => setModule(e.target.value)}
                    placeholder="e.g. Module 1"
                    className="w-full bg-gray-50 dark:bg-white/5 border border-transparent dark:border-white/5 rounded-xl py-3 px-5 text-sm font-bold text-gray-900 dark:text-white focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-500/5 outline-none transition-all placeholder:text-gray-300 dark:placeholder:text-gray-600"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[9px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] transition-colors">{type === 'video' ? 'YouTube URL' : 'Document URL'}</label>
                  <input 
                    type="url" 
                    required
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full bg-gray-50 dark:bg-white/5 border border-transparent dark:border-white/5 rounded-xl py-3 px-5 text-sm font-bold text-gray-900 dark:text-white focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-500/5 outline-none transition-all placeholder:text-gray-300 dark:placeholder:text-gray-600"
                  />
                </div>

                {user?.role === 'admin' && (
                  <div className="flex items-center gap-3 p-4 bg-blue-50 dark:bg-blue-600/10 rounded-xl transition-colors border border-transparent dark:border-blue-500/20">
                    <input 
                      type="checkbox" 
                      id="global"
                      checked={isGlobal}
                      onChange={(e) => setIsGlobal(e.target.checked)}
                      className="w-5 h-5 rounded-md border-blue-200 dark:border-white/10 text-blue-600 focus:ring-blue-500 bg-white dark:bg-[#111114]"
                    />
                    <label htmlFor="global" className="text-xs font-bold text-blue-900 dark:text-blue-100 transition-colors">
                      Make this a Global Resource
                    </label>
                  </div>
                )}

                <button 
                  type="submit"
                  className="w-full bg-blue-600 text-white rounded-xl py-4 font-bold text-base hover:bg-blue-700 transition-all shadow-2xl shadow-blue-600/20 active:scale-[0.98] mt-2"
                >
                  Save Resource
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Video Player Modal */}
      <AnimatePresence>
        {selectedVideo && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4 md:p-10">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="w-full max-w-5xl aspect-video bg-black rounded-3xl overflow-hidden relative shadow-2xl"
            >
              <button 
                onClick={() => setSelectedVideo(null)}
                className="absolute top-6 right-6 z-10 w-12 h-12 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center text-white transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
              <iframe
                src={`https://www.youtube.com/embed/${getYoutubeId(selectedVideo.url)}?autoplay=1`}
                title={selectedVideo.title}
                className="w-full h-full border-none"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}