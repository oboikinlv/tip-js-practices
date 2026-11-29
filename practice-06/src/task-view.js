const PRIORITY_LABELS = Object.freeze({
  low: "Низкий",
  medium: "Средний",
  high: "Высокий",
});

function actionButton(action, label) {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.action = action;

  const span = document.createElement("span");
  span.className = "action-label";
  span.textContent = label;
  button.append(span);
  return button;
}

export function createTaskElement(task, category) {
  const card = document.createElement("li");
  card.className = task.completed ? "task-card is-completed" : "task-card";
  card.dataset.taskId = String(task.id);

  const title = document.createElement("h3");
  title.className = "task-title";
  title.textContent = task.title;

  const status = document.createElement("span");
  status.className = "task-status";
  status.textContent = task.completed ? "Выполнена" : "В работе";

  const priority = document.createElement("span");
  priority.className = "task-priority";
  priority.textContent = PRIORITY_LABELS[task.priority] ?? "";

  const categoryName = document.createElement("span");
  categoryName.className = "task-category";
  categoryName.textContent = category?.name ?? "";

  const toggle = actionButton("toggle", task.completed ? "Вернуть в работу" : "Выполнить");
  toggle.setAttribute("aria-pressed", String(task.completed));
  const edit = actionButton("edit", "Изменить");
  const remove = actionButton("delete", "Удалить");

  const actions = document.createElement("div");
  actions.className = "task-actions";
  actions.append(toggle, edit, remove);

  card.append(title, status, priority, categoryName, actions);
  return card;
}

export function renderTaskList(list, tasks, categories) {
  const byId = new Map((categories ?? []).map((category) => [category.id, category]));
  const cards = tasks.map((task) => createTaskElement(task, byId.get(task.categoryId)));
  list.replaceChildren(...cards);
}
