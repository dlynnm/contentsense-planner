/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Calendar as CalendarIcon, 
  LayoutDashboard, 
  Settings, 
  Download, 
  Upload, 
  Plus, 
  ChevronLeft, 
  ChevronRight,
  Filter,
  CheckCircle2,
  Clock,
  Circle,
  Video,
  Edit3,
  PenTool,
  Share2,
  Trash2,
  X,
  Palette,
  HelpCircle,
  FileQuestion,
  Smartphone,
  Laptop,
  Save,
  Monitor
} from 'lucide-react';
import { 
  format, 
  addMonths, 
  subMonths, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  isSameMonth, 
  isSameDay, 
  addDays, 
  eachDayOfInterval,
  parseISO,
  isWithinInterval,
  addWeeks,
  subWeeks,
  startOfDay
} from 'date-fns';
import { Platform, Task, TaskStatus, UserSettings, AppData, Category } from './types';
import { cn, generateId, getPlatformColor } from './lib/utils';
import { motion, AnimatePresence } from 'motion/react';

const DEFAULT_SETTINGS: UserSettings = {
  theme: window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
  categories: [
    { id: generateId(), name: 'Planning', color: '#f59e0b' },
    { id: generateId(), name: 'Filming', color: '#3b82f6' },
    { id: generateId(), name: 'Editing', color: '#6b7280' },
    { id: generateId(), name: 'Distribution', color: '#10b981' },
  ],
  primaryColor: '#6366f1'
};

const PRESET_THEMES = [
  { name: 'Soft Stone',    primary: '#C8D2D8', categoryColors: ['#6E6B6C', '#E0DAC8', '#E5E6E3', '#F4F5F2'] },
  { name: 'Deep Forest',   primary: '#1F7C80', categoryColors: ['#5F5B46', '#1A3233', '#1A5256', '#A3ADAD'] },
  { name: 'Golden Earth',  primary: '#CEA34B', categoryColors: ['#484325', '#AC9F74', '#A28B6C', '#F0E8D7'] },
  { name: 'Neon Bloom',    primary: '#FE6733', categoryColors: ['#A116C0', '#E017B8', '#E20E6F', '#FEA202'] },
  { name: 'Cool Spectrum', primary: '#53BFD1', categoryColors: ['#3442A5', '#1C7BAB', '#F5FC96', '#5C449D'] },
];

