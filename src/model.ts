import {
  PersianCalendar,
  parseDate,
  toCalendar,
} from "@internationalized/date";
export function calendarDate(d: string, cal: string) {
  const date = parseDate(d);
  return cal === "persian" ? toCalendar(date, new PersianCalendar()) : date;
}
export const kinds = [
  "Task",
  "Article",
  "Command",
  "Note",
  "Settings",
] as const;
export type Kind = (typeof kinds)[number];
export const repeats = [
  "Once",
  "Daily",
  "Weekdays",
  "Weekly",
  "Monthly",
  "Yearly",
];
export function blank(kind: Kind, day: string) {
  return {
    id: String(crypto.randomUUID()),
    kind,
    title: "",
    body: "",
    category: "",
    day,
    cadence: "Once",
    calendar: "gregory" as "gregory" | "persian",
    language: "en" as "fa" | "en",
    priority: "Normal",
    favorite: false,
    removed: false,
    version: 0,
    updated_at: new Date().toISOString(),
  };
}
export type Item = ReturnType<typeof blank>;
export type Entry = {
  id: string;
  item: string;
  day: string;
  done: boolean;
  changed_at: string;
};
export type Data = { items: Item[]; history: Entry[] };
export function shift(day: string, n: number) {
  return new Date(Date.parse(day) + n * 86400000).toISOString().slice(0, 10);
}
export function occurs(t: Item, d: string) {
  if (t.kind !== "Task" || t.removed || d < t.day) return false;
  const wd = new Date(d).getUTCDay();
  switch (t.cadence) {
    case "Daily":
      return true;
    case "Weekdays":
      return wd !== 0 && wd !== 6;
    case "Weekly":
      return wd === new Date(t.day).getUTCDay();
    case "Monthly":
    case "Yearly": {
      const a = calendarDate(t.day, t.calendar),
        b = calendarDate(d, t.calendar);
      return (
        a.day === b.day && (t.cadence === "Monthly" || a.month === b.month)
      );
    }
    default:
      return d === t.day;
  }
}
export function completed(history: Entry[], t: Item, d: string) {
  return history.findLast((e) => e.item === t.id && e.day === d)?.done ?? false;
}
export function today(zone: string) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: zone }).format(
    new Date(),
  );
}
