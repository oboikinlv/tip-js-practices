import { ApiError } from "./api-client.js";
import { validateTaskDraft } from "./form-validation.js";

export function messageForError(error) {
  if (!(error instanceof ApiError)) return "Не удалось выполнить операцию.";
  if (error.kind === "timeout") return "Сервер не ответил вовремя. Попробуйте ещё раз.";
  if (error.kind === "network") return "Нет соединения с учебным API. Проверьте, запущен ли npm start.";
  if (error.kind === "invalid-response") return "Сервер вернул ответ неожиданного формата.";
  if (error.kind === "http" && error.status === 404) return "Запись уже отсутствует на сервере. Обновите список.";
  if (error.kind === "http") return error.message || `Сервер вернул ошибку ${error.status}.`;
  return "Не удалось выполнить операцию.";
}

function isCancelled(error) {
  return (error instanceof ApiError && error.kind === "aborted")
    || error?.name === "AbortError";
}

function requireMethods(value, names, label) {
  if (!value || typeof value !== "object") {
    throw new TypeError(`${label} должен быть объектом с методами.`);
  }
  for (const name of names) {
    if (typeof value[name] !== "function") {
      throw new TypeError(`${label} должен содержать метод ${name}.`);
    }
  }
}

export function createAppController({ api, view, validateDraft = validateTaskDraft } = {}) {
  requireMethods(api, [
    "loadInitialData",
    "getTasks",
    "createTask",
    "updateTask",
    "setTaskCompleted",
    "deleteTask",
    "resetDemoData",
  ], "api");
  requireMethods(view, [
    "setListState",
    "setTasks",
    "setCategories",
    "setTotal",
    "setFormTask",
    "showFormErrors",
    "setMutationPending",
    "notify",
  ], "view");

  if (typeof validateDraft !== "function") {
    throw new TypeError("validateDraft должен быть функцией.");
  }

  let tasks = [];
  let categories = [];
  let filters = {};
  let editingId = null;
  let hasCategories = false;
  let activeLoad = null;
  let loadSequence = 0;

  function copyFilters(next) {
    const source = next ?? {};
    if (source === null || typeof source !== "object" || Array.isArray(source)) {
      throw new TypeError("filters должны быть обычным объектом.");
    }
    return { ...source };
  }

  async function load() {
    if (activeLoad) activeLoad.abort();

    const controller = new AbortController();
    activeLoad = controller;
    const sequence = ++loadSequence;

    view.setListState("loading");

    try {
      const result = hasCategories
        ? await api.getTasks(filters, { signal: controller.signal })
        : await api.loadInitialData(filters, { signal: controller.signal });

      if (sequence !== loadSequence || controller.signal.aborted) return;

      tasks = Array.isArray(result.tasks) ? [...result.tasks] : [];
      if (Array.isArray(result.categories)) {
        categories = [...result.categories];
        hasCategories = true;
        view.setCategories(categories);
      }

      view.setTasks(tasks, categories);
      view.setTotal(result.meta?.total ?? tasks.length);
      view.setListState(tasks.length > 0 ? "ready" : "empty");
    } catch (error) {
      if (sequence !== loadSequence || isCancelled(error)) return;
      view.setListState("error", messageForError(error));
    } finally {
      if (activeLoad === controller) activeLoad = null;
    }
  }

  async function runMutation(action, successMessage) {
    view.setMutationPending(true);

    try {
      const value = await action();
      view.notify(successMessage, "success");
      return { ok: true, value };
    } catch (error) {
      if (!isCancelled(error)) {
        view.notify(messageForError(error), "error");
      }
      return { ok: false };
    } finally {
      view.setMutationPending(false);
    }
  }

  async function refreshAfterMutation() {
    await load();
  }

  async function start(nextFilters = {}) {
    filters = copyFilters(nextFilters);
    await load();
  }

  async function applyFilters(nextFilters = {}) {
    filters = copyFilters(nextFilters);
    await load();
  }

  async function refresh() {
    await load();
  }

  async function submit(draft) {
    const validation = validateDraft(draft, categories);
    view.showFormErrors(validation.errors ?? {});

    if (!validation.valid) {
      view.notify("Проверьте поля формы.", "error");
      return;
    }

    const editing = editingId !== null;
    const outcome = editing
      ? await runMutation(
        () => api.updateTask(editingId, validation.value),
        "Изменения сохранены.",
      )
      : await runMutation(
        () => api.createTask(validation.value),
        "Задача создана.",
      );

    if (!outcome.ok) return;

    editingId = null;
    view.setFormTask(null);
    view.showFormErrors({});
    await refreshAfterMutation();
  }

  function beginEdit(id) {
    const task = tasks.find((item) => item.id === id);
    if (!task) {
      view.notify("Задача не найдена. Обновите список.", "error");
      return;
    }

    editingId = id;
    view.setFormTask(task);
    view.showFormErrors({});
  }

  function cancelEdit() {
    editingId = null;
    view.setFormTask(null);
    view.showFormErrors({});
  }

  async function toggleTask(id) {
    const task = tasks.find((item) => item.id === id);
    if (!task) {
      view.notify("Задача не найдена. Обновите список.", "error");
      return;
    }

    const outcome = await runMutation(
      () => api.setTaskCompleted(task.id, !task.completed),
      "Статус задачи обновлён.",
    );
    if (outcome.ok) await refreshAfterMutation();
  }

  async function deleteTask(id) {
    const outcome = await runMutation(
      () => api.deleteTask(id),
      "Задача удалена.",
    );
    if (outcome.ok) await refreshAfterMutation();
  }

  async function resetData() {
    const outcome = await runMutation(
      () => api.resetDemoData(),
      "Учебные данные восстановлены.",
    );
    if (outcome.ok) await refreshAfterMutation();
  }

  function destroy() {
    if (activeLoad) activeLoad.abort();
    activeLoad = null;
    loadSequence += 1;
  }

  return {
    start,
    applyFilters,
    refresh,
    submit,
    beginEdit,
    cancelEdit,
    toggleTask,
    deleteTask,
    resetData,
    destroy,
  };
}
