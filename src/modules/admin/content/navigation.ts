import type { PanelLink } from "@/components/panel/PanelNav";

export const adminLinks = [
  ["home", "تنظیمات سایت اصلی", "#admin/site"],
  ["wallet", "باشگاه مشتریان", "#admin/club"],
  ["wallet", "وام‌ها", "#admin/loans"],
  ["mail", "درخواست‌ها و پیام‌ها", "#admin/messages"],
  ["document", "کاربران و دسترسی‌ها", "#admin/users"],
  ["calendar", "شیفت‌بندی پرسنل", "#admin/shifts"],
  ["document", "جواب آزمایش‌ها", "#admin/labs"],
  ["person", "حساب کاربری", "#admin/account"],
] as const satisfies readonly PanelLink[];
