import { demoTasks, variantNumber, variantTasks } from "./data.js";
import {
  createTask,
  findTaskById,
  getPendingTasks,
  getTaskTitles,
  getTaskStats,
  addTask,
  setTaskCompleted,
  renameTask,
  removeTask,
} from "./task-service.js";

function printStats(label, tasks) {
  const { total, completed, pending, progress } = getTaskStats(tasks);

  console.log(`\n${label}`);
  console.log(`Всего: ${total}; выполнено: ${completed}; осталось: ${pending}`);

  if (total === 0) {
    console.log("Задач пока нет");
  } else {
    console.log(`Прогресс: ${progress.toFixed(1)}%`);
  }
}

function applyOperation(label, result, tasks) {
  if (result.ok) {
    console.log(`${label}: успешно`);
    return result.tasks;
  }

  console.error(`Ошибка: ${result.error}`);
  return tasks;
}

console.log("ПР2. Общий сценарий");
console.log("Номер варианта:", variantNumber);
console.log("Исходные задачи:");
console.table(demoTasks);
console.log("Названия задач:", getTaskTitles(demoTasks));
console.log("Идентификаторы невыполненных задач:", getPendingTasks(demoTasks).map((task) => task.id));
printStats("Исходный набор", demoTasks);

let currentTasks = demoTasks;

currentTasks = applyOperation("Добавление id 20", addTask(currentTasks, 20, "Добавить проверку", "high"), currentTasks);
printStats("После добавления id 20", currentTasks);

currentTasks = applyOperation("Выполнение id 4", setTaskCompleted(currentTasks, 4, true), currentTasks);
printStats("После выполнения id 4", currentTasks);

currentTasks = applyOperation(
  "Переименование id 10",
  renameTask(currentTasks, 10, "Подготовить инструкцию запуска"),
  currentTasks,
);
printStats("После переименования id 10", currentTasks);

currentTasks = applyOperation("Удаление id 7", removeTask(currentTasks, 7), currentTasks);
printStats("После удаления id 7", currentTasks);

console.log("Итоговые идентификаторы:", currentTasks.map((task) => task.id));
console.log("Найденная задача id 10:", findTaskById(currentTasks, 10));
console.log("Создание задачи через createTask:", createTask(30, "  Проверка контракта  "));

currentTasks = applyOperation("Повторное добавление id 20", addTask(currentTasks, 20, "Дубль", "high"), currentTasks);
printStats("После отклонённой операции", currentTasks);

console.log("demoTasks после сценария:");
console.table(demoTasks);

console.log("\nПР2. Индивидуальный вариант 8. Оформление технической документации");
console.log("Исходные задачи варианта:");
console.table(variantTasks);
printStats("Исходный набор варианта", variantTasks);

let currentVariantTasks = variantTasks;

currentVariantTasks = applyOperation(
  "Добавление id 80",
  addTask(currentVariantTasks, 80, "Проверить контрольный пример", "low"),
  currentVariantTasks,
);
printStats("После добавления id 80", currentVariantTasks);

currentVariantTasks = applyOperation(
  "Выполнение id 11",
  setTaskCompleted(currentVariantTasks, 11, true),
  currentVariantTasks,
);
printStats("После выполнения id 11", currentVariantTasks);

currentVariantTasks = applyOperation(
  "Переименование id 23",
  renameTask(currentVariantTasks, 23, "Согласовать структуру руководства"),
  currentVariantTasks,
);
printStats("После переименования id 23", currentVariantTasks);

currentVariantTasks = applyOperation("Удаление id 37", removeTask(currentVariantTasks, 37), currentVariantTasks);
printStats("После удаления id 37", currentVariantTasks);

currentVariantTasks = applyOperation(
  "Повторное добавление id 80",
  addTask(currentVariantTasks, 80, "Дубль", "low"),
  currentVariantTasks,
);
printStats("После отклонённой операции", currentVariantTasks);

console.log("Итоговые задачи варианта:");
console.table(currentVariantTasks);
console.log("Итоговые идентификаторы варианта:", currentVariantTasks.map((task) => task.id));
console.log("variantTasks после сценария:");
console.table(variantTasks);
