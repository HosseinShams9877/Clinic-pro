import { dateNumeric, shiftDays, shiftPersianMonths } from "@/core/i18n/civil-date";
import { parseAmount } from "@/core/i18n/numbers";
import type { AccountingActionFor } from "../types";
import type { ShareRecord, SurgeryRecord } from "@/modules/panels/types/records";

export type PaymentRow = AccountingActionFor<"payments">["rows"][number];
export type PaymentDraft = Omit<PaymentRow, "amount"> & { amount: string };
export const newPayment = (): PaymentDraft => ({ method: "حواله", amount: "", status: "paid", date: "", reference: "" });
export const balance = (share: ShareRecord) => share.total - share.paid;
export const scheduled = (share: ShareRecord) => share.payments.reduce((sum, row) => sum + (row.status === "planned" ? row.amount : 0), 0);
export const unallocated = (share: ShareRecord) => Math.max(0, balance(share) - scheduled(share));
export const paymentsFromDrafts = (drafts: PaymentDraft[]) => drafts.map((row) => ({ ...row, amount: parseAmount(row.amount) }));
export const totalPayments = (rows: PaymentRow[]) => rows.reduce((sum, row) => sum + row.amount, 0);

export function surgeryPeriod(share: ShareRecord) {
  const first = share.cases[0]?.date;
  const last = share.cases.at(-1)?.date;
  if (!first) return "تاریخ عمل ثبت نشده";
  return first === last ? dateNumeric(first) : dateNumeric(first) + " تا " + dateNumeric(last);
}

export function paidHistory(shares: readonly ShareRecord[], { from, to }: { from: string; to: string }) {
  return shares.flatMap((share) => share.payments
    .filter(({ status, date }) => status === "paid" && (!from || date >= from) && (!to || date <= to))
    .map((payment) => ({ payment, share })))
    .sort((a, b) => b.payment.date.localeCompare(a.payment.date));
}

export const paymentReference = (method: string, reference: string) =>
  !reference || method === "نقد" ? "—" : (method === "چک" ? "شماره چک · " : "شماره پیگیری حواله · ") + reference;

export function outstandingPayments(share: ShareRecord) {
  return [
    ...share.payments.filter((row) => row.status === "planned"),
    ...(unallocated(share) ? [{ date: share.dueDate ?? "", amount: unallocated(share), id: "", method: "تعیین نشده", reference: "", status: "planned" }] : []),
  ];
}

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