export default function App() {
  const [view, setView] = useState<'monthly' | 'weekly'>('monthly');
  const [currentDate, setCurrentDate] = useState(new Date(2026, 5, 1)); // June 1, 2026
  const [tasks, setTasks] = useState<Task[]>([]);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [isThemeModalOpen, setIsThemeModalOpen] = useState(false);
  const [isHelpModalOpen, setIsHelpModalOpen] = useState(false);

  // Sync theme with document
  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(settings.theme);
    root.style.colorScheme = settings.theme;
  }, [settings.theme]);

  // Load from local storage
  useEffect(() => {
    const savedData = localStorage.getItem('contentsense_planner_data');
    if (savedData) {
      try {
        const parsed: AppData = JSON.parse(savedData);
        setTasks(parsed.tasks || []);
        
        // Handle migration for old settings if needed
        if (parsed.settings) {
          if ('customColors' in parsed.settings && !parsed.settings.categories) {
            const old: any = parsed.settings;
            const migrated: UserSettings = {
              theme: old.theme || 'light',
              primaryColor: old.customColors?.primary || '#6366f1',
              categories: [
                { id: generateId(), name: 'Planning', color: old.customColors?.planning || '#f59e0b' },
                { id: generateId(), name: 'Filming', color: old.customColors?.filming || '#3b82f6' },
                { id: generateId(), name: 'Editing', color: old.customColors?.editing || '#6b7280' },
                { id: generateId(), name: 'Distribution', color: old.customColors?.distribution || '#10b981' },
              ]
            };
            setSettings(migrated);
          } else {
            setSettings(parsed.settings);
          }
        }
      } catch (e) {
        console.error("Failed to load data", e);
      }
    }
  }, []);

  // Save to local storage
  useEffect(() => {
    const data: AppData = { tasks, settings };
    localStorage.setItem('contentsense_planner_data', JSON.stringify(data));
  }, [tasks, settings]);

  const addTask = (taskData: Omit<Task, 'id'>) => {
    const newTask = { ...taskData, id: generateId() };
    setTasks([...tasks, newTask]);
    
    // Auto-add new category to settings if it doesn't exist
    if (taskData.category && !settings.categories.some(c => c.name === taskData.category)) {
      const newCat: Category = {
        id: generateId(),
        name: taskData.category,
        color: taskData.color
      };
      setSettings(prev => ({
        ...prev,
        categories: [...prev.categories, newCat]
      }));
    }
    
    setIsTaskModalOpen(false);
  };

  const updateTask = (id: string, updates: Partial<Task>) => {
    setTasks(tasks.map(t => t.id === id ? { ...t, ...updates } : t));

    // Auto-add new category to settings if it doesn't exist
    if (updates.category && !settings.categories.some(c => c.name === updates.category)) {
      const newCat: Category = {
        id: generateId(),
        name: updates.category,
        color: updates.color || '#6366f1'
      };
      setSettings(prev => ({
        ...prev,
        categories: [...prev.categories, newCat]
      }));
    }

    setIsTaskModalOpen(false);
    setEditingTask(null);
  };

  const deleteTask = (id: string) => {
    setTasks(tasks.filter(t => t.id !== id));
  };

  const exportData = () => {
    const data: AppData = { tasks, settings };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `creator-flow-export-${format(new Date(), 'yyyy-MM-dd')}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const importData = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed: AppData = JSON.parse(e.target?.result as string);
        if (parsed.tasks) setTasks(parsed.tasks);
        if (parsed.settings) setSettings(parsed.settings);
      } catch (err) {
        alert("Invalid JSON file");
      }
    };
    reader.readAsText(file);
  };

  const filteredTasks = useMemo(() => {
    return tasks.sort((a, b) => a.date.localeCompare(b.date));
  }, [tasks]);

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t: Task) => t.status === TaskStatus.COMPLETED).length;
    return {
      total,
      completed,
      percentage: total > 0 ? Math.round((completed / total) * 100) : 0
    };
  }, [tasks]);

  return (
    <div className={cn(
      "flex h-screen w-full overflow-hidden font-sans transition-colors duration-300",
      settings.theme === 'dark' ? "bg-zinc-950 text-zinc-100" : "bg-slate-50 text-slate-900"
    )}>
      {/* Sidebar */}
      <aside className="hidden w-72 flex-col border-r border-slate-200 bg-white shrink-0 dark:border-zinc-800 dark:bg-zinc-900 lg:flex">
        <div className="p-6 border-b border-slate-100 dark:border-zinc-800">
          <div className="flex items-center gap-2 mb-1">
            <div 
              className="flex h-8 w-8 items-center justify-center rounded-lg text-white font-bold transition-colors"
              style={{ backgroundColor: settings.primaryColor }}
            >
              C
            </div>
            <h1 className="text-xl font-bold tracking-tight">ContentSense</h1>
          </div>
          <p className="text-xs text-slate-500 uppercase font-semibold tracking-wider dark:text-zinc-500">June 2026 – May 2027</p>

          <div className="mt-4 flex flex-col gap-2">
            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Quick Themes</span>
            <div className="flex items-center gap-2">
              {PRESET_THEMES.map(preset => (
                <button
                  key={preset.name}
                  onClick={() => setSettings(prev => ({
                    ...prev,
                    primaryColor: preset.primary,
                    categories: prev.categories.map((cat, i) => ({
                      ...cat,
                      color: preset.categoryColors[i] ?? cat.color
                    }))
                  }))}
                  className={cn(
                    "h-6 w-6 rounded-full border-2 transition-all hover:scale-110 shadow-sm",
                    settings.primaryColor === preset.primary 
                      ? "border-zinc-900 ring-2 ring-zinc-200 dark:border-white dark:ring-zinc-800" 
                      : "border-transparent"
                  )}
                  style={{ backgroundColor: preset.primary }}
                  title={preset.name}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="flex-1 p-6 space-y-8 overflow-y-auto thin-scrollbar">
          {/* Progress Glance */}
          <div>
            <h3 className="text-sm font-bold mb-4 text-slate-800 dark:text-zinc-200">Monthly Progress</h3>
            <div className="space-y-3">
              <div className="flex justify-between text-xs font-medium mb-1">
                <span>Overall Tasks</span>
                <span>{stats.percentage}%</span>
              </div>
              <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden dark:bg-zinc-800">
                <motion.div 
                   initial={{ width: 0 }}
                   animate={{ width: `${stats.percentage}%` }}
                   className="h-full"
                   style={{ backgroundColor: settings.primaryColor }}
                />
              </div>
              <div className="grid grid-cols-2 gap-4 mt-4">
                <div className="bg-slate-50 p-2 rounded border border-slate-100 dark:bg-zinc-800/50 dark:border-zinc-800">
                  <p className="text-[10px] text-slate-500 uppercase font-bold dark:text-zinc-500">Planned</p>
                  <p className="text-lg font-bold">{tasks.filter(t => t.status !== TaskStatus.COMPLETED).length}</p>
                </div>
                <div className="bg-slate-50 p-2 rounded border border-slate-100 dark:bg-zinc-800/50 dark:border-zinc-800">
                  <p className="text-[10px] text-slate-500 uppercase font-bold dark:text-zinc-500">Done</p>
                  <p className="text-lg font-bold">{tasks.filter(t => t.status === TaskStatus.COMPLETED).length}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Workflow Colors */}
          <div>
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-sm font-bold text-slate-800 dark:text-zinc-200">Workflow</h3>
              <button 
                onClick={() => setIsThemeModalOpen(true)}
                className="flex items-center gap-1.5 text-[10px] font-bold hover:opacity-80 transition-opacity"
                style={{ color: settings.primaryColor }}
              >
                <Palette size={12} />
                CUSTOMIZE
              </button>
            </div>
            <div className="space-y-2">
              {settings.categories.map(cat => (
                <div key={cat.id} className="flex items-center gap-3">
                  <div 
                    className="w-4 h-4 rounded" 
                    style={{ backgroundColor: cat.color }} 
                  />
                  <span className="text-xs font-medium">{cat.name}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Task Manager */}
          {tasks.length > 0 && (
            <div>
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-sm font-bold text-slate-800 dark:text-zinc-200">All Tasks ({tasks.length})</h3>
                <button
                  onClick={() => {
                    if (window.confirm('Delete ALL tasks? This cannot be undone.')) {
                      setTasks([]);
                    }
                  }}
                  className="flex items-center gap-1 text-[10px] font-bold text-red-500 hover:text-red-600 transition-colors"
                >
                  <Trash2 size={10} />
                  CLEAR ALL
                </button>
              </div>
              <div className="space-y-1.5 max-h-48 overflow-y-auto thin-scrollbar">
                {tasks.map(task => (
                  <div
                    key={task.id}
                    className="flex items-center gap-2 p-2 rounded-lg bg-slate-50 border border-slate-100 group dark:bg-zinc-800/50 dark:border-zinc-800"
                  >
                    <div
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: task.color }}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] font-bold truncate">{task.title}</p>
                      <p className="text-[9px] text-slate-400 font-medium dark:text-zinc-500">
                        {task.date} · {task.platform}
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        if (window.confirm(`Delete "${task.title}"?`)) {
                          deleteTask(task.id);
                        }
                      }}
                      className="p-1 rounded text-slate-300 hover:text-red-500 hover:bg-red-50 transition-colors opacity-0 group-hover:opacity-100 dark:hover:bg-red-900/20 dark:text-zinc-600"
                      title="Delete task"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Actions Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 grid grid-cols-2 gap-2 dark:bg-zinc-900 dark:border-zinc-800">
          <label className="px-3 py-2 bg-white border border-slate-300 rounded text-[10px] font-bold shadow-sm flex items-center justify-center gap-2 hover:bg-slate-50 cursor-pointer dark:bg-zinc-800 dark:border-zinc-700">
            <Upload size={12} style={{ color: settings.primaryColor }} />
            UPLOAD
            <input type="file" onChange={importData} className="hidden" accept=".json" />
          </label>
          <button 
            onClick={exportData}
            className="px-3 py-2 bg-white border border-slate-300 rounded text-[10px] font-bold shadow-sm flex items-center justify-center gap-2 hover:bg-slate-50 dark:bg-zinc-800 dark:border-zinc-700"
          >
            <Download size={12} style={{ color: settings.primaryColor }} />
            EXPORT
          </button>
          <button 
            onClick={() => setIsHelpModalOpen(true)}
            className="col-span-2 px-3 py-2 bg-white border border-slate-300 rounded text-[10px] font-bold shadow-sm flex items-center justify-center gap-2 hover:bg-slate-50 dark:bg-zinc-800 dark:border-zinc-700"
          >
            <HelpCircle size={12} style={{ color: settings.primaryColor }} />
            HOW TO USE & SYNC DATA
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 md:px-8 flex items-center justify-between shrink-0 dark:bg-zinc-900 dark:border-zinc-800">
          <div className="flex items-center gap-4 md:gap-6">
            <div className="flex items-center gap-1 bg-slate-100 rounded-lg p-1 dark:bg-zinc-800">
              <button 
                onClick={() => setView('monthly')}
                className={cn(
                  "px-4 py-1.5 rounded-md text-[10px] font-black uppercase tracking-wider transition-all",
                  view === 'monthly' ? "bg-white shadow-sm dark:bg-zinc-700" : "text-slate-500 hover:text-slate-900 dark:text-zinc-400"
                )}
              >
                Month
              </button>
              <button 
                onClick={() => setView('weekly')}
                className={cn(
                  "px-4 py-1.5 rounded-md text-[10px] font-black uppercase tracking-wider transition-all",
                  view === 'weekly' ? "bg-white shadow-sm dark:bg-zinc-700" : "text-slate-500 hover:text-slate-900 dark:text-zinc-400"
                )}
              >
                Week
              </button>
            </div>
            <h2 className="text-lg md:text-xl font-bold truncate">
              {view === 'monthly' ? format(currentDate, 'MMMM yyyy') : `Week of ${format(startOfWeek(currentDate, { weekStartsOn: 1 }), 'MMM d, yyyy')}`}
            </h2>
          </div>

          <div className="flex items-center gap-2 md:gap-4">
            <button 
              onClick={() => setCurrentDate(view === 'monthly' ? subMonths(currentDate, 1) : subWeeks(currentDate, 1))}
              className="p-2 hover:bg-slate-100 rounded-full transition-colors dark:hover:bg-zinc-800"
            >
              <ChevronLeft size={20} />
            </button>
            <button 
              onClick={() => setCurrentDate(new Date(2026, 5, 1))}
              className="px-3 py-1.5 border border-slate-200 rounded text-[10px] font-bold hover:bg-slate-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
            >
              Today
            </button>
            <button 
              onClick={() => setCurrentDate(view === 'monthly' ? addMonths(currentDate, 1) : addWeeks(currentDate, 1))}
              className="p-2 hover:bg-slate-100 rounded-full transition-colors dark:hover:bg-zinc-800"
            >
              <ChevronRight size={20} />
            </button>
            <button 
              onClick={() => { setEditingTask(null); setIsTaskModalOpen(true); }}
              className="hidden md:flex items-center gap-2 rounded-lg px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-white shadow-sm hover:opacity-90 active:scale-95 transition-all"
              style={{ backgroundColor: settings.primaryColor }}
            >
              <Plus size={16} />
              Add Task
            </button>
          </div>
        </header>

        {/* View Grid */}
        <div className="flex-1 bg-slate-200 dark:bg-zinc-800 overflow-hidden">
          <AnimatePresence mode="wait">
            {view === 'monthly' ? (
              <MonthlySleekView 
                key="monthly"
                currentDate={currentDate} 
                tasks={filteredTasks} 
                onTaskClick={(t) => { setEditingTask(t); setIsTaskModalOpen(true); }}
                settings={settings}
              />
            ) : (
              <WeeklySleekView 
                key="weekly"
                currentDate={currentDate} 
                tasks={filteredTasks} 
                onTaskClick={(t) => { setEditingTask(t); setIsTaskModalOpen(true); }}
                settings={settings}
              />
            )}
          </AnimatePresence>
        </div>

        {/* Mini Legend Footer */}
        <footer className="h-10 bg-white border-t border-slate-200 flex items-center px-8 gap-12 shrink-0 dark:bg-zinc-900 dark:border-zinc-800 overflow-x-auto text-nowrap">
          <div className="flex items-center gap-4">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Legend:</span>
            {settings.categories.map(cat => (
              <div key={cat.id} className="flex items-center gap-1.5">
                <div 
                  className="w-2 h-2 rounded-full" 
                  style={{ backgroundColor: cat.color }} 
                />
                <span className="text-[10px] text-slate-600 font-medium dark:text-zinc-400">{cat.name}</span>
              </div>
            ))}
          </div>
          <div className="hidden md:block text-[10px] text-slate-400 font-medium italic">
            Click on a day to add or edit tasks. All changes auto-save.
          </div>
        </footer>
      </main>

      {/* Modals */}
      {isTaskModalOpen && (
        <TaskModal 
          isOpen={isTaskModalOpen} 
          onClose={() => setIsTaskModalOpen(false)} 
          onSubmit={(data) => editingTask ? updateTask(editingTask.id, data) : addTask(data)}
          initialData={editingTask}
          settings={settings}
          onDelete={editingTask ? () => { deleteTask(editingTask.id); setIsTaskModalOpen(false); } : undefined}
        />
      )}

      {isThemeModalOpen && (
        <ThemeModal 
          isOpen={isThemeModalOpen} 
          onClose={() => setIsThemeModalOpen(false)} 
          settings={settings}
          onUpdateSettings={setSettings}
        />
      )}

      {isHelpModalOpen && (
        <HelpModal 
          isOpen={isHelpModalOpen} 
          onClose={() => setIsHelpModalOpen(false)} 
          primaryColor={settings.primaryColor}
        />
      )}
    </div>
  );
}

const MonthlySleekView = ({ currentDate, tasks, onTaskClick, settings }: any) => {
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart, { weekStartsOn: 1 });
  const endDate = endOfWeek(monthEnd, { weekStartsOn: 1 });

  const calendarDays = useMemo(() => {
    return eachDayOfInterval({ start: startDate, end: endDate });
  }, [startDate.getTime(), endDate.getTime()]);

  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex flex-col h-full bg-slate-200 dark:bg-zinc-800"
    >
      <div className="grid grid-cols-7 bg-white border-b border-slate-200 dark:bg-zinc-900 dark:border-zinc-800">
        {daysOfWeek.map(day => (
          <div key={day} className="py-2 text-center text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">
            {day}
          </div>
        ))}
      </div>
      <div className="flex-1 grid grid-cols-7 auto-rows-fr gap-px">
        {calendarDays.map((day) => {
          const dayTasks = tasks.filter((t: Task) => isSameDay(parseISO(t.date), day));
          const isCurrentMonth = isSameMonth(day, monthStart);
          const isToday = isSameDay(day, new Date());

          return (
            <div 
              key={day.toString()} 
              className={cn(
                "bg-white p-2 relative group cursor-pointer transition-colors hover:bg-slate-50 dark:bg-zinc-900 dark:hover:bg-zinc-800/50",
                !isCurrentMonth && "bg-slate-50/50 dark:bg-zinc-950/20"
              )}
              onClick={(e) => {
                if (e.target === e.currentTarget) {
                   // Optional: Trigger add task with pre-filled date
                }
              }}
            >
              <span 
                className={cn(
                  "text-sm font-bold",
                  isToday ? "" : isCurrentMonth ? "text-slate-900 dark:text-zinc-100" : "text-slate-400 dark:text-zinc-600"
                )}
                style={isToday ? { color: settings.primaryColor } : {}}
              >
                {format(day, 'd')}
              </span>
              <div className="mt-2 space-y-1">
                {dayTasks.map((task: Task) => {
                  const categoryColor = task.color;
                  return (
                    <button
                      key={task.id}
                      onClick={(e) => { e.stopPropagation(); onTaskClick(task); }}
                      className={cn(
                        "flex w-full items-center gap-1.5 rounded p-1.5 text-left border-l-2 transition-transform active:scale-95",
                      )}
                      style={{ 
                        backgroundColor: `${categoryColor}15`, 
                        borderColor: categoryColor,
                        color: categoryColor 
                      }}
                    >
                      <div className="line-clamp-1 flex-1 text-[10px] font-bold tracking-tight">
                        {task.title}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
};

const WeeklySleekView = ({ currentDate, tasks, onTaskClick, settings }: any) => {
  const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
  const weekDays = eachDayOfInterval({ start: weekStart, end: endOfWeek(weekStart, { weekStartsOn: 1 }) });
  const hours = Array.from({ length: 24 }, (_, i) => i);

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex flex-col h-full bg-white dark:bg-zinc-900"
    >
      <div className="grid grid-cols-8 divide-x divide-slate-100 border-b border-slate-200 dark:divide-zinc-800 dark:border-zinc-800">
        <div className="w-16 md:w-24 bg-slate-50/50 dark:bg-zinc-950/50" />
        {weekDays.map(day => (
          <div 
            key={day.toString()} 
            className={cn("p-3 text-center")}
            style={isSameDay(day, new Date()) ? { backgroundColor: `${settings.primaryColor}10` } : {}}
          >
            <span className="block text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">{format(day, 'EEE')}</span>
            <span 
              className={cn(
                "inline-flex h-8 w-8 items-center justify-center rounded-full text-base font-bold",
                isSameDay(day, new Date()) ? "text-white" : "text-slate-900 dark:text-zinc-100"
              )}
              style={isSameDay(day, new Date()) ? { backgroundColor: settings.primaryColor } : {}}
            >
              {format(day, 'd')}
            </span>
          </div>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto thin-scrollbar grid grid-cols-8 divide-x divide-slate-100 dark:divide-zinc-800">
        <div className="bg-slate-50/50 dark:bg-zinc-950/50">
          {hours.map(hour => (
            <div key={hour} className="h-16 border-b border-slate-100 p-2 text-right text-[10px] font-bold text-slate-400 dark:border-zinc-800 leading-none">
              {hour === 0 ? '12 AM' : hour < 12 ? `${hour} AM` : hour === 12 ? '12 PM' : `${hour - 12} PM`}
            </div>
          ))}
        </div>
        {weekDays.map(day => (
          <div key={day.toString()} className="relative bg-white dark:bg-zinc-900">
            {hours.map(hour => (
              <div key={hour} className="h-16 border-b border-slate-100 dark:border-zinc-800" />
            ))}
            {tasks.filter((t: Task) => isSameDay(parseISO(t.date), day)).map((task: Task) => {
              const startHour = parseInt(task.startTime?.split(':')[0] || '9');
              const startMinute = parseInt(task.startTime?.split(':')[1] || '0');
              const endHour = parseInt(task.endTime?.split(':')[0] || '10');
              const endMinute = parseInt(task.endTime?.split(':')[1] || '0');
              const top = (startHour * 64) + (startMinute / 60 * 64);
              const height = ((endHour - startHour) * 64) + ((endMinute - startMinute) / 60 * 64);
              const categoryColor = task.color;

              return (
                <button
                  key={task.id}
                  onClick={() => onTaskClick(task)}
                  className="absolute left-1 right-1 z-10 overflow-hidden rounded border-l-2 p-1.5 text-left shadow-sm ring-1 ring-slate-100 transition-transform hover:scale-[1.01] dark:ring-zinc-800"
                  style={{ 
                    top: `${top}px`, 
                    height: `${Math.max(height, 32)}px`,
                    backgroundColor: `${categoryColor}15`,
                    borderLeftColor: categoryColor,
                    color: categoryColor
                  }}
                >
                  <h4 className="text-[10px] font-bold leading-tight truncate">{task.title}</h4>
                  <div className="flex items-center gap-1 overflow-hidden opacity-80">
                    <span className="text-[8px] font-black uppercase tracking-tighter truncate">{task.platform}</span>
                  </div>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </motion.div>
  );
};

const TaskModal = ({ isOpen, onClose, onSubmit, initialData, settings, onDelete }: any) => {
  const [formData, setFormData] = useState<Partial<Task>>(initialData || {
    title: '',
    platform: Platform.YOUTUBE,
    status: TaskStatus.PLANNED,
    date: format(new Date(), 'yyyy-MM-dd'),
    startTime: '09:00',
    endTime: '10:00',
    category: settings.categories[0]?.name || 'Planning',
    color: settings.categories[0]?.color || '#6366f1'
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title) return;
    onSubmit(formData);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/60 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-lg overflow-hidden rounded-3xl bg-white p-8 shadow-2xl dark:bg-zinc-900 ring-1 ring-zinc-200 dark:ring-zinc-800 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl font-black tracking-tight">{initialData ? 'Edit Task' : 'New Task'}</h2>
          <button onClick={onClose} className="rounded-full p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800"><X size={20} /></button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className="text-xs font-black uppercase tracking-widest text-zinc-400">Content Title</label>
            <input 
              required
              autoFocus
              value={formData.title}
              onChange={e => setFormData({ ...formData, title: e.target.value })}
              className="w-full rounded-xl border-none bg-zinc-50 p-4 text-lg font-bold ring-1 ring-zinc-200 focus:bg-white focus:ring-2 dark:bg-zinc-800 dark:ring-zinc-700"
              style={{ '--tw-ring-color': settings.primaryColor } as any}
              placeholder="e.g. My Awesome Video"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-black uppercase tracking-widest text-zinc-400">Platform</label>
              <select 
                value={formData.platform}
                onChange={e => setFormData({ ...formData, platform: e.target.value as Platform })}
                className="w-full rounded-xl border-none bg-zinc-50 p-3 font-bold ring-1 ring-zinc-200 dark:bg-zinc-800 dark:ring-zinc-700"
              >
                {Object.values(Platform).map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-black uppercase tracking-widest text-zinc-400">Category</label>
              <div className="space-y-2">
                <select 
                  value={settings.categories.some((c: Category) => c.name === formData.category) ? formData.category : 'custom'}
                  onChange={e => {
                    const val = e.target.value;
                    if (val === 'custom') {
                      setFormData({ ...formData, category: '' });
                    } else {
                      const catObj = settings.categories.find((c: Category) => c.name === val);
                      setFormData({ ...formData, category: val, color: catObj?.color || formData.color });
                    }
                  }}
                  className="w-full rounded-xl border-none bg-zinc-50 p-3 font-bold ring-1 ring-zinc-200 dark:bg-zinc-800 dark:ring-zinc-700"
                >
                  {settings.categories.map((c: Category) => <option key={c.id} value={c.name}>{c.name}</option>)}
                  <option value="custom">Other (Type custom...)</option>
                </select>
                
                {(!settings.categories.some((c: Category) => c.name === formData.category) || formData.category === '') && (
                  <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
                    <input 
                      placeholder="Enter custom category name..."
                      value={formData.category}
                      onChange={e => setFormData({ ...formData, category: e.target.value })}
                      className="w-full rounded-xl border-none bg-zinc-50 p-3 font-bold ring-1 ring-zinc-200 dark:bg-zinc-800 dark:ring-zinc-700"
                    />
                  </motion.div>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-2">
             <label className="text-xs font-black uppercase tracking-widest text-zinc-400">Status</label>
             <div className="flex gap-2">
               {Object.values(TaskStatus).map(s => (
                 <button
                   key={s}
                   type="button"
                   onClick={() => setFormData({ ...formData, status: s })}
                   className={cn(
                     "flex-1 rounded-xl py-2.5 text-xs font-bold uppercase tracking-tight transition-all",
                     formData.status === s ? "text-white shadow-md" : "bg-zinc-50 text-zinc-400 ring-1 ring-zinc-100 dark:bg-zinc-800 dark:ring-zinc-800"
                   )}
                   style={formData.status === s ? { backgroundColor: settings.primaryColor } : {}}
                 >
                   {s.replace('-', ' ')}
                 </button>
               ))}
             </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-black uppercase tracking-widest text-zinc-400">Date & Time</label>
            <div className="grid grid-cols-3 gap-2">
              <input 
                type="date"
                value={formData.date}
                onChange={e => setFormData({ ...formData, date: e.target.value })}
                className="col-span-1.5 rounded-xl border-none bg-zinc-50 p-3 font-bold ring-1 ring-zinc-200 dark:bg-zinc-800 dark:ring-zinc-700"
              />
              <input 
                type="time"
                value={formData.startTime}
                onChange={e => setFormData({ ...formData, startTime: e.target.value })}
                className="rounded-xl border-none bg-zinc-50 p-3 font-bold ring-1 ring-zinc-200 dark:bg-zinc-800 dark:ring-zinc-700"
              />
              <input 
                type="time"
                value={formData.endTime}
                onChange={e => setFormData({ ...formData, endTime: e.target.value })}
                className="rounded-xl border-none bg-zinc-50 p-3 font-bold ring-1 ring-zinc-200 dark:bg-zinc-800 dark:ring-zinc-700"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-black uppercase tracking-widest text-zinc-400">Custom Task Color</label>
            <div className="flex items-center gap-4">
              <input 
                type="color"
                value={formData.color}
                onChange={e => setFormData({ ...formData, color: e.target.value })}
                className="h-12 w-full cursor-pointer rounded-xl bg-transparent"
              />
              <span className="text-sm font-mono font-bold text-zinc-400 uppercase">{formData.color}</span>
            </div>
          </div>

          <div className="pt-6 flex gap-3">
            {onDelete && (
              <button 
                type="button" 
                onClick={onDelete}
                className="rounded-xl bg-red-50 p-4 text-red-600 transition-colors hover:bg-red-100 dark:bg-red-900/20"
              >
                <Trash2 size={24} />
              </button>
            )}
            <button 
              type="submit"
              className="flex-1 rounded-xl p-4 text-lg font-black text-white shadow-lg transition-all hover:opacity-90 active:scale-95"
              style={{ backgroundColor: settings.primaryColor }}
            >
              {initialData ? 'Save Changes' : 'Schedule Content'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

const HelpModal = ({ isOpen, onClose, primaryColor }: any) => {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-zinc-950/60 backdrop-blur-sm"
      />
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="relative w-full max-w-2xl overflow-hidden rounded-3xl bg-white p-6 shadow-2xl dark:bg-zinc-900 ring-1 ring-zinc-200 dark:ring-zinc-800 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl" style={{ backgroundColor: `${primaryColor}20` }}>
              <HelpCircle size={24} style={{ color: primaryColor }} />
            </div>
            <h2 className="text-2xl font-black tracking-tight">User Guide: Sync & Save</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="space-y-8">
          <section className="space-y-3">
            <h3 className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-zinc-400">
              <Save size={14} /> Local Data Persistence
            </h3>
            <p className="text-sm text-slate-600 dark:text-zinc-400 leading-relaxed">
              <strong>ContentSense</strong> saves all your changes automatically to your browser's private storage. 
              This means as long as you visit this app on the same device and browser, your schedule will be exactly where you left it.
            </p>
          </section>

          <section className="space-y-4">
            <h3 className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-zinc-400">
              <Laptop size={14} /> Multi-Device Use (How to Sync)
            </h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 dark:bg-zinc-800/50 dark:border-zinc-800">
                <div className="font-bold text-sm mb-2">Step 1: Export Settings</div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Before switching devices, click the <strong>EXPORT</strong> button in the sidebar. 
                  This downloads a <code className="bg-zinc-200 px-1 rounded dark:bg-zinc-700">.json</code> file (e.g., <code className="bg-zinc-200 px-1 rounded dark:bg-zinc-700">planner_data.json</code>) to your downloads folder.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 dark:bg-zinc-800/50 dark:border-zinc-800">
                <div className="font-bold text-sm mb-2">Step 2: Upload Files</div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  On your new device, open the app and click <strong>UPLOAD</strong>. 
                  Select the JSON file you just exported. Your entire schedule, categories, and colors will be instantly restored.
                </p>
              </div>
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-zinc-400">
              <Monitor size={14} /> Moving to Cloud
            </h3>
            <div className="p-4 rounded-2xl border transition-colors" style={{ backgroundColor: `${primaryColor}10`, borderColor: `${primaryColor}30` }}>
              <p className="text-sm leading-relaxed" style={{ color: primaryColor }}>
                <strong>Pro Tip:</strong> Keep your exported JSON file in your <strong>Google Drive</strong> or <strong>Dropbox</strong>. 
                This allows you to access your latest "save file" from any phone, tablet, or laptop easily.
              </p>
            </div>
          </section>

          <button 
            onClick={onClose}
            className="w-full py-4 rounded-2xl text-white font-bold shadow-lg transition-all active:scale-95"
            style={{ backgroundColor: primaryColor }}
          >
            Got it!
          </button>
        </div>
      </motion.div>
    </div>
  );
};
const ThemeModal = ({ isOpen, onClose, settings, onUpdateSettings }: any) => {
  const [localSettings, setLocalSettings] = useState<UserSettings>(settings);
  const [newCatName, setNewCatName] = useState('');

  const handleUpdate = () => {
    onUpdateSettings(localSettings);
    onClose();
  };

  const addCategory = () => {
    if (!newCatName.trim()) return;
    const newCat: Category = {
      id: generateId(),
      name: newCatName.trim(),
      color: '#6366f1'
    };
    setLocalSettings({
      ...localSettings,
      categories: [...localSettings.categories, newCat]
    });
    setNewCatName('');
  };

  const removeCategory = (id: string) => {
    setLocalSettings({
      ...localSettings,
      categories: localSettings.categories.filter(c => c.id !== id)
    });
  };

  const updateCategory = (id: string, updates: Partial<Category>) => {
    setLocalSettings({
      ...localSettings,
      categories: localSettings.categories.map(c => c.id === id ? { ...c, ...updates } : c)
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/60 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-lg rounded-3xl bg-white p-8 shadow-2xl dark:bg-zinc-900 ring-1 ring-zinc-200 dark:ring-zinc-800 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl font-black tracking-tight">Personalization</h2>
          <button onClick={onClose} className="rounded-full p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800"><X size={20} /></button>
        </div>

        <div className="space-y-8">
          <div className="space-y-4">
             <label className="text-xs font-black uppercase tracking-widest text-zinc-400">Appearance</label>
             <div className="grid grid-cols-2 gap-2">
               {(['light', 'dark'] as const).map(m => (
                 <button
                   key={m}
                   onClick={() => setLocalSettings({ ...localSettings, theme: m })}
                   className={cn(
                     "rounded-xl py-3 text-xs font-bold uppercase tracking-widest transition-all",
                     localSettings.theme === m ? "text-white shadow-md" : "bg-zinc-50 text-zinc-400 ring-1 ring-zinc-100 dark:bg-zinc-800 dark:ring-zinc-800"
                   )}
                    style={localSettings.theme === m ? { backgroundColor: localSettings.primaryColor } : {}}
                 >
                   {m} Mode
                 </button>
               ))}
             </div>
          </div>

          <div className="space-y-4">
            <label className="text-xs font-black uppercase tracking-widest text-zinc-400">Workflow Categories</label>
            <div className="space-y-3">
              {localSettings.categories.map(cat => (
                <div key={cat.id} className="flex items-center gap-3 bg-zinc-50 p-2 rounded-xl dark:bg-zinc-800/50">
                  <input 
                    type="color"
                    value={cat.color}
                    onChange={e => updateCategory(cat.id, { color: e.target.value })}
                    className="h-8 w-8 cursor-pointer rounded-lg bg-transparent border-none"
                  />
                  <input 
                    type="text"
                    value={cat.name}
                    onChange={e => updateCategory(cat.id, { name: e.target.value })}
                    className="flex-1 bg-transparent font-bold text-sm border-none focus:ring-0"
                  />
                  <button 
                    onClick={() => removeCategory(cat.id)}
                    className="text-red-500 p-1 hover:bg-red-50 rounded-lg transition-colors dark:hover:bg-red-900/20"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
              <div className="flex gap-2 mt-4">
                <input 
                  type="text"
                  placeholder="New Category (e.g. Rough Draft)"
                  value={newCatName}
                  onChange={e => setNewCatName(e.target.value)}
                  className="flex-1 rounded-xl bg-zinc-50 border-none px-4 py-2 text-sm font-bold ring-1 ring-zinc-200 dark:bg-zinc-800 dark:ring-zinc-700"
                  onKeyDown={e => e.key === 'Enter' && addCategory()}
                />
                <button 
                  onClick={addCategory}
                  className="rounded-xl px-4 py-2 text-white font-bold text-sm shadow-sm transition-all active:scale-95"
                  style={{ backgroundColor: localSettings.primaryColor }}
                >
                  Add
                </button>
              </div>
            </div>
          </div>

          <button 
            onClick={handleUpdate}
            className="w-full rounded-xl p-4 text-lg font-black text-white transition-all hover:opacity-90 active:scale-95 shadow-lg"
            style={{ backgroundColor: localSettings.primaryColor }}
          >
            Apply Preferences
          </button>
        </div>
      </motion.div>
    </div>
  );
};
