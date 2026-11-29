import type { PanelLink } from "@/components/panel/PanelNav";
export const secretaryLinks = [
  ["home", "داشبورد", "#office"], ["calendar", "نوبت‌ها", "#office/appointments"], ["mic", "ویس‌ها", "#office/voices"],
] as const satisfies readonly PanelLink[];
