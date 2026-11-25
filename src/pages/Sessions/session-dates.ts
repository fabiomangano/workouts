export function getDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}


export function getWeekStart(date: Date): Date {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return start;
}

export function getCalendarDays(month: Date): Array<number | null> {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();

  const firstDay = new Date(year, monthIndex, 1);
  const daysInMonth = new Date(
    year,
    monthIndex + 1,
    0,
  ).getDate();

  // Convert Sunday=0 to ISO weekday Monday=0.
  const offset = (firstDay.getDay() + 6) % 7;

  const days: Array<number | null> = [
    ...Array.from({ length: offset }, () => null),
    ...Array.from(
      { length: daysInMonth },
      (_, index) => index + 1,
    ),
  ];

  // Complete the final calendar row.
  while (days.length % 7 !== 0) {
    days.push(null);
  }

  return days;
}
