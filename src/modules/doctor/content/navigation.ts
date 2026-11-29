import type { PanelLink } from "@/components/panel/PanelNav";

export const doctorLinks = [
  ["home", "داشبورد", "#doctor"], ["calendar", "جراحی‌ها", "#doctor/surgeries"],
  ["mic", "ویس‌ها", "#doctor/voices"], ["wallet", "مالی", "#doctor/finance"],
] as const satisfies readonly PanelLink[];
