import type { PanelLink } from "@/components/panel/PanelNav";
export const patientLinks = [
  ["home", "داشبورد", "#patient"], ["calendar", "نوبت‌ها", "#patient-appointments"],
  ["flask", "آزمایش‌های من", "#patient-tests"], ["mail", "پیام‌ها و اطلاع‌رسانی‌های من", "#patient-messages"],
  ["credit", "درخواست وام من", "#patient-loans"], ["person", "حساب کاربری", "#patient-account"],
  ["rewards", "امتیازها و جشنواره‌ها", "#patient-rewards"],
] as const satisfies readonly PanelLink[];
