export function selectTasks(tasks, filters = {}) {
  const { completed = null, priority = null, categoryId = null, q = '' } = filters;
  const search = q.trim().toLocaleLowerCase('ru-RU');

  return tasks.filter(task => {
    if (completed !== null && task.completed !== completed) return false;
    if (priority !== null && task.priority !== priority) return false;
    if (categoryId !== null && task.categoryId !== categoryId) return false;
    if (search && !task.title.toLocaleLowerCase('ru-RU').includes(search)) return false;
    return true;
  });
}

export function findTask(tasks, id) {
  return tasks.find(task => task.id === id) ?? null;
}
