import type { PanelLink } from "@/components/panel/PanelNav";
export const personnelLinks = [
  ["home", "داشبورد", "#staff"], ["mail", "پیام‌ها", "#staff/messages"], ["calendar", "برنامه شیفت", "#staff/shifts"],
  ["wallet", "فیش‌های حقوقی", "#staff/payroll"], ["document", "درخواست‌های من", "#staff/requests"],
  ["person", "پرونده پرسنلی من", "#staff/profile"], ["folder", "فایل‌ها و بخشنامه‌ها", "#staff/files"],
  ["calendar", "ناهار", "#staff/lunch"],
] as const satisfies readonly PanelLink[];
