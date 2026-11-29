const priorities = ['low', 'medium', 'high'];

export function validateTaskDraft(draft, categories) {
  const errors = {};
  const title = typeof draft.title === 'string' ? draft.title.trim() : '';
  const priority = draft.priority;
  const categoryId = typeof draft.categoryId === 'string' && /^\d+$/.test(draft.categoryId.trim())
    ? Number(draft.categoryId.trim())
    : draft.categoryId;

  if (!title || title.length > 100) errors.title = 'Введите название от 1 до 100 символов.';
  if (!priorities.includes(priority)) errors.priority = 'Выберите приоритет.';
  if (!Number.isInteger(categoryId) || categoryId <= 0 || !categories.some(category => category.id === categoryId)) {
    errors.categoryId = 'Выберите категорию.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    value: { title, priority, categoryId },
    errors,
  };
}

export function selectTasks(tasks, filters) {
  const { q = '', completed = '', priority = '', categoryId = '' } = filters;
  const search = q.trim().toLowerCase();

  return tasks.filter(task => {
    if (search && !task.title.toLowerCase().includes(search)) return false;
    if (completed && task.completed !== (completed === 'true')) return false;
    if (priority && task.priority !== priority) return false;
    if (categoryId && String(task.categoryId) !== String(categoryId)) return false;
    return true;
  });
}

export function getTaskStats(tasks) {
  const completed = tasks.filter(task => task.completed).length;
  return { total: tasks.length, completed, active: tasks.length - completed };
}

export function addTask(tasks, value, id) {
  if (!Number.isInteger(id) || id <= 0 || tasks.some(task => task.id === id)) {
    throw new Error('Некорректный идентификатор задачи.');
  }
  return [...tasks, { id, ...value, completed: false }];
}

export function updateTask(tasks, id, value) {
  if (!tasks.some(task => task.id === id)) return tasks;
  return tasks.map(task => task.id === id
    ? { ...task, title: value.title, priority: value.priority, categoryId: value.categoryId }
    : task);
}

export function toggleTask(tasks, id) {
  if (!tasks.some(task => task.id === id)) return tasks;
  return tasks.map(task => task.id === id ? { ...task, completed: !task.completed } : task);
}

export function removeTask(tasks, id) {
  return tasks.filter(task => task.id !== id);
}
