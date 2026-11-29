import { dateWeekday } from "@/core/i18n/civil-date";
import { faText } from "@/core/i18n/numbers";
import type { ReferralRecord } from "@/modules/panels/types/records";

export function appointmentLabel(appointment: ReferralRecord["appointment"]) {
  if (!appointment) return "—";
  return dateWeekday(appointment.date) + (appointment.time ? "، ساعت " + faText(appointment.time) : "");
}
