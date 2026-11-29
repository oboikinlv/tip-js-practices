import { ApiError } from "./api-client.js";

const ALLOWED_PRIORITIES = new Set(["low", "medium", "high"]);
const ALLOWED_FILTERS = new Set(["completed", "priority", "categoryId", "q"]);

function invalidResponse(message) {
  return new ApiError(message, { kind: "invalid-response" });
}

function isPositiveSafeInteger(value) {
  return Number.isSafeInteger(value) && value > 0;
}

export function isTask(value) {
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

export function isCategory(value) {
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

function validateSingleTask(payload, message) {
  if (!payload || typeof payload !== "object" || !isTask(payload.data)) {
    throw invalidResponse(message);
  }
  return { ...payload.data };
}

function requestOptions(options, extra = {}) {
  return { ...extra, signal: options?.signal };
}

export function createTaskApi(client) {
  if (!client || typeof client.requestJson !== "function") {
    throw new TypeError("client должен содержать requestJson.");
  }

  async function getTasks(filters = {}, options = {}) {
    const query = normalizeFilters(filters);
    const payload = await client.requestJson("/tasks", requestOptions(options, { query }));
    return validateTaskCollection(payload);
  }

  async function getTaskById(id, options = {}) {
    if (!isPositiveSafeInteger(id)) {
      throw new TypeError("id должен быть положительным целым числом.");
    }

    const payload = await client.requestJson(`/tasks/${id}`, requestOptions(options));
    return validateSingleTask(payload, "Задача из ответа не прошла проверку схемы.");
  }

  async function getCategories(options = {}) {
    const payload = await client.requestJson("/categories", requestOptions(options));
    return validateCategories(payload);
  }

  async function loadInitialData(filters = {}, options = {}) {
    const [taskResult, categoryList] = await Promise.all([
      getTasks(filters, options),
      getCategories(options),
    ]);

    return {
      tasks: taskResult.tasks,
      categories: categoryList,
      meta: taskResult.meta,
    };
  }

  async function createTask(draft, options = {}) {
    if (!draft || typeof draft !== "object" || Array.isArray(draft)) {
      throw new TypeError("draft должен быть обычным объектом.");
    }

    const body = {};
    for (const name of ["title", "priority", "categoryId"]) {
      if (name in draft) body[name] = draft[name];
    }
    if (Object.keys(body).length === 0) {
      throw new TypeError("В задаче должно быть хотя бы одно поле.");
    }

    const payload = await client.requestJson("/tasks", requestOptions(options, {
      method: "POST",
      body,
    }));
    return validateSingleTask(payload, "Созданная задача не прошла проверку схемы.");
  }

  async function updateTask(id, changes, options = {}) {
    if (!isPositiveSafeInteger(id)) {
      throw new TypeError("id должен быть положительным целым числом.");
    }
    if (!changes || typeof changes !== "object" || Array.isArray(changes)) {
      throw new TypeError("changes должны быть обычным объектом.");
    }

    const body = {};
    for (const name of ["title", "completed", "priority", "categoryId"]) {
      if (name in changes) body[name] = changes[name];
    }
    if (Object.keys(body).length === 0) {
      throw new TypeError("Нужно передать хотя бы одно изменяемое поле.");
    }

    const payload = await client.requestJson(`/tasks/${id}`, requestOptions(options, {
      method: "PATCH",
      body,
    }));
    return validateSingleTask(payload, "Изменённая задача не прошла проверку схемы.");
  }

  async function setTaskCompleted(id, completed, options = {}) {
    if (!isPositiveSafeInteger(id)) {
      throw new TypeError("id должен быть положительным целым числом.");
    }
    if (typeof completed !== "boolean") {
      throw new TypeError("completed должен быть логическим значением.");
    }

    const payload = await client.requestJson(`/tasks/${id}`, requestOptions(options, {
      method: "PATCH",
      body: { completed },
    }));
    return validateSingleTask(payload, "Задача после смены статуса не прошла проверку схемы.");
  }

  async function deleteTask(id, options = {}) {
    if (!isPositiveSafeInteger(id)) {
      throw new TypeError("id должен быть положительным целым числом.");
    }

    const result = await client.requestJson(`/tasks/${id}`, requestOptions(options, {
      method: "DELETE",
    }));
    if (result !== null) {
      throw invalidResponse("DELETE должен вернуть пустой ответ.");
    }
    return null;
  }

  async function resetDemoData(options = {}) {
    const payload = await client.requestJson("/debug/reset", requestOptions(options, {
      method: "POST",
    }));

    if (!payload
      || typeof payload !== "object"
      || !payload.data
      || typeof payload.data !== "object"
      || payload.data.reset !== true
      || !Number.isSafeInteger(payload.data.total)) {
      throw invalidResponse("Ответ reset имеет неверную форму.");
    }

    return { ...payload.data };
  }

  return {
    getTasks,
    getTaskById,
    getCategories,
    loadInitialData,
    createTask,
    updateTask,
    setTaskCompleted,
    deleteTask,
    resetDemoData,
  };
}
