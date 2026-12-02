import type { PanelLink } from "@/components/panel/PanelNav";
export const receptionLinks = [
  ["home", "داشبورد", "#reception"], ["calendar", "نوبت‌ها", "#reception/appointments"],
  ["calendar", "درخواست‌های بیماران", "#reception/patient-requests"],
  ["document", "جواب آزمایش‌ها", "#reception/labs"],
] as const satisfies readonly PanelLink[];
