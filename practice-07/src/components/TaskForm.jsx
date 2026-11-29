import { useState } from 'react';
import { validateTaskDraft } from '../domain/task-service.js';

const emptyDraft = categories => ({
  title: '',
  priority: 'medium',
  categoryId: categories[0] ? String(categories[0].id) : '',
});

export default function TaskForm({ categories, initialTask = null, onSave, onCancel }) {
  const [draft, setDraft] = useState(() => initialTask
    ? { title: initialTask.title, priority: initialTask.priority, categoryId: String(initialTask.categoryId) }
    : emptyDraft(categories));
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [saveError, setSaveError] = useState('');

  const update = event => {
    setDraft({ ...draft, [event.target.name]: event.target.value });
    setSaveError('');
  };

  const submit = event => {
    event.preventDefault();
    const result = validateTaskDraft(draft, categories);
    setErrors(result.errors);
    setMessage('');
    setSaveError('');
    if (!result.valid) return;

    if (onSave(result.value) === true) {
      setDraft(emptyDraft(categories));
      setMessage(initialTask ? 'Изменения сохранены.' : 'Задача создана.');
    } else {
      setSaveError('Задача не найдена. Изменения не сохранены.');
    }
  };

  return (
    <section aria-label="Форма задачи">
      <h2>{initialTask ? 'Редактирование задачи' : 'Новая задача'}</h2>
      <form onSubmit={submit} noValidate>
        <label htmlFor="task-title">Название
          <input
            id="task-title"
            name="title"
            value={draft.title}
            onChange={update}
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? 'task-title-error' : undefined}
          />
        </label>
        {errors.title && <p id="task-title-error" className="error">{errors.title}</p>}

        <label htmlFor="task-priority">Приоритет
          <select
            id="task-priority"
            name="priority"
            value={draft.priority}
            onChange={update}
            aria-invalid={Boolean(errors.priority)}
            aria-describedby={errors.priority ? 'task-priority-error' : undefined}
          >
            <option value="low">Низкий</option>
            <option value="medium">Средний</option>
            <option value="high">Высокий</option>
          </select>
        </label>
        {errors.priority && <p id="task-priority-error" className="error">{errors.priority}</p>}

        <label htmlFor="task-category">Категория
          <select
            id="task-category"
            name="categoryId"
            value={draft.categoryId}
            onChange={update}
            aria-invalid={Boolean(errors.categoryId)}
            aria-describedby={errors.categoryId ? 'task-category-error' : undefined}
          >
            {categories.map(category => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
        </label>
        {errors.categoryId && <p id="task-category-error" className="error">{errors.categoryId}</p>}

        <button type="submit">{initialTask ? 'Сохранить' : 'Создать'}</button>
        {initialTask && <button type="button" onClick={onCancel}>Отмена</button>}
      </form>
      {message && <p role="status">{message}</p>}
      {saveError && <p role="alert">{saveError}</p>}
    </section>
  );
}
