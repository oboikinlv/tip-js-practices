import assert from "node:assert/strict";
import { ApiError, buildUrl, createApiClient } from "../src/api-client.js";
import { createTaskApi } from "../src/task-api.js";

let passed = 0;
let failed = 0;

async function check(name, action) {
  try {
    await action();
    passed += 1;
    console.log(`OK: ${name}`);
  } catch (error) {
    failed += 1;
    console.error(`FAIL: ${name}`);
    console.error(error.stack ?? error.message);
  }
}

function task(overrides = {}) {
  return {
    id: 4,
    title: "Подготовить модель задач",
    completed: false,
    priority: "high",
    categoryId: 2,
    ...overrides,
  };
}

function category(overrides = {}) {
  return { id: 2, name: "Проект", ...overrides };
}

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

async function expectApiError(action, kind) {
  let caught;
  try {
    await action();
  } catch (error) {
    caught = error;
  }
  assert.ok(caught instanceof ApiError, "Ожидался экземпляр ApiError");
  assert.equal(caught.kind, kind);
  return caught;
}

await check("01. Вариант 8 передаёт три фильтра и получает id 4 и 34", async () => {
  const calls = [];
  const api = createTaskApi({
    async requestJson(path, options) {
      calls.push({ path, options });
      return {
        data: [task(), task({ id: 34, title: "Провести рефакторинг клиента" })],
        meta: {
          total: 2,
          filters: { completed: false, priority: "high", categoryId: 2, q: "" },
        },
      };
    },
  });
  const filters = { completed: false, priority: "high", categoryId: 2 };
  const result = await api.getTasks(filters);
  assert.deepEqual(calls, [{ path: "/tasks", options: { query: filters } }]);
  assert.deepEqual(result.tasks.map((item) => item.id), [4, 34]);
  assert.equal(result.meta.total, 2);
});

await check("02. Собственная комбинация фильтров кодирует пробелы в q", async () => {
  const calls = [];
  const api = createTaskApi({
    async requestJson(path, options) {
      calls.push({ path, options });
      return {
        data: [task({ id: 1, title: "Изучить функции", completed: true, priority: "medium", categoryId: 1 })],
        meta: { total: 1, filters: {} },
      };
    },
  });
  const result = await api.getTasks({
    completed: true,
    priority: "medium",
    categoryId: 1,
    q: "  Изучить  ",
  });
  assert.deepEqual(calls[0].options.query, {
    completed: true,
    priority: "medium",
    categoryId: 1,
    q: "Изучить",
  });
  const url = new URL(buildUrl("http://127.0.0.1:5505/api/", "/tasks", calls[0].options.query));
  assert.equal(url.searchParams.get("completed"), "true");
  assert.equal(url.searchParams.get("q"), "Изучить");
  assert.ok(url.toString().includes("q=%D0%98%D0%B7%D1%83%D1%87%D0%B8%D1%82%D1%8C"));
  assert.equal(result.tasks[0].id, 1);
});

await check("03. HTTP 500 сохраняет code и details вместо сети", async () => {
  const client = createApiClient({
    baseUrl: "https://example.test/api",
    fetchFn: async () => jsonResponse({
      error: {
        code: "INTERNAL",
        message: "Внутренняя ошибка сервера.",
        details: { attempt: 3 },
      },
    }, 500),
  });
  const error = await expectApiError(() => client.requestJson("/tasks"), "http");
  assert.equal(error.status, 500);
  assert.equal(error.code, "INTERNAL");
  assert.deepEqual(error.details, { attempt: 3 });
  assert.equal(error.message, "Внутренняя ошибка сервера.");
});

await check("04. Повторяющиеся id категорий отклоняются по схеме", async () => {
  const api = createTaskApi({
    async requestJson() {
      return {
        data: [category(), category({ name: "Дубликат" })],
        meta: { total: 2 },
      };
    },
  });
  await expectApiError(() => api.getCategories(), "invalid-response");
});

console.log(`\nИтог собственных проверок: успешно ${passed}, ошибок ${failed}.`);
if (failed > 0) process.exitCode = 1;
