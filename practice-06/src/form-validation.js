const ALLOWED_PRIORITIES = new Set(["low", "medium", "high"]);

export function validateTaskDraft(draft, categories) {
  const source = draft && typeof draft === "object" && !Array.isArray(draft) ? draft : {};
  const categoryList = Array.isArray(categories) ? categories : [];
  const errors = {};

  const title = typeof source.title === "string" ? source.title.trim() : "";
  if (title.length < 1 || title.length > 100) {
    errors.title = "Название должно содержать от 1 до 100 символов.";
  }

  if (!ALLOWED_PRIORITIES.has(source.priority)) {
    errors.priority = "Выберите допустимый приоритет.";
  }

  const categoryId = Number(source.categoryId);
  if ((typeof source.categoryId !== "string" && typeof source.categoryId !== "number")
    || !Number.isSafeInteger(categoryId)
    || !categoryList.some((category) => category.id === categoryId)) {
    errors.categoryId = "Выберите категорию из списка.";
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, value: null, errors };
  }

  return {
    valid: true,
    value: { title, priority: source.priority, categoryId },
    errors: {},
  };
}
