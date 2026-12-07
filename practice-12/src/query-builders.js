export const taskColumns = `
  id,
  title,
  completed,
  priority,
  category_id AS "categoryId"`;

// В LIKE/ILIKE символы %, _ и \ имеют специальный смысл. API ПР10 выполнял
// буквальный поиск подстроки, поэтому перед параметризацией % их нужно экранировать.
export function escapeLikePattern(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

export function buildListTasksQuery(filters) {
  const conditions = [];
  const values = [];

  if (filters.completed !== null) {
    values.push(filters.completed);
    conditions.push(`completed = $${values.length}`);
  }

  if (filters.priority !== null) {
    values.push(filters.priority);
    conditions.push(`priority = $${values.length}`);
  }

  if (filters.categoryId !== null) {
    values.push(filters.categoryId);
    conditions.push(`category_id = $${values.length}`);
  }

  if (filters.q) {
    values.push(`%${escapeLikePattern(filters.q)}%`);
    conditions.push(`title ILIKE $${values.length} ESCAPE '\\'`);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const text = `
    SELECT
      id,
      title,
      completed,
      priority,
      category_id AS "categoryId"
    FROM public.tasks
    ${where}
    ORDER BY id
  `;

  return { text, values };
}

export function buildUpdateTaskQuery(id, changes) {
  const allowed = ['title', 'completed', 'priority', 'categoryId'];
  const columns = {
    title: 'title',
    completed: 'completed',
    priority: 'priority',
    categoryId: 'category_id',
  };

  const entries = allowed.filter((field) => Object.hasOwn(changes, field));
  if (entries.length === 0) {
    throw new Error('Нужно указать хотя бы одно поле для обновления.');
  }

  const unknown = Object.keys(changes).filter((field) => !allowed.includes(field));
  if (unknown.length > 0) {
    throw new Error(`Недопустимые поля: ${unknown.join(', ')}`);
  }

  const values = [];
  const assignments = entries.map((field) => {
    values.push(changes[field]);
    return `${columns[field]} = $${values.length}`;
  });

  values.push(id);
  const text = `
    UPDATE public.tasks
    SET ${assignments.join(', ')}
    WHERE id = $${values.length}
    RETURNING
      id,
      title,
      completed,
      priority,
      category_id AS "categoryId"
  `;

  return { text, values };
}
