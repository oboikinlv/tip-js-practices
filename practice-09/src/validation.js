import { ApiError } from './errors.js';

const allowedNames = new Set(['completed', 'priority', 'categoryId', 'q']);
const priorities = new Set(['low', 'medium', 'high']);

export function parsePositiveId(raw) {
  if (typeof raw !== 'string' || !/^[1-9]\d*$/.test(raw)) return null;
  const value = Number(raw);
  return Number.isSafeInteger(value) ? value : null;
}

export function parseFilters(searchParams) {
  for (const name of searchParams.keys()) {
    if (!allowedNames.has(name)) throw new ApiError(400, 'INVALID_QUERY', `Неизвестный параметр: ${name}.`);
    if (searchParams.getAll(name).length > 1) {
      throw new ApiError(400, 'INVALID_QUERY', `Параметр повторяется: ${name}.`);
    }
  }
  const values = Object.fromEntries(searchParams);

  let completed = null;
  if (values.completed !== undefined) {
    if (values.completed !== 'true' && values.completed !== 'false') {
      throw new ApiError(400, 'INVALID_QUERY', 'Некорректный статус.');
    }
    completed = values.completed === 'true';
  }

  let priority = null;
  if (values.priority !== undefined) {
    if (!priorities.has(values.priority)) throw new ApiError(400, 'INVALID_QUERY', 'Некорректный приоритет.');
    priority = values.priority;
  }

  let categoryId = null;
  if (values.categoryId !== undefined) {
    categoryId = parsePositiveId(values.categoryId);
    if (categoryId === null) throw new ApiError(400, 'INVALID_QUERY', 'Некорректный идентификатор категории.');
  }

  const q = (values.q ?? '').trim();
  if (q.length > 100) throw new ApiError(400, 'INVALID_QUERY', 'Поисковый запрос слишком длинный.');

  return { completed, priority, categoryId, q };
}
