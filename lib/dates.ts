const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_ONLY_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

const dateOnlyFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const monthFormatter = new Intl.DateTimeFormat("en-GB", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/**
 * The database stores DATE columns without a time or zone. Use UTC midnight
 * both when saving and displaying so the calendar day never shifts.
 */
export function isValidDateOnly(value: string): boolean {
  if (!DATE_ONLY_PATTERN.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

export function dateOnlyToDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

export function dateToInputValue(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function formatDateOnly(date: Date): string {
  return dateOnlyFormatter.format(date);
}

export function isValidMonthOnly(value: string): boolean {
  return MONTH_ONLY_PATTERN.test(value);
}

export function monthToFirstDate(value: string): Date {
  return dateOnlyToDate(`${value}-01`);
}

export function dateToMonthInputValue(date: Date): string {
  return date.toISOString().slice(0, 7);
}

export function formatMonthYear(date: Date): string {
  return monthFormatter.format(date);
}
