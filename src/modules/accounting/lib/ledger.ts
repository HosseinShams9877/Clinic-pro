import { shiftDays, shiftPersianMonths } from "@/core/i18n/civil-date";
import { parseAmount } from "@/core/i18n/numbers";
import type { AccountingActionFor } from "../types";
import type { ShareRecord, SurgeryRecord } from "@/modules/panels/types/records";

export type PaymentRow = AccountingActionFor<"payments">["rows"][number];
export type PaymentDraft = Omit<PaymentRow, "amount"> & { amount: string };
export const newPayment = (): PaymentDraft => ({ method: "حواله", amount: "", status: "paid", date: "", reference: "" });
export const balance = (share: ShareRecord) => share.total - share.paid;
export const scheduled = (share: ShareRecord) => share.payments.reduce((sum, row) => sum + (row.status === "planned" ? row.amount : 0), 0);
export const paymentsFromDrafts = (drafts: PaymentDraft[]) => drafts.map((row) => ({ ...row, amount: parseAmount(row.amount) }));
export const totalPayments = (rows: PaymentRow[]) => rows.reduce((sum, row) => sum + row.amount, 0);

export function pendingSurgeries(rows: SurgeryRecord[], shares: ShareRecord[]) {
  const posted = new Set(shares.flatMap((entry) => entry.cases.map((row) => row.id)));
  return rows.filter((row) => !posted.has(row.id));
}

export function makeChecks({ count, gap, first, unit, total }: {
  count: number; gap: number; first: string; unit: "day" | "month"; total: number;
}): PaymentDraft[] {
  if (count < 2 || count > 24 || gap < 1 || !first || total < count) return [];
  const amount = Math.floor(total / count);
  return Array.from({ length: count }, (_, index) => ({
    method: "چک", status: "planned", reference: "",
    amount: String(amount + (index === count - 1 ? total % count : 0)),
    date: unit === "day" ? shiftDays(first, index * gap) : shiftPersianMonths(first, index * gap),
  }));
}

export function existingPayments(share: ShareRecord): PaymentRow[] {
  return share.payments.map((row) => ({
    ...row, method: row.method === "نقد" || row.method === "چک" ? row.method : "حواله",
    status: row.status === "planned" ? "planned" : "paid",
  }));
}
