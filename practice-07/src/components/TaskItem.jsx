const priorityNames = { low: 'Низкий', medium: 'Средний', high: 'Высокий' };

export default function TaskItem({ task, categoryName, onToggle, onEdit, onDelete }) {
  return (
    <li data-task-id={task.id}>
      <strong>{task.title}</strong>
      <p>Статус: {task.completed ? 'Выполнена' : 'В работе'}</p>
      <p>Приоритет: {priorityNames[task.priority]}</p>
      <p>Категория: {categoryName}</p>
      <div className="actions">
        <button type="button" data-action="toggle" onClick={() => onToggle(task.id)}>
          {task.completed ? 'Вернуть в работу' : 'Завершить'}
        </button>
        <button type="button" data-action="edit" onClick={() => onEdit(task.id)}>Редактировать</button>
        <button type="button" data-action="delete" onClick={() => onDelete(task.id)}>Удалить</button>
      </div>
    </li>
  );
}
