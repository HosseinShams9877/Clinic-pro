const dayInTehran = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Tehran" });
const hourInTehran = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Tehran", hour: "2-digit", hourCycle: "h23",
});
const persianLocale = "fa-IR-u-ca-persian";
const format = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(persianLocale, { timeZone: "UTC", ...options });

export const tehranDay = (now = new Date()) => dayInTehran.format(now);
export const tehranHour = (now = new Date()) => Number(hourInTehran.format(now));
export const parseDay = (value: string) => new Date(value + "T12:00:00Z");
export const isoDay = (value: Date) => value.toISOString().slice(0, 10);
export const shiftDays = (value: string, count: number) => isoDay(new Date(+parseDay(value) + count * 86_400_000));
export const weekStart = (value: string) => shiftDays(value, -((parseDay(value).getUTCDay() + 1) % 7));
export const weekDifference = (start: string, value: string) => Math.floor((+parseDay(value) - +parseDay(start)) / 604_800_000);
export const weekdays = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];

const fullDate = format({ dateStyle: "long" });
const shortDate = format({ month: "long", day: "numeric" });
const numericDate = format({ year: "numeric", month: "2-digit", day: "2-digit" });
const weekdayDate = format({ weekday: "long", year: "numeric", month: "long", day: "numeric" });
const tehranDate = format({ dateStyle: "medium", timeZone: "Asia/Tehran" });
const tehranTime = format({ hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Asia/Tehran" });

export const dateLong = (date?: string | null) => date ? fullDate.format(parseDay(date)) : "—";
export const dateShort = (date?: string | null) => date ? shortDate.format(parseDay(date)) : "—";
export const dateNumeric = (date?: string | null) => date ? numericDate.format(parseDay(date)) : "—";
export const dateWeekday = (date: string) => weekdayDate.format(parseDay(date));
export const timestampDay = (date: string) => tehranDate.format(new Date(date));
export const timestampTime = (date: string) => tehranTime.format(new Date(date));
export const monthName = (date: string) => format({ month: "long", year: "numeric" }).format(parseDay(date));

const dayOfMonth = new Intl.DateTimeFormat(persianLocale + "-nu-latn", { day: "numeric", timeZone: "UTC" });
const persianDay = (date: string) => Number(dayOfMonth.format(parseDay(date)));
export const monthStart = (date: string) => shiftDays(date, 1 - persianDay(date));
export const nextMonth = (month: string) => monthStart(shiftDays(month, 32));
export const previousMonth = (month: string) => monthStart(shiftDays(month, -1));

export function shiftPersianMonths(value: string, count: number) {
  let month = monthStart(value);
  for (let index = 0; index < count; index += 1) month = nextMonth(month);
  const length = Math.round((+parseDay(nextMonth(month)) - +parseDay(month)) / 86_400_000);
  return shiftDays(month, Math.min(persianDay(value), length) - 1);
}
