export const STORAGE_VERSION = 1;

const ALLOWED_PRIORITIES = new Set(["low", "medium", "high"]);

function copyTasks(tasks) {
  return tasks.map((task) => ({ ...task }));
}

export function isValidTaskList(value) {
  if (!Array.isArray(value)) {
    return false;
  }

  const ids = new Set();

  for (const task of value) {
    if (task === null || typeof task !== "object" || Array.isArray(task)) {
      return false;
    }

    if (!Number.isSafeInteger(task.id) || task.id <= 0 || ids.has(task.id)) {
      return false;
    }

    if (typeof task.title !== "string") {
      return false;
    }

    const title = task.title.trim();

    if (title.length < 1 || title.length > 100 || task.title !== title) {
      return false;
    }

    if (typeof task.completed !== "boolean") {
      return false;
    }

    if (!ALLOWED_PRIORITIES.has(task.priority)) {
      return false;
    }

    ids.add(task.id);
  }

  return true;
}

export function loadTasks(storage, key, fallbackTasks) {
  const fallback = copyTasks(fallbackTasks);

  try {
    const raw = storage.getItem(key);

    if (raw === null) {
      return { ok: true, source: "initial", tasks: fallback };
    }

    let saved;

    try {
      saved = JSON.parse(raw);
    } catch {
      return {
        ok: false,
        source: "fallback",
        tasks: fallback,
        error: "Сохранённые данные не являются корректным JSON",
      };
    }

    if (saved === null || typeof saved !== "object" || saved.version !== STORAGE_VERSION
      || !isValidTaskList(saved.tasks)) {
      return {
        ok: false,
        source: "fallback",
        tasks: fallback,
        error: "Сохранённые данные не подходят по структуре",
      };
    }

    return { ok: true, source: "storage", tasks: copyTasks(saved.tasks) };
  } catch (error) {
    return {
      ok: false,
      source: "fallback",
      tasks: fallback,
      error: `Не удалось прочитать localStorage: ${error.message}`,
    };
  }
}

export function saveTasks(storage, key, tasks) {
  if (!isValidTaskList(tasks)) {
    return { ok: false, error: "Список задач не подходит для сохранения" };
  }

  try {
    storage.setItem(key, JSON.stringify({ version: STORAGE_VERSION, tasks }));
    return { ok: true };
  } catch (error) {
    return { ok: false, error: `Не удалось записать localStorage: ${error.message}` };
  }
}

export function removeSavedTasks(storage, key) {
  try {
    storage.removeItem(key);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: `Не удалось удалить данные из localStorage: ${error.message}` };
  }
}
