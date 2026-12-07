# История изменений

## 1.0.0

### Добавлено

- Финальная версия API задач (Express 5 + PostgreSQL): CRUD `/api/tasks`, категории `/api/categories`, health `/api/health`.
- Отдельные эндпоинты состояния процесса: `GET /health/live` и `GET /health/ready` с проверкой доступности БД.
- Структурированный JSON-логгер, middleware `X-Request-Id` и маскирование чувствительных полей (`password`, `authorization`, `cookie`, `connectionString`).
- Контролируемое завершение по SIGINT/SIGTERM с закрытием HTTP-сервера и пула PostgreSQL.
- Конфигурационный предел размера JSON body (`JSON_BODY_LIMIT_BYTES`, вариант 8) и ответ `413 PAYLOAD_TOO_LARGE`.
- Dockerfile, `compose.yaml`, smoke-скрипт, release-check скрипты и CI workflow для quality gate.

### Изменено

- Конфигурация запуска расширена полями `API_HOST`, `NODE_ENV`, `LOG_LEVEL`, `RELEASE_VERSION`, `JSON_BODY_LIMIT_BYTES`; в production запрещён `ENABLE_DEBUG_RESET=true`.
- Серверный запуск переведён на структурированные события и явную обработку сигналов завершения.

### Исправлено

- Устранены риски утечки внутренних деталей БД/секретов в health/error/log ответах за счёт безопасных ответов и редактирования полей логов.
- Зафиксирована проверка релизных файлов/маркеров тестов для предотвращения незавершённого релиза.
