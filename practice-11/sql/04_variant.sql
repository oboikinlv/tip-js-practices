-- Вариант 8.
-- Доля выполненных задач каждой категории, процент с обычным округлением.
SELECT
  c.id,
  c.name,
  COALESCE(
    round(count(t.id) FILTER (WHERE t.completed = true)::numeric * 100 / NULLIF(count(t.id), 0), 1),
    0.0
  ) AS completion_percent
FROM public.categories AS c
LEFT JOIN public.tasks AS t ON t.category_id = c.id
GROUP BY c.id, c.name
ORDER BY c.id;
