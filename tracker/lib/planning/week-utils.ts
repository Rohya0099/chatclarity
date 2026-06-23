export function getTodayKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function parseLocalDate(date: string | Date): Date {
  if (date instanceof Date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  const [year, month, day] = date.split("-").map(Number);
  if (!year || !month || !day) {
    return new Date();
  }

  return new Date(year, month - 1, day);
}

export function getWeekStart(date: string | Date = new Date()): string {
  const localDate = parseLocalDate(date);
  const day = localDate.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  localDate.setDate(localDate.getDate() + diff);
  return getTodayKey(localDate);
}

export function getWeekEnd(date: string | Date = new Date()): string {
  const start = parseLocalDate(getWeekStart(date));
  start.setDate(start.getDate() + 6);
  return getTodayKey(start);
}

export function getCurrentWeekKey(): string {
  return getWeekStart();
}

export function isDateInCurrentWeek(date: string): boolean {
  const target = getTodayKey(parseLocalDate(date));
  return target >= getWeekStart() && target <= getWeekEnd();
}

export function getWeekRangeLabel(weekStart: string, weekEnd: string): string {
  const start = parseLocalDate(weekStart).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric"
  });
  const end = parseLocalDate(weekEnd).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric"
  });

  return `${start} - ${end}`;
}
