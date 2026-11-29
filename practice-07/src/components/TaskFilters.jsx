export default function TaskFilters({ filters, categories, onChange }) {
  const update = event => onChange({ ...filters, [event.target.name]: event.target.value });
  const reset = () => onChange({ q: '', completed: '', priority: '', categoryId: '' });

  return (
    <section aria-label="Фильтры">
      <h2>Фильтры</h2>
      <label htmlFor="filter-q">Поиск по названию
        <input id="filter-q" name="q" type="search" value={filters.q} onChange={update} />
      </label>
      <label htmlFor="filter-completed">Статус
        <select id="filter-completed" name="completed" value={filters.completed} onChange={update}>
          <option value="">Любой</option>
          <option value="false">В работе</option>
          <option value="true">Выполненные</option>
        </select>
      </label>
      <label htmlFor="filter-priority">Приоритет
        <select id="filter-priority" name="priority" value={filters.priority} onChange={update}>
          <option value="">Любой</option>
          <option value="low">Низкий</option>
          <option value="medium">Средний</option>
          <option value="high">Высокий</option>
        </select>
      </label>
      <label htmlFor="filter-category">Категория
        <select id="filter-category" name="categoryId" value={filters.categoryId} onChange={update}>
          <option value="">Все</option>
          {categories.map(category => (
            <option key={category.id} value={category.id}>{category.name}</option>
          ))}
        </select>
      </label>
      <button type="button" onClick={reset}>Сбросить фильтры</button>
    </section>
  );
}
