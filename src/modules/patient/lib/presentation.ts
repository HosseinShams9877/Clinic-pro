import { dateWeekday } from "@/core/i18n/civil-date";
import { faText } from "@/core/i18n/numbers";
import type { ReferralRecord } from "@/modules/panels/types/records";

export function visitLabel(appointment: ReferralRecord["appointment"]) {
  return appointment ? dateWeekday(appointment.date) + (appointment.time ? "، ساعت " + faText(appointment.time) : "") : "—";
}
export const maskMobile = (value: string) => faText(value.slice(0, 2) + "•••••••" + value.slice(-2));
