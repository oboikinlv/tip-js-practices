import { ApiError } from './errors.js';

const priorities = new Set(['low', 'medium', 'high']);

export function validateTaskInput(value, { partial = false, categoryIds } = {}) {
  const details = Object.create(null);
  const result = {};
  const allowed = partial
    ? new Set(['title', 'priority', 'categoryId', 'completed'])
    : new Set(['title', 'priority', 'categoryId']);
  const forbidden = partial ? new Set(['id']) : new Set(['id', 'completed']);
  const categories = categoryIds ?? new Set();

  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    details.body = 'Тело должно быть объектом.';
    throw new ApiError(400, 'VALIDATION_ERROR', 'Данные не прошли проверку.', details);
  }

  const keys = Object.keys(value);
  let hasAllowed = false;

  for (const key of keys) {
    if (forbidden.has(key)) {
      details[key] = 'Поле нельзя передавать.';
    } else if (!allowed.has(key)) {
      details[key] = 'Неизвестное поле.';
    }
  }

  if (Object.hasOwn(value, 'title')) {
    hasAllowed = true;
    if (typeof value.title !== 'string') {
      details.title = 'Название должно быть строкой.';
    } else {
      const title = value.title.trim();
      if (title.length < 1 || title.length > 100) {
        details.title = 'Название должно быть от 1 до 100 символов.';
      } else {
        result.title = title;
      }
    }
  } else if (!partial) {
    details.title = 'Название обязательно.';
  }

  if (Object.hasOwn(value, 'priority')) {
    hasAllowed = true;
    if (!priorities.has(value.priority)) {
      details.priority = 'Некорректный приоритет.';
    } else {
      result.priority = value.priority;
    }
  } else if (!partial) {
    details.priority = 'Приоритет обязателен.';
  }

  if (Object.hasOwn(value, 'categoryId')) {
    hasAllowed = true;
    if (!Number.isSafeInteger(value.categoryId) || value.categoryId < 1 || !categories.has(value.categoryId)) {
      details.categoryId = 'Неизвестная категория.';
    } else {
      result.categoryId = value.categoryId;
    }
  } else if (!partial) {
    details.categoryId = 'Категория обязательна.';
  }

  if (partial && Object.hasOwn(value, 'completed')) {
    hasAllowed = true;
    if (typeof value.completed !== 'boolean') {
      details.completed = 'Статус должен быть логическим значением.';
    } else {
      result.completed = value.completed;
    }
  }

  if (partial && !hasAllowed) {
    details.body = 'Нужно хотя бы одно разрешённое поле.';
  }

  if (Object.keys(details).length > 0) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Данные не прошли проверку.', details);
  }

  return result;
}
