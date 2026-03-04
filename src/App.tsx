import React, { useState, useEffect, useMemo } from 'react';
import {
  Sun, Calendar, CheckCircle2, Plus, Folder, Search, Bell,
  Settings, Target, FolderOpen, ListFilter, Check, Clock,
  Edit2, Trash2, X, ChevronDown, Calendar as CalendarIcon, Menu,
  AlertCircle, ArrowUpDown, CalendarDays, CalendarRange, Printer
} from 'lucide-react';

// ── Types ──────────────────────────────────────────────────────────────────
type Priority = 'alta' | 'media' | 'baja';

type Task = {
  id: string;
  title: string;
  description?: string;
  label: string;
  labelColor: string;
  dueDate?: string;
  priority?: Priority;
  completed: boolean;
  project?: string;
};

type Label = { id: string; name: string; color: string };
type Project = { id: string; name: string };
type UserProfile = { firstName: string; lastName: string; avatarUrl: string };
type ActiveView = 'myday' | 'upcoming' | 'week' | 'month' | 'completed' | string; // label:<id> | project:<id>

// ── Defaults ───────────────────────────────────────────────────────────────
const DEFAULT_LABELS: Label[] = [
  { id: '1', name: 'Urgente', color: 'bg-red-400' },
  { id: '2', name: 'Trabajo', color: 'bg-blue-400' },
  { id: '3', name: 'Personal', color: 'bg-emerald-400' },
];
const DEFAULT_PROJECTS: Project[] = [
  { id: '1', name: 'Diseño Web' },
  { id: '2', name: 'Marketing Q3' },
];
const DEFAULT_TASKS: Task[] = [
  { id: '1', title: 'Revisar wireframes de homepage', label: 'Diseño Web', labelColor: 'indigo', dueDate: '', priority: 'alta', completed: false, project: 'Diseño Web' },
  { id: '2', title: 'Llamada con el cliente (Feedback)', label: 'Urgente', labelColor: 'red', dueDate: '', priority: 'media', completed: false },
  { id: '3', title: 'Enviar factura mensual', label: 'Trabajo', labelColor: 'blue', dueDate: '', priority: 'baja', completed: true },
  { id: '4', title: 'Comprar regalo cumpleaños Ana', label: 'Personal', labelColor: 'emerald', dueDate: '', priority: 'media', completed: false },
];

// ── LocalStorage helpers ───────────────────────────────────────────────────
function load<T>(key: string, fallback: T): T {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
}
function save(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { }
}

// ── Utils ──────────────────────────────────────────────────────────────────
const PRIORITY_BADGE: Record<Priority, string> = {
  alta: 'bg-red-100 text-red-700',
  media: 'bg-yellow-100 text-yellow-700',
  baja: 'bg-emerald-100 text-emerald-700',
};
const PRIORITY_LABEL: Record<Priority, string> = { alta: '🔴 Alta', media: '🟡 Media', baja: '🟢 Baja' };

function getLabelColors(color: string) {
  const map: Record<string, string> = {
    indigo: 'bg-indigo-100 text-indigo-700', orange: 'bg-orange-100 text-orange-700',
    slate: 'bg-slate-200 text-slate-600', emerald: 'bg-emerald-100 text-emerald-700',
    red: 'bg-red-100 text-red-700', blue: 'bg-blue-100 text-blue-700',
    purple: 'bg-purple-100 text-purple-700', pink: 'bg-pink-100 text-pink-700',
    yellow: 'bg-yellow-100 text-yellow-700',
  };
  return map[color] ?? 'bg-slate-100 text-slate-700';
}

function todayStr() { return new Date().toISOString().split('T')[0]; }
function formatDate(d: Date) {
  return d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
}

