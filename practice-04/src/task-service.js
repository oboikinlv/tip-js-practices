function isValidId(id) {
  return Number.isSafeInteger(id) && id > 0;
}

function normalizeTitle(title) {
  if (typeof title !== "string") {
    return null;
  }

  const trimmedTitle = title.trim();

  if (trimmedTitle.length < 1 || trimmedTitle.length > 100) {
    return null;
  }

  return trimmedTitle;
}

function findTask(tasks, id) {
  return tasks.find((task) => task.id === id);
}

export function createTask(id, title, priority = "medium") {
  if (!isValidId(id)) {
    return { ok: false, error: "id должен быть положительным безопасным целым числом" };
  }

  const normalizedTitle = normalizeTitle(title);

  if (normalizedTitle === null) {
    return { ok: false, error: "Название должно быть строкой длиной от 1 до 100 символов" };
  }

  if (priority !== "low" && priority !== "medium" && priority !== "high") {
    return { ok: false, error: "Недопустимый приоритет" };
  }

  return {
    ok: true,
    task: {
      id,
      title: normalizedTitle,
      completed: false,
      priority,
    },
  };
}

export function findTaskById(tasks, id) {
  return findTask(tasks, id);
}

export function getPendingTasks(tasks) {
  return tasks.filter((task) => task.completed === false);
}

export function getTaskTitles(tasks) {
  return tasks.map((task) => task.title);
}

export function getTaskStats(tasks) {
  const total = tasks.length;
  let completed = 0;

  for (const task of tasks) {
    if (task.completed === true) {
      completed += 1;
    }
  }

  return {
    total,
    completed,
    pending: total - completed,
    progress: total === 0 ? 0 : completed / total * 100,
  };
}

export function addTask(tasks, id, title, priority = "medium") {
  if (!isValidId(id)) {
    return { ok: false, error: "Некорректный id" };
  }

  const created = createTask(id, title, priority);

  if (!created.ok) {
    return created;
  }

  if (findTask(tasks, id) !== undefined) {
    return { ok: false, error: "Задача с таким id уже есть" };
  }

  return { ok: true, tasks: [...tasks, created.task] };
}

export function setTaskCompleted(tasks, id, completed) {
  if (!isValidId(id)) {
    return { ok: false, error: "Некорректный id" };
  }

  if (typeof completed !== "boolean") {
    return { ok: false, error: "completed должен быть логическим значением" };
  }

  if (findTask(tasks, id) === undefined) {
    return { ok: false, error: "Задача не найдена" };
  }

  return {
    ok: true,
    tasks: tasks.map((task) => task.id === id ? { ...task, completed } : task),
  };
}

export function renameTask(tasks, id, title) {
  if (!isValidId(id)) {
    return { ok: false, error: "Некорректный id" };
  }

  const normalizedTitle = normalizeTitle(title);

  if (normalizedTitle === null) {
    return { ok: false, error: "Некорректное название" };
  }

  if (findTask(tasks, id) === undefined) {
    return { ok: false, error: "Задача не найдена" };
  }

  return {
    ok: true,
    tasks: tasks.map((task) => task.id === id ? { ...task, title: normalizedTitle } : task),
  };
}

export function removeTask(tasks, id) {
  if (!isValidId(id)) {
    return { ok: false, error: "Некорректный id" };
  }

  if (findTask(tasks, id) === undefined) {
    return { ok: false, error: "Задача не найдена" };
  }

  return {
    ok: true,
    tasks: tasks.filter((task) => task.id !== id),
  };
}

export function updateTask(tasks, id, title, priority) {
  if (!isValidId(id)) {
    return { ok: false, error: "Некорректный id" };
  }

  const normalizedTitle = normalizeTitle(title);

  if (normalizedTitle === null) {
    return { ok: false, error: "Некорректное название" };
  }

  if (priority !== "low" && priority !== "medium" && priority !== "high") {
    return { ok: false, error: "Недопустимый приоритет" };
  }

  if (findTask(tasks, id) === undefined) {
    return { ok: false, error: "Задача не найдена" };
  }

  return {
    ok: true,
    tasks: tasks.map((task) => task.id === id
      ? { ...task, title: normalizedTitle, priority }
      : task),
  };
}
