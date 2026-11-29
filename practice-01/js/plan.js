"use strict";

const totalTasks = 14;
const completedTasks = 4;
const dailyLimit = 4;

if (!Number.isInteger(totalTasks) || !Number.isInteger(completedTasks) || !Number.isInteger(dailyLimit)) {
  console.log("Ошибка: некорректное количество задач или дневная норма");
} else if (totalTasks < 0 || completedTasks < 0) {
  console.log("Ошибка: отрицательное количество");
} else if (totalTasks > 1000) {
  console.log("Ошибка: превышена верхняя граница");
} else if (completedTasks > totalTasks) {
  console.log("Ошибка: выполнено больше, чем существует");
} else if (dailyLimit < 1 || dailyLimit > 1000) {
  console.log("Ошибка: некорректная дневная норма");
} else {
  let remainingTasks = totalTasks - completedTasks;
  let dayNumber = 0;

  if (remainingTasks === 0) {
    console.log("Все задачи уже выполнены");
  } else {
    console.log(`Осталось задач: ${remainingTasks}`);
  }

  while (remainingTasks > 0) {
    dayNumber += 1;
    const tasksForDay = Math.min(remainingTasks, dailyLimit);
    remainingTasks -= tasksForDay;
    console.log(`День ${dayNumber}: выполнено ${tasksForDay}, осталось ${remainingTasks}`);
  }

  console.log(`Потребуется дней: ${dayNumber}`);
}