// ── Sidebar ────────────────────────────────────────────────────────────────
const Sidebar = ({
  onNewTask, labels, projects, onManageLabels, onManageProjects,
  userProfile, isOpen, onClose, activeView, onSelectView
}: {
  onNewTask: () => void; labels: Label[]; projects: Project[];
  onManageLabels: () => void; onManageProjects: () => void;
  userProfile: UserProfile; isOpen: boolean; onClose: () => void;
  activeView: ActiveView; onSelectView: (v: ActiveView) => void;
}) => {
  const navItem = (view: ActiveView, icon: React.ReactNode, label: string) => {
    const active = activeView === view;
    return (
      <button
        onClick={() => { onSelectView(view); onClose(); }}
        className={`flex items-center gap-3 px-3 py-2.5 rounded-lg w-full text-left transition-colors group ${active ? 'bg-orange-50 text-orange-500' : 'text-slate-600 hover:bg-slate-50'}`}
      >
        <span className={`w-5 h-5 ${active ? 'text-orange-500' : 'text-slate-400 group-hover:text-orange-500'} transition-colors`}>{icon}</span>
        <span className={`text-sm ${active ? 'font-semibold' : 'font-medium'}`}>{label}</span>
      </button>
    );
  };
  return (
    <>
      {isOpen && <div className="fixed inset-0 bg-slate-900/50 z-40 md:hidden" onClick={onClose} />}
      <aside className={`fixed md:static inset-y-0 left-0 z-50 w-72 bg-white border-r border-slate-200 flex flex-col h-full shrink-0 transition-transform duration-300 ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
        <div className="p-6 border-b border-slate-100 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="bg-center bg-no-repeat bg-cover rounded-full h-12 w-12 shadow-sm ring-2 ring-slate-100" style={{ backgroundImage: `url("${userProfile.avatarUrl}")` }} />
            <div className="flex flex-col">
              <h1 className="text-slate-900 text-base font-bold leading-tight">{userProfile.firstName}</h1>
              <p className="text-slate-500 text-xs font-medium">Plan Personal</p>
            </div>
          </div>
          <button onClick={onClose} className="md:hidden p-2 text-slate-400 hover:text-slate-600 rounded-lg"><X className="w-5 h-5" /></button>
        </div>

        <nav className="flex-1 overflow-y-auto px-4 py-6 space-y-6">
          <div className="flex flex-col gap-1">
            <p className="px-3 text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Menu Principal</p>
            {navItem('myday', <Sun className="w-5 h-5 fill-current" />, 'Mi día')}
            {navItem('upcoming', <Calendar className="w-5 h-5" />, 'Próximo')}
            {navItem('week', <CalendarDays className="w-5 h-5" />, 'Esta semana')}
            {navItem('month', <CalendarRange className="w-5 h-5" />, 'Este mes')}
            {navItem('completed', <CheckCircle2 className="w-5 h-5" />, 'Completadas')}
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between px-3 mb-2">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Etiquetas</p>
              <button onClick={onManageLabels} className="text-slate-400 hover:text-orange-500 transition-colors"><Settings className="w-4 h-4" /></button>
            </div>
            {labels.map(label => (
              <button
                key={label.id}
                onClick={() => { onSelectView(`label:${label.id}`); onClose(); }}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg w-full text-left transition-colors ${activeView === `label:${label.id}` ? 'bg-orange-50' : 'hover:bg-slate-50'}`}
              >
                <span className={`w-2.5 h-2.5 rounded-full ${label.color}`} />
                <span className="text-sm font-medium text-slate-600">{label.name}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between px-3 mb-2">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Proyectos</p>
              <button onClick={onManageProjects} className="text-slate-400 hover:text-orange-500 transition-colors"><Settings className="w-4 h-4" /></button>
            </div>
            {projects.map(project => (
              <button
                key={project.id}
                onClick={() => { onSelectView(`project:${project.id}`); onClose(); }}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg w-full text-left transition-colors group ${activeView === `project:${project.id}` ? 'bg-orange-50' : 'hover:bg-slate-50'}`}
              >
                <Folder className={`w-4 h-4 transition-colors ${activeView === `project:${project.id}` ? 'text-orange-500' : 'text-slate-400 group-hover:text-orange-500'}`} />
                <span className="text-sm font-medium text-slate-600">{project.name}</span>
              </button>
            ))}
          </div>
        </nav>

        <div className="p-4 border-t border-slate-200">
          <button onClick={onNewTask} className="flex w-full items-center justify-center gap-2 rounded-xl h-11 bg-orange-500 text-white text-sm font-bold shadow-lg shadow-orange-500/20 hover:bg-orange-600 hover:shadow-orange-500/40 active:scale-[0.98] transition-all">
            <Plus className="w-5 h-5" /><span>Nueva Tarea</span>
          </button>
        </div>
      </aside>
    </>
  );
};

// ── Header ─────────────────────────────────────────────────────────────────
const Header = ({
  onOpenSettings, onOpenSidebar, searchQuery, onSearchChange, activeView, labels, projects
}: {
  onOpenSettings: () => void; onOpenSidebar: () => void;
  searchQuery: string; onSearchChange: (q: string) => void;
  activeView: ActiveView; labels: Label[]; projects: Project[];
}) => {
  const getTitle = () => {
    if (activeView === 'myday') return 'Mi día';
    if (activeView === 'upcoming') return 'Próximo';
    if (activeView === 'week') return 'Esta semana';
    if (activeView === 'month') return 'Este mes';
    if (activeView === 'completed') return 'Completadas';
    if (activeView.startsWith('label:')) {
      const id = activeView.split(':')[1];
      return labels.find(l => l.id === id)?.name ?? 'Etiqueta';
    }
    if (activeView.startsWith('project:')) {
      const id = activeView.split(':')[1];
      return projects.find(p => p.id === id)?.name ?? 'Proyecto';
    }
    return 'Tareas';
  };
  return (
    <header className="flex items-center justify-between px-4 md:px-8 py-4 md:py-5 bg-slate-50/80 backdrop-blur-md sticky top-0 z-10">
      <div className="flex items-center gap-3">
        <button onClick={onOpenSidebar} className="md:hidden p-2 text-slate-500 hover:text-orange-500 hover:bg-orange-50 rounded-lg transition-colors">
          <Menu className="w-6 h-6" />
        </button>
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">{getTitle()}</h2>
          <p className="text-slate-500 text-xs md:text-sm mt-0.5 capitalize">{formatDate(new Date())}</p>
        </div>
      </div>
      <div className="flex items-center gap-2 md:gap-4">
        <div className="relative hidden md:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
          <input type="text" placeholder="Buscar tarea..." value={searchQuery} onChange={e => onSearchChange(e.target.value)}
            className="pl-10 pr-4 py-2 w-64 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/50 text-slate-700 placeholder-slate-400 transition-all" />
        </div>
        <button className="md:hidden p-2 text-slate-500 hover:text-orange-500 hover:bg-orange-50 rounded-lg transition-colors"><Search className="w-5 h-5" /></button>
        <button className="p-2 text-slate-500 hover:text-orange-500 hover:bg-orange-50 rounded-lg transition-colors"><Bell className="w-5 h-5" /></button>
        <button onClick={onOpenSettings} className="p-2 text-slate-500 hover:text-orange-500 hover:bg-orange-50 rounded-lg transition-colors"><Settings className="w-5 h-5" /></button>
      </div>
    </header>
  );
};

// ── ProgressCards ──────────────────────────────────────────────────────────
const ProgressCards = ({ tasks, projects }: { tasks: Task[]; projects: Project[] }) => {
  const total = tasks.length;
  const done = tasks.filter(t => t.completed).length;
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);

  const activeProject = projects[0];
  const projTasks = activeProject ? tasks.filter(t => t.project === activeProject.name) : [];
  const projDone = projTasks.filter(t => t.completed).length;
  const projPct = projTasks.length === 0 ? 0 : Math.round((projDone / projTasks.length) * 100);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg text-blue-600"><Target className="w-5 h-5 fill-current" /></div>
            <div><h3 className="text-base font-bold text-slate-900">Objetivo Diario</h3><p className="text-xs text-slate-500">Mantén tu racha activa</p></div>
          </div>
          <span className="text-2xl font-bold text-slate-900">{pct}%</span>
        </div>
        <div className="relative w-full h-2.5 bg-slate-100 rounded-full overflow-hidden mb-2">
          <div className="absolute top-0 left-0 h-full bg-orange-500 rounded-full transition-all duration-700 ease-out" style={{ width: `${pct}%` }} />
        </div>
        <div className="flex justify-between text-xs font-medium text-slate-500">
          <span>{done} de {total} tareas</span>
          <span>{pct >= 100 ? '¡Completado! 🎉' : pct >= 50 ? 'Casi listo' : 'En progreso'}</span>
        </div>
      </div>

      {activeProject && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex justify-between items-start mb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-indigo-100 rounded-lg text-indigo-600"><FolderOpen className="w-5 h-5 fill-current" /></div>
              <div><h3 className="text-base font-bold text-slate-900">Proyecto: {activeProject.name}</h3><p className="text-xs text-slate-500">{projTasks.length} tareas en total</p></div>
            </div>
            <span className="text-2xl font-bold text-slate-900">{projPct}%</span>
          </div>
          <div className="relative w-full h-2.5 bg-slate-100 rounded-full overflow-hidden mb-2">
            <div className="absolute top-0 left-0 h-full bg-indigo-500 rounded-full transition-all duration-700 ease-out" style={{ width: `${projPct}%` }} />
          </div>
          <div className="flex justify-between text-xs font-medium text-slate-500">
            <span>{projDone} de {projTasks.length} tareas</span>
            <span>{projPct >= 100 ? '¡Completado! 🎉' : 'En progreso'}</span>
          </div>
        </div>
      )}
    </div>
  );
};

// ── TaskList ───────────────────────────────────────────────────────────────
const TaskList = ({
  tasks, toggleTask, onEditTask, onDeleteTask
}: {
  tasks: Task[];
  toggleTask: (id: string) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
}) => {
  if (tasks.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-12 flex flex-col items-center gap-3 text-slate-400">
        <CheckCircle2 className="w-12 h-12 opacity-30" />
        <p className="text-sm font-medium">No hay tareas aquí</p>
      </div>
    );
  }
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {tasks.map((task) => (
        <div
          key={task.id}
          className={`group flex items-center justify-between p-4 border-b border-slate-100 last:border-b-0 hover:bg-slate-50 transition-colors cursor-pointer ${task.completed ? 'bg-slate-50/50' : ''}`}
          onClick={() => toggleTask(task.id)}
        >
          <div className="flex items-center gap-4 flex-1 min-w-0">
            <button className={`shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${task.completed ? 'border-orange-500 bg-orange-500 text-white' : 'border-slate-300 hover:border-orange-500 text-transparent hover:text-orange-500'}`}>
              <Check className="w-3.5 h-3.5 font-bold" />
            </button>
            <div className={`flex flex-col gap-1 min-w-0 ${task.completed ? 'opacity-60' : ''}`}>
              <h4 className={`text-sm font-semibold text-slate-900 truncate ${task.completed ? 'line-through' : ''}`}>{task.title}</h4>
              {task.description && <p className="text-xs text-slate-500 truncate">{task.description}</p>}
              <div className="flex flex-wrap items-center gap-2">
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase whitespace-nowrap ${getLabelColors(task.labelColor)}`}>{task.label}</span>
                {task.project && (
                  <span className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase whitespace-nowrap bg-indigo-100 text-indigo-700">
                    <Folder className="w-3 h-3" />{task.project}
                  </span>
                )}
                {task.priority && <span className={`px-2 py-0.5 rounded text-[10px] font-bold whitespace-nowrap ${PRIORITY_BADGE[task.priority]}`}>{PRIORITY_LABEL[task.priority]}</span>}
                {task.dueDate && (
                  <span className={`flex items-center gap-1 text-xs font-medium whitespace-nowrap ${task.dueDate < todayStr() && !task.completed ? 'text-red-500' : 'text-slate-500'}`}>
                    <Clock className="w-3.5 h-3.5 shrink-0" />{task.dueDate}
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1 md:gap-2 opacity-100 md:opacity-0 group-hover:opacity-100 transition-opacity ml-2 shrink-0">
            {!task.completed && (
              <button onClick={e => { e.stopPropagation(); onEditTask(task); }} className="p-2 text-slate-400 hover:text-orange-500 hover:bg-orange-50 rounded-lg transition-colors"><Edit2 className="w-4 h-4" /></button>
            )}
            <button onClick={e => { e.stopPropagation(); onDeleteTask(task.id); }} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"><Trash2 className="w-4 h-4" /></button>
          </div>
        </div>
      ))}
    </div>
  );
};

// ── TaskModal (Create & Edit) ───────────────────────────────────────────────
const COLORS = ['bg-red-400', 'bg-blue-400', 'bg-emerald-400', 'bg-purple-400', 'bg-pink-400', 'bg-yellow-400', 'bg-orange-400', 'bg-indigo-400', 'bg-slate-400'];

const TaskModal = ({
  isOpen, onClose, labels, projects, onSave, editingTask
}: {
  isOpen: boolean; onClose: () => void; labels: Label[]; projects: Project[];
  onSave: (task: Partial<Task> & { id?: string }) => void;
  editingTask?: Task | null;
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedLabel, setSelectedLabel] = useState('');
  const [selectedProject, setSelectedProject] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState<Priority>('media');

  useEffect(() => {
    if (editingTask) {
      setTitle(editingTask.title);
      setDescription(editingTask.description ?? '');
      setSelectedLabel(editingTask.label);
      setSelectedProject(editingTask.project ?? '');
      setDueDate(editingTask.dueDate ?? '');
      setPriority(editingTask.priority ?? 'media');
    } else {
      setTitle(''); setDescription(''); setSelectedLabel(''); setSelectedProject(''); setDueDate(''); setPriority('media');
    }
  }, [editingTask, isOpen]);

  if (!isOpen) return null;

  const handleSave = () => {
    if (!title.trim()) return;
    const labelObj = labels.find(l => l.name === selectedLabel);
    const labelColor = labelObj ? labelObj.color.replace('bg-', '').replace('-400', '') : 'slate';
    onSave({ id: editingTask?.id, title, description, label: selectedLabel || 'General', labelColor, project: selectedProject, dueDate, priority });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-[560px] bg-white rounded-xl shadow-2xl overflow-hidden flex flex-col">
        <div className="px-6 py-5 border-b border-slate-100 flex justify-between items-center">
          <h2 className="text-slate-900 text-xl font-bold tracking-tight">{editingTask ? 'Editar Tarea' : 'Crear Tarea'}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors rounded-full p-1"><X className="w-6 h-6" /></button>
        </div>
        <div className="p-6 space-y-5 overflow-y-auto max-h-[70vh]">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">Nombre de la tarea</label>
            <input type="text" placeholder="Ej: Comprar comestibles" value={title} onChange={e => setTitle(e.target.value)}
              className="block w-full rounded-lg border border-slate-300 bg-slate-50 text-slate-900 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 py-3 px-4 outline-none text-sm transition-colors placeholder:text-slate-400" />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">Descripción (opcional)</label>
            <textarea placeholder="Añade notas o detalles..." value={description} onChange={e => setDescription(e.target.value)} rows={2}
              className="block w-full rounded-lg border border-slate-300 bg-slate-50 text-slate-900 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 py-3 px-4 outline-none text-sm transition-colors placeholder:text-slate-400 resize-none" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700">Etiqueta</label>
              <div className="relative">
                <select value={selectedLabel} onChange={e => setSelectedLabel(e.target.value)}
                  className="block w-full appearance-none rounded-lg border border-slate-300 bg-slate-50 text-slate-900 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 py-3 pl-4 pr-10 outline-none text-sm">
                  <option value="">Seleccionar etiqueta</option>
                  {labels.map(l => <option key={l.id} value={l.name}>{l.name}</option>)}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-slate-500"><ChevronDown className="w-5 h-5" /></div>
              </div>
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700">Proyecto</label>
              <div className="relative">
                <select value={selectedProject} onChange={e => setSelectedProject(e.target.value)}
                  className="block w-full appearance-none rounded-lg border border-slate-300 bg-slate-50 text-slate-900 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 py-3 pl-4 pr-10 outline-none text-sm">
                  <option value="">Sin proyecto</option>
                  {projects.map(p => <option key={p.id} value={p.name}>{p.name}</option>)}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-slate-500"><Folder className="w-5 h-5" /></div>
              </div>
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700">Prioridad</label>
              <div className="relative">
                <select value={priority} onChange={e => setPriority(e.target.value as Priority)}
                  className="block w-full appearance-none rounded-lg border border-slate-300 bg-slate-50 text-slate-900 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 py-3 pl-4 pr-10 outline-none text-sm">
                  <option value="alta">🔴 Alta</option>
                  <option value="media">🟡 Media</option>
                  <option value="baja">🟢 Baja</option>
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-slate-500"><AlertCircle className="w-5 h-5" /></div>
              </div>
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700">Fecha límite</label>
              <div className="relative group">
                <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)}
                  className="block w-full rounded-lg border border-slate-300 bg-slate-50 text-slate-900 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 py-3 pl-4 pr-12 outline-none text-sm" />
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-slate-400 group-focus-within:text-orange-500 transition-colors"><CalendarIcon className="w-5 h-5" /></div>
              </div>
            </div>
          </div>
        </div>
        <div className="bg-slate-50 px-6 py-4 flex flex-col sm:flex-row-reverse gap-3 border-t border-slate-100">
          <button onClick={handleSave} className="inline-flex w-full sm:w-auto items-center justify-center rounded-lg bg-orange-500 px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 transition-all">
            {editingTask ? 'Guardar Cambios' : 'Crear Tarea'}
          </button>
          <button onClick={onClose} className="inline-flex w-full sm:w-auto items-center justify-center rounded-lg border border-slate-300 bg-white px-6 py-2.5 text-sm font-bold text-slate-700 shadow-sm hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2 transition-all">
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
};

