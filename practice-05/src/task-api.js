import { ApiError } from "./api-client.js";

const ALLOWED_PRIORITIES = new Set(["low", "medium", "high"]);
const ALLOWED_FILTERS = new Set(["completed", "priority", "categoryId", "q"]);

function invalidResponse(message) {
  return new ApiError(message, { kind: "invalid-response" });
}

function isPositiveSafeInteger(value) {
  return Number.isSafeInteger(value) && value > 0;
}

function isTask(value) {
  return Boolean(
    value
    && typeof value === "object"
    && isPositiveSafeInteger(value.id)
    && typeof value.title === "string"
    && value.title.trim().length >= 1
    && value.title.trim().length <= 100
    && typeof value.completed === "boolean"
    && ALLOWED_PRIORITIES.has(value.priority)
    && isPositiveSafeInteger(value.categoryId),
  );
}

function isCategory(value) {
  return Boolean(
    value
    && typeof value === "object"
    && isPositiveSafeInteger(value.id)
    && typeof value.name === "string"
    && value.name.trim().length >= 1
    && value.name.trim().length <= 100,
  );
}

function normalizeFilters(filters = {}) {
  if (filters === null || typeof filters !== "object" || Array.isArray(filters)) {
    throw new TypeError("filters должны быть обычным объектом.");
  }

  const result = {};
  for (const [name, value] of Object.entries(filters)) {
    if (!ALLOWED_FILTERS.has(name)) {
      throw new TypeError(`Неизвестный фильтр: ${name}.`);
    }

    if (name === "completed") {
      if (typeof value !== "boolean") throw new TypeError("completed должен быть boolean.");
      result.completed = value;
    } else if (name === "priority") {
      if (!ALLOWED_PRIORITIES.has(value)) throw new TypeError("Недопустимый priority.");
      result.priority = value;
    } else if (name === "categoryId") {
      if (!isPositiveSafeInteger(value)) throw new TypeError("categoryId должен быть положительным целым.");
      result.categoryId = value;
    } else {
      if (typeof value !== "string" || value.trim().length > 100) {
        throw new TypeError("q должен быть строкой длиной до 100 символов.");
      }
      result.q = value.trim();
    }
  }

  return result;
}

function validateTaskCollection(payload) {
  if (!payload || typeof payload !== "object" || !Array.isArray(payload.data)) {
    throw invalidResponse("Ответ tasks имеет неверную форму.");
  }

  const ids = new Set();
  for (const task of payload.data) {
    if (!isTask(task) || ids.has(task.id)) {
      throw invalidResponse("Задача из ответа не прошла проверку схемы.");
    }
    ids.add(task.id);
  }

  if (!payload.meta
    || typeof payload.meta !== "object"
    || !Number.isSafeInteger(payload.meta.total)
    || payload.meta.total !== payload.data.length
    || !payload.meta.filters
    || typeof payload.meta.filters !== "object"
    || Array.isArray(payload.meta.filters)) {
    throw invalidResponse("Метаданные коллекции задач неверны.");
  }

  return {
    tasks: payload.data.map((task) => ({ ...task })),
    meta: { ...payload.meta, filters: { ...payload.meta.filters } },
  };
}

function validateCategories(payload) {
  if (!payload || typeof payload !== "object" || !Array.isArray(payload.data)) {
    throw invalidResponse("Ответ categories имеет неверную форму.");
  }

  const ids = new Set();
  for (const category of payload.data) {
    if (!isCategory(category) || ids.has(category.id)) {
      throw invalidResponse("Категория из ответа не прошла проверку схемы.");
    }
    ids.add(category.id);
  }

  if (!payload.meta
    || typeof payload.meta !== "object"
    || !Number.isSafeInteger(payload.meta.total)
    || payload.meta.total !== payload.data.length) {
    throw invalidResponse("Метаданные категорий неверны.");
  }

  return payload.data.map((category) => ({ ...category }));
}

export function createTaskApi(client) {
  if (!client || typeof client.requestJson !== "function") {
    throw new TypeError("client должен содержать requestJson.");
  }

  async function getTasks(filters = {}) {
    const query = normalizeFilters(filters);
    const options = Object.keys(query).length === 0 ? undefined : { query };
    const payload = await client.requestJson("/tasks", options);
    return validateTaskCollection(payload);
  }

  async function getTaskById(id) {
    if (!isPositiveSafeInteger(id)) {
      throw new TypeError("id должен быть положительным целым числом.");
    }

    const payload = await client.requestJson(`/tasks/${id}`);
    if (!payload || typeof payload !== "object" || !isTask(payload.data)) {
      throw invalidResponse("Задача из ответа не прошла проверку схемы.");
    }

    return { ...payload.data };
  }

  async function getCategories() {
    const payload = await client.requestJson("/categories");
    return validateCategories(payload);
  }

  async function loadInitialData(filters = {}) {
    const tasksPromise = getTasks(filters);
    const categoriesPromise = getCategories();
    const [taskResult, categories] = await Promise.all([tasksPromise, categoriesPromise]);

    return {
      tasks: taskResult.tasks,
      categories,
      meta: taskResult.meta,
    };
  }

  return { getTasks, getTaskById, getCategories, loadInitialData };
}
