export function getClassStartTimestamp(date: string, time: string): number | null {
  const dateParts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const timeParts = /^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i.exec(time.trim());
  if (!dateParts || !timeParts) return null;

  const [, yearText, monthText, dayText] = dateParts;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hourValue = Number(timeParts[1]);
  const minute = Number(timeParts[2]);
  const meridiem = timeParts[3]?.toUpperCase();
  if (month < 1 || month > 12 || minute > 59 || (meridiem ? hourValue < 1 || hourValue > 12 : hourValue > 23)) return null;

  const hour = meridiem
    ? (hourValue % 12) + (meridiem === 'PM' ? 12 : 0)
    : hourValue;
  const start = new Date(year, month - 1, day, hour, minute);
  if (start.getFullYear() !== year || start.getMonth() !== month - 1 || start.getDate() !== day) return null;
  return start.getTime();
}