// ── SettingsModal ──────────────────────────────────────────────────────────
const SettingsModal = ({
  isOpen, onClose, userProfile, onSaveProfile
}: {
  isOpen: boolean; onClose: () => void; userProfile: UserProfile; onSaveProfile: (p: UserProfile) => void;
}) => {
  const [firstName, setFirstName] = useState(userProfile.firstName);
  const [lastName, setLastName] = useState(userProfile.lastName);
  const [avatarUrl, setAvatarUrl] = useState(userProfile.avatarUrl);
  useEffect(() => { if (isOpen) { setFirstName(userProfile.firstName); setLastName(userProfile.lastName); setAvatarUrl(userProfile.avatarUrl); } }, [isOpen, userProfile]);
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-[560px] bg-white rounded-xl shadow-2xl overflow-hidden flex flex-col">
        <div className="px-6 py-5 border-b border-slate-100 flex justify-between items-center">
          <h2 className="text-slate-900 text-xl font-bold tracking-tight">Ajustes de Perfil</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors rounded-full p-1"><X className="w-6 h-6" /></button>
        </div>
        <div className="p-6 space-y-5">
          {[['Nombre', firstName, setFirstName, 'first-name'], ['Apellidos', lastName, setLastName, 'last-name'], ['URL del Avatar', avatarUrl, setAvatarUrl, 'avatar-url']].map(([label, val, setter, id]) => (
            <div key={id as string} className="space-y-2">
              <label htmlFor={id as string} className="block text-sm font-medium text-slate-700">{label as string}</label>
              <input type="text" id={id as string} value={val as string} onChange={e => (setter as React.Dispatch<React.SetStateAction<string>>)(e.target.value)}
                className="block w-full rounded-lg border border-slate-300 bg-slate-50 text-slate-900 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 py-3 px-4 outline-none text-sm" />
            </div>
          ))}
        </div>
        <div className="bg-slate-50 px-6 py-4 flex flex-col sm:flex-row-reverse gap-3 border-t border-slate-100">
          <button onClick={() => { onSaveProfile({ firstName, lastName, avatarUrl }); onClose(); }} className="inline-flex w-full sm:w-auto items-center justify-center rounded-lg bg-orange-500 px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 transition-all">Guardar Cambios</button>
          <button onClick={onClose} className="inline-flex w-full sm:w-auto items-center justify-center rounded-lg border border-slate-300 bg-white px-6 py-2.5 text-sm font-bold text-slate-700 shadow-sm hover:bg-slate-50 transition-all">Cancelar</button>
        </div>
      </div>
    </div>
  );
};

