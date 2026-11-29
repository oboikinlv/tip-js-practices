const ALLOWED_PRIORITIES = new Set(["low", "medium", "high"]);

export function validateTaskDraft(draft, tasks, editingId = null) {
  const errors = {};
  let id;

  if (editingId !== null) {
    if (!Number.isSafeInteger(editingId) || editingId <= 0) {
      errors.id = "Некорректный идентификатор редактируемой задачи";
    } else if (!tasks.some((task) => task.id === editingId)) {
      errors.id = "Редактируемая задача не найдена";
    } else {
      id = editingId;
    }
  } else {
    const rawId = draft.id;

    if (typeof rawId === "string" && rawId.trim() === "") {
      errors.id = "Укажите идентификатор";
    } else {
      id = Number(rawId);
      if (!Number.isSafeInteger(id) || id <= 0) {
        errors.id = "id должен быть положительным безопасным целым числом";
      } else if (tasks.some((task) => task.id === id)) {
        errors.id = "Задача с таким id уже есть";
      }
    }
  }

  const normalizedTitle = typeof draft.title === "string" ? draft.title.trim() : "";

  if (normalizedTitle.length < 1 || normalizedTitle.length > 100) {
    errors.title = "Название должно быть строкой длиной от 1 до 100 символов";
  }

  if (!ALLOWED_PRIORITIES.has(draft.priority)) {
    errors.priority = "Выберите допустимый приоритет";
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: { id, title: normalizedTitle, priority: draft.priority },
  };
}
