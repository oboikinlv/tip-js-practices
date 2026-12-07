# Практическая работа № 13 — отчёт

**Тема:** Автоматизированное тестирование и проверка качества

- ФИО: Не указано в репозитории
- Группа: Не указана в репозитории
- Вариант: 8
- Node.js / npm: v24.14.0 / 11.9.0 (проверить локально)
- Коммит: _указать после публикации_

## Цель

Подготовить автоматические проверки для API ПР12: unit, HTTP integration и DB integration, а также quality gate (format, lint, markers, coverage).

## Что реализовано

- Заполнены все 17 `test.todo` в unit/integration тестах.
- Добавлены проверки для `readConfig` (DATABASE_URL, порт, ENABLE_DEBUG_RESET).
- Добавлены проверки валидации: не-объект/null/массив, обязательные/лишние поля, пустой PATCH, неизвестная категория, границы title/priority/completed/categoryId.
- Добавлены проверки query builders: экранирование `% _ \`, отсутствие сырого `q` в SQL, сохранение `completed:false`, отклонение пустого/неизвестного набора изменений.
- Добавлен тест rollback/reset: BEGIN, ошибка, ROLLBACK, один release, проброс исходной ошибки.
- Добавлены HTTP integration тесты: неверный media type/пустой/сломанный JSON, неизвестное поле и несуществующая категория без изменения данных, 405/Allow/OPTIONS/CORS, безопасное отображение SQLSTATE 23503/08006, гонка удаления между requireTask и PATCH.

## Команды

```bash
npm ci
npm test
npm run check:markers
npm run format:check
npm run lint
npm run test:coverage
npm run quality
npm run test:db
```

## Индивидуальный вариант

Вариант 8: PATCH с `completed:false` должен сохранять false. Проверяется unit-тестом для `buildUpdateTaskQuery` и интеграционным сценарием обновления.

## Контрольная поломка (пример)

- Ломающий вариант: заменить проверку наличия поля на truthy-проверку (`if (changes.completed)`).
- Ожидаемый fail: тест "UPDATE сохраняет completed со значением false".
- Восстановление: вернуть проверку через `Object.hasOwn` / явное наличие поля.

## Вывод

Тесты покрывают конфигурацию, валидацию, построение SQL, транзакционный rollback и HTTP-контракт. Quality gate запускается одной командой `npm run quality`; DB-проверка выполняется отдельно командой `npm run test:db`.
