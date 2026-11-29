import { useState } from 'react';
import { tasks as initialTasks, categories } from './data.js';
import { createInitialFilters } from './variant.js';
import { addTask, getTaskStats, removeTask, selectTasks, toggleTask, updateTask } from './domain/task-service.js';
import TaskForm from './components/TaskForm.jsx';
import TaskFilters from './components/TaskFilters.jsx';
import TaskList from './components/TaskList.jsx';
import TaskStats from './components/TaskStats.jsx';

export default function App() {
  const [tasks, setTasks] = useState(() => initialTasks.map(task => ({ ...task })));
  const [filters, setFilters] = useState(createInitialFilters);
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState('');
  const visibleTasks = selectTasks(tasks, filters);
  const stats = getTaskStats(tasks);
  const editingTask = tasks.find(task => task.id === editingId) ?? null;

  const toggle = id => {
    setTasks(previous => toggleTask(previous, id));
    setMessage('Статус задачи изменён.');
  };

  const edit = id => {
    setEditingId(id);
    setMessage('');
  };

  const remove = id => {
    if (!window.confirm('Удалить задачу?')) return;
    setTasks(previous => removeTask(previous, id));
    if (editingId === id) setEditingId(null);
    setMessage('Задача удалена.');
  };

  const save = value => {
    if (editingId === null) {
      setTasks(previous => addTask(previous, value, previous.reduce((max, task) => Math.max(max, task.id), 0) + 1));
      setMessage('Задача создана.');
      return true;
    }
    if (!tasks.some(task => task.id === editingId)) {
      setMessage('Задача не найдена.');
      return false;
    }
    setTasks(previous => updateTask(previous, editingId, value));
    setEditingId(null);
    setMessage('Изменения сохранены.');
    return true;
  };

  return (
    <main>
      <h1>Задачи</h1>
      {message && <p role="status">{message}</p>}
      <TaskStats stats={stats} />
      <TaskFilters filters={filters} categories={categories} onChange={setFilters} />
      <TaskForm
        key={editingId ?? 'new'}
        categories={categories}
        initialTask={editingTask}
        onSave={save}
        onCancel={() => setEditingId(null)}
      />
      <TaskList tasks={visibleTasks} categories={categories} onToggle={toggle} onEdit={edit} onDelete={remove} />
    </main>
  );
}