// ── ManageLabelsModal ──────────────────────────────────────────────────────
const ManageLabelsModal = ({
  isOpen, onClose, labels, onAddLabel, onUpdateLabel, onDeleteLabel
}: {
  isOpen: boolean; onClose: () => void; labels: Label[];
  onAddLabel: (n: string, c: string) => void; onUpdateLabel: (id: string, n: string, c: string) => void; onDeleteLabel: (id: string) => void;
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState(''); const [editColor, setEditColor] = useState('');
  const [newName, setNewName] = useState(''); const [newColor, setNewColor] = useState('bg-slate-400');
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-[560px] bg-white rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]">
        <div className="px-6 py-5 border-b border-slate-100 flex justify-between items-center">
          <h2 className="text-slate-900 text-xl font-bold tracking-tight">Gestionar Etiquetas</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 rounded-full p-1"><X className="w-6 h-6" /></button>
        </div>
        <div className="p-6 overflow-y-auto space-y-4">
          <div className="flex items-center gap-2 mb-6">
            <input type="text" placeholder="Nueva etiqueta..." value={newName} onChange={e => setNewName(e.target.value)}
              className="flex-1 rounded-lg border border-slate-300 bg-slate-50 text-slate-900 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 py-2 px-3 outline-none text-sm" />
            <select value={newColor} onChange={e => setNewColor(e.target.value)}
              className="rounded-lg border border-slate-300 bg-slate-50 text-slate-900 focus:border-orange-500 py-2 px-3 outline-none text-sm">
              {COLORS.map(c => <option key={c} value={c}>{c.replace('bg-', '').replace('-400', '')}</option>)}
            </select>
            <button onClick={() => { if (newName.trim()) { onAddLabel(newName.trim(), newColor); setNewName(''); } }} className="p-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors"><Plus className="w-5 h-5" /></button>
          </div>
          <div className="space-y-2">
            {labels.map(label => (
              <div key={label.id} className="flex items-center justify-between p-3 border border-slate-100 rounded-lg hover:bg-slate-50">
                {editingId === label.id ? (
                  <div className="flex items-center gap-2 flex-1">
                    <input type="text" value={editName} onChange={e => setEditName(e.target.value)}
                      className="flex-1 rounded-lg border border-slate-300 bg-white text-slate-900 focus:border-orange-500 py-1.5 px-2 outline-none text-sm" />
                    <select value={editColor} onChange={e => setEditColor(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white text-slate-900 focus:border-orange-500 py-1.5 px-2 outline-none text-sm">
                      {COLORS.map(c => <option key={c} value={c}>{c.replace('bg-', '').replace('-400', '')}</option>)}
                    </select>
                    <button onClick={() => { onUpdateLabel(label.id, editName, editColor); setEditingId(null); }} className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg"><Check className="w-4 h-4" /></button>
                    <button onClick={() => setEditingId(null)} className="p-1.5 text-slate-400 hover:bg-slate-100 rounded-lg"><X className="w-4 h-4" /></button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-3"><span className={`w-3 h-3 rounded-full ${label.color}`} /><span className="text-sm font-medium text-slate-700">{label.name}</span></div>
                    <div className="flex items-center gap-1">
                      <button onClick={() => { setEditingId(label.id); setEditName(label.name); setEditColor(label.color); }} className="p-1.5 text-slate-400 hover:text-orange-500 hover:bg-orange-50 rounded-lg transition-colors"><Edit2 className="w-4 h-4" /></button>
                      <button onClick={() => onDeleteLabel(label.id)} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// ── ManageProjectsModal ────────────────────────────────────────────────────
const ManageProjectsModal = ({
  isOpen, onClose, projects, onAddProject, onUpdateProject, onDeleteProject
}: {
  isOpen: boolean; onClose: () => void; projects: Project[];
  onAddProject: (n: string) => void; onUpdateProject: (id: string, n: string) => void; onDeleteProject: (id: string) => void;
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [newName, setNewName] = useState('');
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-[560px] bg-white rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]">
        <div className="px-6 py-5 border-b border-slate-100 flex justify-between items-center">
          <h2 className="text-slate-900 text-xl font-bold tracking-tight">Gestionar Proyectos</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 rounded-full p-1"><X className="w-6 h-6" /></button>
        </div>
        <div className="p-6 overflow-y-auto space-y-4">
          <div className="flex items-center gap-2 mb-6">
            <input type="text" placeholder="Nuevo proyecto..." value={newName} onChange={e => setNewName(e.target.value)}
              className="flex-1 rounded-lg border border-slate-300 bg-slate-50 text-slate-900 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 py-2 px-3 outline-none text-sm" />
            <button onClick={() => { if (newName.trim()) { onAddProject(newName.trim()); setNewName(''); } }} className="p-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors"><Plus className="w-5 h-5" /></button>
          </div>
          <div className="space-y-2">
            {projects.map(project => (
              <div key={project.id} className="flex items-center justify-between p-3 border border-slate-100 rounded-lg hover:bg-slate-50">
                {editingId === project.id ? (
                  <div className="flex items-center gap-2 flex-1">
                    <input type="text" value={editName} onChange={e => setEditName(e.target.value)}
                      className="flex-1 rounded-lg border border-slate-300 bg-white text-slate-900 focus:border-orange-500 py-1.5 px-2 outline-none text-sm" />
                    <button onClick={() => { onUpdateProject(project.id, editName); setEditingId(null); }} className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg"><Check className="w-4 h-4" /></button>
                    <button onClick={() => setEditingId(null)} className="p-1.5 text-slate-400 hover:bg-slate-100 rounded-lg"><X className="w-4 h-4" /></button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-3"><Folder className="w-4 h-4 text-slate-400" /><span className="text-sm font-medium text-slate-700">{project.name}</span></div>
                    <div className="flex items-center gap-1">
                      <button onClick={() => { setEditingId(project.id); setEditName(project.name); }} className="p-1.5 text-slate-400 hover:text-orange-500 hover:bg-orange-50 rounded-lg transition-colors"><Edit2 className="w-4 h-4" /></button>
                      <button onClick={() => onDeleteProject(project.id)} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// ── App ────────────────────────────────────────────────────────────────────
// ── PDF helpers ───────────────────────────────────────────────────────────
const PRINT_BASE_STYLES = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: Arial, sans-serif; padding: 1.5cm; color: #334155; background: #fff; }
  h1 { font-size: 20px; font-weight: bold; margin-bottom: 20px; color: #0f172a; }
  .grid7 { display: grid; grid-template-columns: repeat(7, 1fr); gap: 10px; }
  .day-col { border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px; min-height: 120px; vertical-align: top; }
  .day-col.today { border-color: #f97316; background: #fff7ed; }
  .day-name { font-size: 9px; font-weight: bold; text-transform: uppercase; text-align: center; color: #94a3b8; letter-spacing: 0.05em; }
  .day-num { font-size: 18px; font-weight: bold; text-align: center; margin-bottom: 10px; color: #334155; }
  .day-col.today .day-name,.day-col.today .day-num { color: #f97316; }
  .task { font-size: 10px; padding: 6px 8px; margin-bottom: 8px; border-radius: 4px; background: #f8fafc; border-left: 3px solid #e2e8f0; line-height: 2; }
  .task.done { text-decoration: line-through; opacity: 0.45; }
  .task.alta { border-left-color: #ef4444; }
  .task.media { border-left-color: #eab308; }
  .task.baja { border-left-color: #22c55e; }
  .task-title { font-weight: 600; display: block; line-height: 2; }
  .task-label { font-size: 9px; color: #64748b; display: block; line-height: 1.8; }
  .month-header { display: grid; grid-template-columns: repeat(7,1fr); gap: 4px; margin-bottom: 6px; }
  .month-header-cell { text-align: center; font-size: 10px; font-weight: 700; text-transform: uppercase; color: #94a3b8; padding: 6px 4px; }
  .month-grid { display: grid; grid-template-columns: repeat(7,1fr); gap: 6px; }
  .month-cell { border: 1px solid #e2e8f0; border-radius: 6px; padding: 8px; min-height: 90px; }
  .month-cell.other-month { background: #f8fafc; border-color: transparent; }
  .month-cell.today { border-color: #f97316; background: #fff7ed; }
  .month-day-num { font-size: 12px; font-weight: 700; text-align: right; color: #334155; margin-bottom: 6px; }
  .month-cell.today .month-day-num { color: #f97316; }
  .month-cell.other-month .month-day-num { color: #cbd5e1; }
  .month-task { font-size: 9px; padding: 3px 5px; margin-bottom: 5px; border-radius: 3px; background: #fed7aa; color: #9a3412; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1.8; }
  .month-task.done { background: #f1f5f9; color: #94a3b8; text-decoration: line-through; }
  @media print { @page { size: A4 landscape; margin: 0; } body { padding: 1.5cm; } }
`;

function printWeekPDF(days: Date[], tasks: Task[], weekLabel: string) {
  const DAY_NAMES = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  const todayS = todayStr();
  const cols = days.map((day, i) => {
    const ds = day.toISOString().split('T')[0];
    const isToday = ds === todayS;
    const dayTasks = tasks.filter(t => t.dueDate === ds);
    const taskRows = dayTasks.map(t =>
      `<div class="task${t.completed ? ' done' : ''}${t.priority ? ' ' + t.priority : ''}">
        <span class="task-title">${t.title}</span>
        <span class="task-label">${[t.label, t.project].filter(Boolean).join(' · ')}</span>
      </div>`
    ).join('');
    return `<div class="day-col${isToday ? ' today' : ''}">
      <div class="day-name">${DAY_NAMES[i]}</div>
      <div class="day-num">${day.getDate()}</div>
      ${taskRows || '<span style="font-size:10px;color:#cbd5e1">Sin tareas</span>'}
    </div>`;
  }).join('');
  const html = `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><title>Esta es tu semana Ramiro</title><style>${PRINT_BASE_STYLES}</style></head><body>
    <h1>Esta es tu semana Ramiro</h1>
    <div class="grid7">${cols}</div>
  </body></html>`;
  const win = window.open('', '_blank');
  if (!win) { alert('Permite ventanas emergentes para descargar el PDF'); return; }
  win.document.write(html);
  win.document.close();
  win.onload = () => { win.print(); };
}

function printMonthPDF(
  cells: (Date | null)[], month: number, monthName: string, tasks: Task[]
) {
  const DAY_NAMES = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  const todayS = todayStr();
  const headerCells = DAY_NAMES.map(d => `<div class="month-header-cell">${d}</div>`).join('');
  const gridCells = cells.map(d => {
    const isCurrentMonth = d!.getMonth() === month;
    const ds = d!.toISOString().split('T')[0];
    const isToday = ds === todayS;
    const dayTasks = tasks.filter(t => t.dueDate === ds);
    const taskRows = dayTasks.map(t =>
      `<div class="month-task${t.completed ? ' done' : ''}">${t.title}</div>`
    ).join('');
    return `<div class="month-cell${isToday ? ' today' : ''}${!isCurrentMonth ? ' other-month' : ''}">
      <div class="month-day-num">${d!.getDate()}</div>
      ${isCurrentMonth ? taskRows : ''}
    </div>`;
  }).join('');
  const html = `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><title>Así tienes el mes Ramiro</title><style>${PRINT_BASE_STYLES}</style></head><body>
    <h1 style="text-transform:capitalize">Así tienes el mes Ramiro</h1>
    <div class="month-header">${headerCells}</div>
    <div class="month-grid">${gridCells}</div>
  </body></html>`;
  const win = window.open('', '_blank');
  if (!win) { alert('Permite ventanas emergentes para descargar el PDF'); return; }
  win.document.write(html);
  win.document.close();
  win.onload = () => { win.print(); };
}

// ── WeekView ──────────────────────────────────────────────────────────────
const WeekView = ({
  tasks, offset, onPrev, onNext, onEditTask, onDeleteTask, toggleTask, onNewTask
}: {
  tasks: Task[]; offset: number;
  onPrev: () => void; onNext: () => void;
  onEditTask: (t: Task) => void; onDeleteTask: (id: string) => void;
  toggleTask: (id: string) => void; onNewTask: (date: string) => void;
}) => {
  const now = new Date();
  const base = new Date(now);
  base.setDate(now.getDate() + offset * 7);
  const dow = base.getDay();
  const mondayOff = dow === 0 ? -6 : 1 - dow;
  const monday = new Date(base);
  monday.setDate(base.getDate() + mondayOff);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d;
  });
  const DAY_NAMES = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  const todayS = todayStr();
  const weekLabel = `${monday.getDate()} ${monday.toLocaleString('es-ES', { month: 'short' })} – ${days[6].getDate()} ${days[6].toLocaleString('es-ES', { month: 'short', year: 'numeric' })}`;
  return (
    <div className="flex flex-col gap-4">
      {/* Nav */}
      <div className="flex items-center justify-between">
        <button onClick={onPrev} className="p-2 rounded-lg text-slate-500 hover:text-orange-500 hover:bg-orange-50 transition-colors">‹ Anterior</button>
        <span className="text-sm font-semibold text-slate-700 capitalize">{weekLabel}</span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => printWeekPDF(days, tasks, weekLabel)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-slate-600 border border-slate-200 bg-white hover:border-orange-400 hover:text-orange-500 hover:bg-orange-50 transition-all shadow-sm"
          >
            <Printer className="w-4 h-4" /><span className="hidden sm:inline">Descargar PDF</span>
          </button>
          <button onClick={onNext} className="p-2 rounded-lg text-slate-500 hover:text-orange-500 hover:bg-orange-50 transition-colors">Siguiente ›</button>
        </div>
      </div>
      {/* Grid */}
      <div className="grid grid-cols-7 gap-2">
        {days.map((day, i) => {
          const ds = day.toISOString().split('T')[0];
          const isToday = ds === todayS;
          const dayTasks = tasks.filter(t => t.dueDate === ds);
          return (
            <div key={ds} className={`min-h-28 flex flex-col rounded-xl border p-2 transition-all ${isToday ? 'border-orange-400 bg-orange-50/60' : 'border-slate-200 bg-white'}`}>
              <div className="flex flex-col items-center mb-2">
                <span className={`text-[10px] font-bold uppercase tracking-wider ${isToday ? 'text-orange-500' : 'text-slate-400'}`}>{DAY_NAMES[i]}</span>
                <span className={`text-lg font-bold ${isToday ? 'text-orange-500' : 'text-slate-700'}`}>{day.getDate()}</span>
              </div>
              <div className="flex flex-col gap-1 flex-1">
                {dayTasks.map(t => (
                  <div key={t.id} className={`group relative rounded-lg px-2 py-1 text-[11px] font-medium leading-tight cursor-pointer transition-all ${t.completed ? 'line-through opacity-40 bg-slate-100 text-slate-500' : 'bg-white border border-slate-200 text-slate-700 hover:border-orange-300 hover:bg-orange-50'}`}
                    onClick={() => toggleTask(t.id)}>
                    <span className={`inline-block w-1.5 h-1.5 rounded-full mr-1 ${getLabelColors(t.labelColor).includes('indigo') ? 'bg-indigo-400' : getLabelColors(t.labelColor).includes('emerald') ? 'bg-emerald-400' : getLabelColors(t.labelColor).includes('red') ? 'bg-red-400' : getLabelColors(t.labelColor).includes('blue') ? 'bg-blue-400' : 'bg-slate-400'}`} />
                    {t.title}
                    <div className="hidden group-hover:flex absolute right-1 top-0.5 gap-0.5">
                      <button onClick={e => { e.stopPropagation(); onEditTask(t); }} className="p-0.5 text-slate-400 hover:text-orange-500 rounded"><Edit2 className="w-3 h-3" /></button>
                      <button onClick={e => { e.stopPropagation(); onDeleteTask(t.id); }} className="p-0.5 text-slate-400 hover:text-red-500 rounded"><Trash2 className="w-3 h-3" /></button>
                    </div>
                  </div>
                ))}
              </div>
              <button onClick={() => onNewTask(ds)} className="mt-1 text-slate-300 hover:text-orange-400 transition-colors flex justify-center">
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ── MonthView ──────────────────────────────────────────────────────────────
const MonthView = ({
  tasks, offset, onPrev, onNext, onEditTask, onDeleteTask, toggleTask, onNewTask
}: {
  tasks: Task[]; offset: number;
  onPrev: () => void; onNext: () => void;
  onEditTask: (t: Task) => void; onDeleteTask: (id: string) => void;
  toggleTask: (id: string) => void; onNewTask: (date: string) => void;
}) => {
  const now = new Date();
  const year = now.getFullYear();
  const month = ((now.getMonth() + offset) % 12 + 12) % 12;
  const yearAdj = year + Math.floor((now.getMonth() + offset) / 12);
  const firstDay = new Date(yearAdj, month, 1);
  const lastDay = new Date(yearAdj, month + 1, 0);
  const startDow = firstDay.getDay(); // 0=Sun
  const leadingDays = startDow === 0 ? 6 : startDow - 1; // shift to Mon-start
  const totalCells = Math.ceil((leadingDays + lastDay.getDate()) / 7) * 7;
  const cells: (Date | null)[] = Array.from({ length: totalCells }, (_, i) => {
    const d = new Date(firstDay);
    d.setDate(1 - leadingDays + i);
    return d;
  });
  const DAY_NAMES = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  const todayS = todayStr();
  const monthName = firstDay.toLocaleString('es-ES', { month: 'long', year: 'numeric' });
  return (
    <div className="flex flex-col gap-4">
      {/* Nav */}
      <div className="flex items-center justify-between">
        <button onClick={onPrev} className="p-2 rounded-lg text-slate-500 hover:text-orange-500 hover:bg-orange-50 transition-colors">‹ Anterior</button>
        <span className="text-sm font-semibold text-slate-700 capitalize">{monthName}</span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => printMonthPDF(cells, month, monthName, tasks)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-slate-600 border border-slate-200 bg-white hover:border-orange-400 hover:text-orange-500 hover:bg-orange-50 transition-all shadow-sm"
          >
            <Printer className="w-4 h-4" /><span className="hidden sm:inline">Descargar PDF</span>
          </button>
          <button onClick={onNext} className="p-2 rounded-lg text-slate-500 hover:text-orange-500 hover:bg-orange-50 transition-colors">Siguiente ›</button>
        </div>
      </div>
      {/* Header */}
      <div className="grid grid-cols-7 gap-1 mb-1">
        {DAY_NAMES.map(d => <div key={d} className="text-center text-[11px] font-bold text-slate-400 uppercase tracking-wider py-1">{d}</div>)}
      </div>
      {/* Grid */}
      <div className="grid grid-cols-7 gap-1">
        {cells.map((d, i) => {
          const isCurrentMonth = d!.getMonth() === month;
          const ds = d!.toISOString().split('T')[0];
          const isToday = ds === todayS;
          const dayTasks = tasks.filter(t => t.dueDate === ds);
          return (
            <div key={i} className={`min-h-20 flex flex-col rounded-xl border p-1.5 transition-all ${isToday ? 'border-orange-400 bg-orange-50/60' :
              isCurrentMonth ? 'border-slate-200 bg-white' :
                'border-transparent bg-slate-50/50'
              }`}>
              <button
                onClick={() => { if (isCurrentMonth) onNewTask(ds); }}
                className={`self-end text-xs font-bold w-7 h-7 flex items-center justify-center rounded-full mb-1 transition-all ${isToday ? 'bg-orange-500 text-white' :
                  isCurrentMonth ? 'text-slate-700 hover:bg-orange-100 hover:text-orange-600' :
                    'text-slate-300'
                  }`}
              >{d!.getDate()}</button>
              <div className="flex flex-col gap-0.5 overflow-hidden flex-1">
                {dayTasks.slice(0, 3).map(t => (
                  <div key={t.id}
                    className={`group relative rounded px-1.5 py-0.5 text-[10px] font-medium leading-tight cursor-pointer truncate transition-all ${t.completed ? 'line-through opacity-40 bg-slate-100 text-slate-400' :
                      'bg-orange-100 text-orange-800 hover:bg-orange-200'
                      }`}
                    onClick={() => toggleTask(t.id)}>
                    {t.title}
                  </div>
                ))}
                {dayTasks.length > 3 && (
                  <span className="text-[10px] text-slate-400 font-medium pl-1">+{dayTasks.length - 3} más</span>
                )}
              </div>
              {isCurrentMonth && (
                <button
                  onClick={e => { e.stopPropagation(); onNewTask(ds); }}
                  className="mt-1 text-slate-300 hover:text-orange-400 transition-colors flex justify-center w-full"
                >
                  <Plus className="w-3 h-3" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default function App() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isManageLabelsOpen, setIsManageLabelsOpen] = useState(false);
  const [isManageProjectsOpen, setIsManageProjectsOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const [tasks, setTasks] = useState<Task[]>(() => load('tasks', DEFAULT_TASKS));
  const [labels, setLabels] = useState<Label[]>(() => load('labels', DEFAULT_LABELS));
  const [projects, setProjects] = useState<Project[]>(() => load('projects', DEFAULT_PROJECTS));
  const [userProfile, setUserProfile] = useState<UserProfile>(() => load('userProfile', {
    firstName: 'María', lastName: '', avatarUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCgrdOgj_ZuHJxhI3XjQJElE1sYidHBEuJoolVJtRFcTSt-ONT9D14s9sZiFlfQV920W_OWfS4-gTtX5rWlc5wL6FrN63ZtJ7efK8exo-o9RSulMo5JdTCSzbw6sH1tdQxqXEswurj4X4EAgBKvAZSqpRaMKJWncuYVFZ2wzkXs838u-k0dyA0sDpk6BTB1QgbNiKgVBWZIRHx3iXhigreqh7kzaBEYsrVwp0EfSBlE4xT200TuDLDT_O0Yt0hosxWVvmxrP3FqhxZn'
  }));

  const [activeView, setActiveView] = useState<ActiveView>('myday');
  const [activeTab, setActiveTab] = useState('Todas');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc' | null>(null);
  const [calendarOffset, setCalendarOffset] = useState(0);

  const handleNewTaskForDate = (date: string) => {
    setEditingTask(null);
    // Pre-fill date via a temp task shell — open modal
    setEditingTask({ id: '', title: '', label: '', labelColor: 'slate', completed: false, dueDate: date } as any);
    setIsModalOpen(true);
  };

  // Persist to localStorage
  useEffect(() => { save('tasks', tasks); }, [tasks]);
  useEffect(() => { save('labels', labels); }, [labels]);
  useEffect(() => { save('projects', projects); }, [projects]);
  useEffect(() => { save('userProfile', userProfile); }, [userProfile]);

  // Handlers
  const handleAddLabel = (name: string, color: string) => setLabels(prev => [...prev, { id: Date.now().toString(), name, color }]);
  const handleUpdateLabel = (id: string, name: string, color: string) => setLabels(prev => prev.map(l => l.id === id ? { ...l, name, color } : l));
  const handleDeleteLabel = (id: string) => setLabels(prev => prev.filter(l => l.id !== id));
  const handleAddProject = (name: string) => setProjects(prev => [...prev, { id: Date.now().toString(), name }]);
  const handleUpdateProject = (id: string, name: string) => setProjects(prev => prev.map(p => p.id === id ? { ...p, name } : p));
  const handleDeleteProject = (id: string) => setProjects(prev => prev.filter(p => p.id !== id));

  const handleSaveTask = (data: Partial<Task> & { id?: string }) => {
    if (data.id) {
      setTasks(prev => prev.map(t => t.id === data.id ? { ...t, ...data } as Task : t));
    } else {
      const newTask: Task = { completed: false, title: data.title!, label: data.label!, labelColor: data.labelColor!, ...data, id: Date.now().toString() };
      setTasks(prev => [...prev, newTask]);
    }
    setEditingTask(null);
  };

  const toggleTask = (id: string) => setTasks(prev => prev.map(t => t.id === id ? { ...t, completed: !t.completed } : t));

  const handleDeleteTask = (id: string) => {
    if (window.confirm('¿Eliminar esta tarea?')) setTasks(prev => prev.filter(t => t.id !== id));
  };

  const handleEditTask = (task: Task) => { setEditingTask(task); setIsModalOpen(true); };

  // Computed filtered tasks
  const filteredTasks = useMemo(() => {
    let list = [...tasks];

    // View filter helpers
    const now = new Date();
    const dayOfWeek = now.getDay(); // 0=Sun
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(now); monday.setDate(now.getDate() + mondayOffset); monday.setHours(0, 0, 0, 0);
    const sunday = new Date(monday); sunday.setDate(monday.getDate() + 6); sunday.setHours(23, 59, 59, 999);
    const weekStart = monday.toISOString().split('T')[0];
    const weekEnd = sunday.toISOString().split('T')[0];
    const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const monthEnd = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;

    // View filter
    if (activeView === 'myday') { /* show all */ }
    else if (activeView === 'upcoming') list = list.filter(t => !t.completed && t.dueDate && t.dueDate > todayStr());
    else if (activeView === 'week') list = list.filter(t => t.dueDate && t.dueDate >= weekStart && t.dueDate <= weekEnd);
    else if (activeView === 'month') list = list.filter(t => t.dueDate && t.dueDate >= monthStart && t.dueDate <= monthEnd);
    else if (activeView === 'completed') list = list.filter(t => t.completed);
    else if (activeView.startsWith('label:')) {
      const id = activeView.split(':')[1];
      const labelName = labels.find(l => l.id === id)?.name;
      if (labelName) list = list.filter(t => t.label === labelName);
    } else if (activeView.startsWith('project:')) {
      const id = activeView.split(':')[1];
      const projectName = projects.find(p => p.id === id)?.name;
      if (projectName) list = list.filter(t => t.project === projectName);
    }

    // Tab filter (only for myday view)
    if (activeView === 'myday') {
      if (activeTab === 'Pendientes') list = list.filter(t => !t.completed);
      else if (activeTab === 'Completadas') list = list.filter(t => t.completed);
    }

    // Search filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(t => t.title.toLowerCase().includes(q) || (t.description ?? '').toLowerCase().includes(q));
    }

    // Sort
    if (sortOrder) {
      list.sort((a, b) => {
        const da = a.dueDate ?? '';
        const db = b.dueDate ?? '';
        return sortOrder === 'asc' ? da.localeCompare(db) : db.localeCompare(da);
      });
    }

    return list;
  }, [tasks, activeView, activeTab, searchQuery, sortOrder, labels, projects]);

  return (
    <div className="bg-slate-50 text-slate-700 h-screen overflow-hidden flex font-sans">
      <Sidebar
        isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)}
        onNewTask={() => { setEditingTask(null); setIsModalOpen(true); setIsSidebarOpen(false); }}
        labels={labels} projects={projects}
        onManageLabels={() => { setIsManageLabelsOpen(true); setIsSidebarOpen(false); }}
        onManageProjects={() => { setIsManageProjectsOpen(true); setIsSidebarOpen(false); }}
        userProfile={userProfile}
        activeView={activeView} onSelectView={v => { setActiveView(v); setActiveTab('Todas'); setSearchQuery(''); setCalendarOffset(0); }}
      />

      <main className="flex-1 flex flex-col h-full overflow-hidden bg-slate-50 relative">
        <Header
          onOpenSettings={() => setIsSettingsOpen(true)}
          onOpenSidebar={() => setIsSidebarOpen(true)}
          searchQuery={searchQuery} onSearchChange={setSearchQuery}
          activeView={activeView} labels={labels} projects={projects}
        />

        <div className="flex-1 overflow-y-auto px-4 md:px-8 pb-8">
          <div className="max-w-5xl mx-auto flex flex-col gap-6 md:gap-8">

            {activeView === 'week' ? (
              <WeekView
                tasks={tasks}
                offset={calendarOffset}
                onPrev={() => setCalendarOffset(o => o - 1)}
                onNext={() => setCalendarOffset(o => o + 1)}
                onEditTask={handleEditTask}
                onDeleteTask={handleDeleteTask}
                toggleTask={toggleTask}
                onNewTask={handleNewTaskForDate}
              />
            ) : activeView === 'month' ? (
              <MonthView
                tasks={tasks}
                offset={calendarOffset}
                onPrev={() => setCalendarOffset(o => o - 1)}
                onNext={() => setCalendarOffset(o => o + 1)}
                onEditTask={handleEditTask}
                onDeleteTask={handleDeleteTask}
                toggleTask={toggleTask}
                onNewTask={handleNewTaskForDate}
              />
            ) : (
              <>
                <ProgressCards tasks={tasks} projects={projects} />
                <div className="flex flex-col gap-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    {activeView === 'myday' && (
                      <div className="flex items-center gap-1 md:gap-2 bg-slate-100 p-1 rounded-xl overflow-x-auto">
                        {['Todas', 'Pendientes', 'Completadas'].map(tab => (
                          <button key={tab} onClick={() => setActiveTab(tab)}
                            className={`px-3 md:px-4 py-1.5 rounded-lg text-sm transition-all whitespace-nowrap ${activeTab === tab ? 'bg-white text-slate-900 font-semibold shadow-sm' : 'text-slate-500 hover:text-slate-700 font-medium'}`}>
                            {tab}
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="flex items-center gap-2 ml-auto">
                      <button
                        onClick={() => setSortOrder(s => s === 'asc' ? 'desc' : s === 'desc' ? null : 'asc')}
                        className={`flex items-center gap-2 text-sm cursor-pointer transition-colors px-3 py-1.5 rounded-lg ${sortOrder ? 'text-orange-500 bg-orange-50 font-medium' : 'text-slate-500 hover:text-slate-700'}`}
                      >
                        <ArrowUpDown className="w-4 h-4" />
                        <span className="hidden sm:inline">{sortOrder === 'asc' ? 'Fecha ↑' : sortOrder === 'desc' ? 'Fecha ↓' : 'Ordenar por fecha'}</span>
                      </button>
                    </div>
                  </div>
                  <TaskList tasks={filteredTasks} toggleTask={toggleTask} onEditTask={handleEditTask} onDeleteTask={handleDeleteTask} />
                  <button
                    onClick={() => { setEditingTask(null); setIsModalOpen(true); }}
                    className="flex items-center gap-3 p-3 rounded-lg border border-dashed border-slate-300 text-slate-500 hover:border-orange-500 hover:text-orange-500 hover:bg-orange-500/5 transition-all w-full group"
                  >
                    <Plus className="w-5 h-5" /><span className="text-sm font-medium">Añadir tarea rápida</span>
                  </button>
                </div>
              </>
            )}

          </div>
        </div>
      </main>

      <TaskModal
        isOpen={isModalOpen} onClose={() => { setIsModalOpen(false); setEditingTask(null); }}
        labels={labels} projects={projects} onSave={handleSaveTask} editingTask={editingTask}
      />
      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} userProfile={userProfile} onSaveProfile={setUserProfile} />
      <ManageLabelsModal isOpen={isManageLabelsOpen} onClose={() => setIsManageLabelsOpen(false)} labels={labels} onAddLabel={handleAddLabel} onUpdateLabel={handleUpdateLabel} onDeleteLabel={handleDeleteLabel} />
      <ManageProjectsModal isOpen={isManageProjectsOpen} onClose={() => setIsManageProjectsOpen(false)} projects={projects} onAddProject={handleAddProject} onUpdateProject={handleUpdateProject} onDeleteProject={handleDeleteProject} />
    </div>
  );
}
