import { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Circle,
  Edit3,
  Plus,
  Search,
  Target,
  Trash2,
} from 'lucide-react';
import { taskService, goalService } from '../services/taskService';
import { useToast } from '../context/ToastContext';
import {
  Badge,
  ConfirmDialog,
  EmptyState,
  Modal,
  PageHeader,
  PageLoader,
  ProgressBar,
} from '../components/common';
import { PRIORITY_META, SUBJECTS } from '../utils/constants';
import { formatDate, formatMinutes, getApiErrorMessage } from '../utils/formatters';

export const TasksPage = () => {
  const toast = useToast();

  const [tasks, setTasks] = useState([]);
  const [taskStats, setTaskStats] = useState({ total: 0, completed: 0, pending: 0, completionRate: 0 });
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState('all'); // all | pending | completed
  const [priorityFilter, setPriorityFilter] = useState('');
  const [search, setSearch] = useState('');

  const [taskModal, setTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    subject: 'Computer Science',
    priority: 'medium',
    dueDate: '',
    estimatedMinutes: 25,
  });

  const [goalModal, setGoalModal] = useState(false);
  const [goalForm, setGoalForm] = useState({
    title: '',
    description: '',
    type: 'daily',
    subject: 'All Subjects',
    targetMinutes: 120,
  });

  const [deleteTarget, setDeleteTarget] = useState(null); // { kind: 'task'|'goal', id }

  const loadAll = useCallback(async () => {
    try {
      const [tRes, gRes] = await Promise.all([
        taskService.list({
          status: statusFilter !== 'all' ? statusFilter : undefined,
          priority: priorityFilter || undefined,
          search: search.trim() || undefined,
        }),
        goalService.list(),
      ]);
      setTasks(tRes.tasks || []);
      setTaskStats(tRes.stats || { total: 0, completed: 0, pending: 0, completionRate: 0 });
      setGoals(gRes.goals || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, priorityFilter, search, toast]);

  useEffect(() => {
    const t = setTimeout(loadAll, 200);
    return () => clearTimeout(t);
  }, [loadAll]);

  const openNewTask = () => {
    setEditingTask(null);
    setTaskForm({
      title: '',
      description: '',
      subject: 'Computer Science',
      priority: 'medium',
      dueDate: '',
      estimatedMinutes: 25,
    });
    setTaskModal(true);
  };

  const openEditTask = (task) => {
    setEditingTask(task);
    setTaskForm({
      title: task.title,
      description: task.description || '',
      subject: task.subject || 'General',
      priority: task.priority || 'medium',
      dueDate: task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 10) : '',
      estimatedMinutes: task.estimatedMinutes || 25,
    });
    setTaskModal(true);
  };

  const handleSaveTask = async (e) => {
    e.preventDefault();
    try {
      if (editingTask) {
        await taskService.update(editingTask._id, taskForm);
        toast.success('Task updated!');
      } else {
        await taskService.create(taskForm);
        toast.success('Task added!');
      }
      setTaskModal(false);
      loadAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const toggleTaskComplete = async (task) => {
    try {
      await taskService.update(task._id, { completed: !task.completed });
      loadAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleSaveGoal = async (e) => {
    e.preventDefault();
    try {
      await goalService.create(goalForm);
      toast.success('Study goal created!');
      setGoalModal(false);
      setGoalForm({
        title: '',
        description: '',
        type: 'daily',
        subject: 'All Subjects',
        targetMinutes: 120,
      });
      loadAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      if (deleteTarget.kind === 'task') {
        await taskService.remove(deleteTarget.id);
        toast.success('Task deleted.');
      } else {
        await goalService.remove(deleteTarget.id);
        toast.success('Goal removed.');
      }
      setDeleteTarget(null);
      loadAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  if (loading) return <PageLoader label="Loading your study planner..." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Tasks & Study Goals"
        subtitle="Plan daily & weekly targets, track deadlines, and watch your completion rate climb."
        actions={
          <>
            <button onClick={() => setGoalModal(true)} className="fm-btn-secondary">
              <Target className="w-4 h-4" />
              New Goal
            </button>
            <button onClick={openNewTask} className="fm-btn-primary">
              <Plus className="w-4 h-4" />
              Add Task
            </button>
          </>
        }
      />

      {/* Active Goals Section */}
      <div className="space-y-3">
        <h2 className="text-base font-bold text-fm-text flex items-center gap-2">
          <Target className="w-4 h-4 text-fm-secondary" />
          Study Goals ({goals.length})
        </h2>
        {goals.length === 0 ? (
          <div className="fm-card p-6 text-center text-sm text-fm-muted">
            No goals set yet. Create a daily or weekly study hour goal — FocusMate auto-tracks it
            from your verified Pomodoro sessions.
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {goals.map((g) => (
              <div key={g._id} className="fm-card p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Badge variant={g.type === 'daily' ? 'secondary' : 'primary'}>
                      {g.type === 'daily' ? 'Daily Goal' : 'Weekly Goal'}
                    </Badge>
                    <h3 className="text-sm font-bold text-fm-text mt-2">{g.title}</h3>
                    <p className="text-xs text-fm-muted">{g.subject}</p>
                  </div>
                  <button
                    onClick={() => setDeleteTarget({ kind: 'goal', id: g._id })}
                    className="p-1 text-fm-muted hover:text-fm-danger transition-colors"
                    aria-label="Delete goal"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-fm-muted">
                      {formatMinutes(g.currentMinutes)} / {formatMinutes(g.targetMinutes)}
                    </span>
                    <span className={g.completed ? 'text-fm-accent font-bold' : 'text-fm-text'}>
                      {g.completed ? 'Completed ✓' : `${g.progressPercentage}%`}
                    </span>
                  </div>
                  <ProgressBar
                    value={g.progressPercentage}
                    color={g.completed ? 'bg-fm-accent' : 'bg-gradient-to-r from-fm-primary to-fm-secondary'}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Overall Task Completion Progress */}
      <div className="fm-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-bold text-fm-text">Overall Task Completion</p>
            <p className="text-xs text-fm-muted">
              {taskStats.completed} completed • {taskStats.pending} pending • {taskStats.total} total
            </p>
          </div>
          <span className="font-mono text-2xl font-extrabold text-fm-accent">
            {taskStats.completionRate}%
          </span>
        </div>
        <ProgressBar value={taskStats.completionRate} height="h-2.5" color="bg-fm-accent" />
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="inline-flex p-1 rounded-xl bg-fm-surface border border-fm-border">
          {['all', 'pending', 'completed'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all ${
                statusFilter === st
                  ? 'bg-fm-primary text-white'
                  : 'text-fm-muted hover:text-fm-text'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-fm-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              className="fm-input pl-9 py-2 text-xs"
              placeholder="Search tasks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="fm-input py-2 text-xs sm:w-36"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
          >
            <option value="">All Priorities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
      </div>

      {/* Task List */}
      {tasks.length === 0 ? (
        <EmptyState
          title="No tasks match your view"
          description="Add study tasks with deadlines and priorities to stay organized."
          action={
            <button onClick={openNewTask} className="fm-btn-primary">
              <Plus className="w-4 h-4" /> Add Your First Task
            </button>
          }
        />
      ) : (
        <div className="space-y-2.5">
          {tasks.map((task) => {
            const pMeta = PRIORITY_META[task.priority] || PRIORITY_META.medium;
            const overdue =
              !task.completed && task.dueDate && new Date(task.dueDate) < new Date(Date.now() - 86400000);
            return (
              <div
                key={task._id}
                className={`fm-card p-4 flex items-start justify-between gap-4 transition-all ${
                  task.completed ? 'opacity-65' : ''
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <button
                    onClick={() => toggleTaskComplete(task)}
                    className="mt-0.5 text-fm-muted hover:text-fm-accent transition-colors shrink-0"
                    aria-label={task.completed ? 'Mark pending' : 'Mark completed'}
                  >
                    {task.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-fm-accent" />
                    ) : (
                      <Circle className="w-5 h-5" />
                    )}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p
                        className={`text-sm font-semibold ${
                          task.completed ? 'line-through text-fm-muted' : 'text-fm-text'
                        }`}
                      >
                        {task.title}
                      </p>
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${pMeta.color}`}
                      >
                        {pMeta.label}
                      </span>
                      <Badge>{task.subject}</Badge>
                    </div>
                    {task.description && (
                      <p className="text-xs text-fm-muted mt-1">{task.description}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-3 mt-2 text-[11px] text-fm-muted">
                      <span>Est. {formatMinutes(task.estimatedMinutes)}</span>
                      {task.dueDate && (
                        <span
                          className={`inline-flex items-center gap-1 ${
                            overdue ? 'text-rose-400 font-semibold' : ''
                          }`}
                        >
                          <Calendar className="w-3 h-3" />
                          {overdue ? 'Overdue • ' : 'Due '}
                          {formatDate(task.dueDate)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => openEditTask(task)}
                    className="p-2 rounded-lg text-fm-muted hover:text-fm-text hover:bg-white/5"
                    aria-label="Edit task"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setDeleteTarget({ kind: 'task', id: task._id })}
                    className="p-2 rounded-lg text-fm-muted hover:text-fm-danger hover:bg-fm-danger/10"
                    aria-label="Delete task"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Task Modal */}
      <Modal
        open={taskModal}
        onClose={() => setTaskModal(false)}
        title={editingTask ? 'Edit Study Task' : 'Add Study Task'}
      >
        <form onSubmit={handleSaveTask} className="space-y-4">
          <div>
            <label className="fm-label">Title</label>
            <input
              type="text"
              required
              maxLength={140}
              className="fm-input"
              placeholder="e.g., Solve 5 dynamic programming problems"
              value={taskForm.title}
              onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
            />
          </div>
          <div>
            <label className="fm-label">Description (optional)</label>
            <textarea
              rows={2}
              className="fm-input resize-none"
              value={taskForm.description}
              onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="fm-label">Subject</label>
              <select
                className="fm-input"
                value={taskForm.subject}
                onChange={(e) => setTaskForm({ ...taskForm, subject: e.target.value })}
              >
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="fm-label">Priority</label>
              <select
                className="fm-input"
                value={taskForm.priority}
                onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="fm-label">Deadline</label>
              <input
                type="date"
                className="fm-input"
                value={taskForm.dueDate}
                onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
              />
            </div>
            <div>
              <label className="fm-label">Estimated Time (min)</label>
              <input
                type="number"
                min={5}
                max={600}
                className="fm-input"
                value={taskForm.estimatedMinutes}
                onChange={(e) =>
                  setTaskForm({ ...taskForm, estimatedMinutes: parseInt(e.target.value, 10) || 25 })
                }
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setTaskModal(false)} className="fm-btn-secondary">
              Cancel
            </button>
            <button type="submit" className="fm-btn-primary">
              {editingTask ? 'Save Changes' : 'Add Task'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Goal Modal */}
      <Modal
        open={goalModal}
        onClose={() => setGoalModal(false)}
        title="Create Study Goal"
        subtitle="Automatically updated when you finish matching Pomodoro sessions."
      >
        <form onSubmit={handleSaveGoal} className="space-y-4">
          <div>
            <label className="fm-label">Goal Title</label>
            <input
              type="text"
              required
              className="fm-input"
              placeholder="e.g., Master Calculus Derivatives"
              value={goalForm.title}
              onChange={(e) => setGoalForm({ ...goalForm, title: e.target.value })}
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="fm-label">Goal Type</label>
              <select
                className="fm-input"
                value={goalForm.type}
                onChange={(e) => {
                  const t = e.target.value;
                  setGoalForm({
                    ...goalForm,
                    type: t,
                    targetMinutes: t === 'weekly' ? 600 : 120,
                  });
                }}
              >
                <option value="daily">Daily Goal</option>
                <option value="weekly">Weekly Goal</option>
              </select>
            </div>
            <div>
              <label className="fm-label">Target Minutes</label>
              <input
                type="number"
                min={15}
                max={3000}
                className="fm-input"
                value={goalForm.targetMinutes}
                onChange={(e) =>
                  setGoalForm({ ...goalForm, targetMinutes: parseInt(e.target.value, 10) || 120 })
                }
              />
            </div>
          </div>
          <div>
            <label className="fm-label">Subject</label>
            <select
              className="fm-input"
              value={goalForm.subject}
              onChange={(e) => setGoalForm({ ...goalForm, subject: e.target.value })}
            >
              <option value="All Subjects">All Subjects</option>
              {SUBJECTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setGoalModal(false)} className="fm-btn-secondary">
              Cancel
            </button>
            <button type="submit" className="fm-btn-primary">
              Create Goal
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title={`Delete ${deleteTarget?.kind === 'goal' ? 'Goal' : 'Task'}?`}
        confirmLabel="Delete"
      />
    </div>
  );
};
