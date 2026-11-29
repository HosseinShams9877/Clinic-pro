import { dateNumeric } from "@/core/i18n/civil-date";
import { money } from "@/core/i18n/numbers";
import type { PersonnelPanelData } from "../types";

type PersonnelRequest = PersonnelPanelData["requests"][number];
export const financialRequest = (type: string) => type === "مساعده" || type === "مساعدت و کمک";

export function requestSummary(row: PersonnelRequest) {
  if (row.field) return row.field;
  if (financialRequest(row.type)) return money(row.amount ?? 0);
  if (row.from) return dateNumeric(row.from) + (row.to && row.to !== row.from ? " تا " + dateNumeric(row.to) : "");
  return "—";
}

export function payslipAmounts(row: PersonnelPanelData["payslips"][number]) {
  return [row.income.reduce((sum, amount) => sum + amount, 0), row.deductions.reduce((sum, amount) => sum + amount, 0), row.net];
}
