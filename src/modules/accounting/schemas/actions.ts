import { z } from "zod";
import { id, amount, date, optText } from "@/core/api/fields";
import { tehranDay } from "@/core/i18n/civil-date";

const payment = z.object({
  id: id.optional(), method: z.enum(["نقد", "حواله", "چک"]), amount, date,
  reference: optText(80), status: z.enum(["paid", "planned"]), paidDate: date.optional(),
}).refine((row) =>
  (row.method !== "چک" || row.status === "planned" || Boolean(row.reference)) &&
  (row.method !== "نقد" || row.status === "paid") &&
  (row.status !== "paid" || (row.paidDate ?? row.date) <= tehranDay()),
"تاریخ پرداخت و مرجع چک را بررسی کنید.");
export const shareAction = z.object({ action: z.literal("share"), surgeryIds: z.array(id).min(1).max(100), total: amount,
    itemAmounts: z.record(id, amount).optional(),
    payments: z.array(payment).max(30).default([]), dueDate: date.optional() });

export const paymentsAction = z.object({ action: z.literal("payments"), id, rows: z.array(payment).max(100) });

export const loanDecideAction = z.object({ action: z.literal("loanDecide"), id, status: z.enum(["approved", "rejected", "deposited"]),
    amount: amount.optional(), date: date.optional(), reference: optText(80), record: optText(80) });
