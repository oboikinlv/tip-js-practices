import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiError } from '../../src/errors.js';
import { validateTaskInput } from '../../src/task-validation.js';
import { parseFilters, parsePositiveId } from '../../src/validation.js';

const categories = new Set([1, 2, 3]);

test('parsePositiveId принимает допустимый integer PostgreSQL', () => {
  assert.equal(parsePositiveId('1'), 1);
  assert.equal(parsePositiveId('2147483647'), 2147483647);
});

test('parsePositiveId отклоняет некорректные и невалидные значения', () => {
  for (const value of ['0', '-1', '+1', '01', '1.0', ' 1', '2147483648', 'abc']) {
    assert.equal(parsePositiveId(value), null, value);
  }
});

test('parseFilters разбирает набор полных фильтров', () => {
  const params = new URLSearchParams({
    completed: 'false',
    priority: 'high',
    categoryId: '2',
    q: '  модель  ',
  });
  assert.deepEqual(parseFilters(params), {
    completed: false,
    priority: 'high',
    categoryId: 2,
    q: 'модель',
  });
});

test('parseFilters возвращает нейтральные значения для query', () => {
  assert.deepEqual(parseFilters(new URLSearchParams()), {
    completed: null,
    priority: null,
    categoryId: null,
    q: '',
  });
});

test('parseFilters отклоняет неизвестные и дублирующие параметры', () => {
  assert.throws(
    () => parseFilters(new URLSearchParams('page=1')),
    (error) => error instanceof ApiError && error.code === 'INVALID_QUERY',
  );
  assert.throws(
    () => parseFilters(new URLSearchParams('q=a&q=b')),
    (error) => error instanceof ApiError && error.code === 'INVALID_QUERY',
  );
});

test('validateTaskInput нормализует POST без изменения исходного объекта', () => {
  const source = { title: '  Новая задача  ', priority: 'medium', categoryId: 2 };
  const result = validateTaskInput(source, { categoryIds: categories });
  assert.deepEqual(result, { title: 'Новая задача', priority: 'medium', categoryId: 2 });
  assert.equal(source.title, '  Новая задача  ');
  assert.notEqual(result, source);
});

test('validateTaskInput сохраняет false как обычное валидное значение', () => {
  assert.deepEqual(
    validateTaskInput({ completed: false }, { partial: true, categoryIds: categories }),
    { completed: false },
  );
});

test('validateTaskInput отклоняет не-объект, массив и null', () => {
  for (const value of [null, [], 'text', 42, true]) {
    assert.throws(
      () => validateTaskInput(value, { categoryIds: categories }),
      (error) =>
        error instanceof ApiError && error.status === 400 && error.code === 'VALIDATION_ERROR',
    );
  }
});

test('validateTaskInput сообщает обязательные и лишние поля POST', () => {
  try {
    validateTaskInput({ title: 'X', priority: 'low' }, { categoryIds: categories });
    assert.fail('ожидалась ошибка');
  } catch (error) {
    assert.equal(error.code, 'VALIDATION_ERROR');
    assert.equal(error.details.categoryId, 'Поле обязательно.');
  }

  try {
    validateTaskInput(
      { title: 'X', priority: 'low', categoryId: 1, role: 'admin' },
      { categoryIds: categories },
    );
    assert.fail('ожидалась ошибка');
  } catch (error) {
    assert.equal(error.details.role, 'Неизвестное или запрещённое поле.');
  }
});

test('validateTaskInput отклоняет пустой PATCH и несуществующую категорию', () => {
  try {
    validateTaskInput({}, { partial: true, categoryIds: categories });
    assert.fail('ожидалась ошибка');
  } catch (error) {
    assert.equal(error.details.body, 'Нужно передать хотя бы одно изменяемое поле.');
  }

  try {
    validateTaskInput({ categoryId: 999 }, { partial: true, categoryIds: categories });
    assert.fail('ожидалась ошибка');
  } catch (error) {
    assert.equal(error.details.categoryId, 'Категория не найдена.');
  }
});

test('validateTaskInput проверяет границы title, priority и тип completed', () => {
  for (const title of ['', '   ', 'a'.repeat(101)]) {
    assert.throws(
      () =>
        validateTaskInput({ title, priority: 'low', categoryId: 1 }, { categoryIds: categories }),
      (error) => error.details?.title === 'Название после trim должно быть от 1 до 100.',
    );
  }

  assert.throws(
    () =>
      validateTaskInput(
        { title: 'X', priority: 'urgent', categoryId: 1 },
        { categoryIds: categories },
      ),
    (error) => error.details?.priority === 'Приоритет должен быть low, medium или high.',
  );

  assert.throws(
    () => validateTaskInput({ completed: 'false' }, { partial: true, categoryIds: categories }),
    (error) => error.details?.completed === 'Поле должно быть boolean.',
  );

  assert.throws(
    () =>
      validateTaskInput({ title: 'X', priority: 'low', categoryId: 0 }, { categoryIds: categories }),
    (error) => error.details?.categoryId === 'categoryId должен быть положительным integer PostgreSQL.',
  );
});
