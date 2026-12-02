import { panelDb as db } from "@/modules/panels/services/db";
import type { PanelActor } from "@/modules/panels/services/session";
import type { AccountingActionFor } from "../types";
import { allow, need } from "@/modules/panels/services/shared-workflow";
import { tehranDay } from "@/core/i18n/civil-date";
import { hasPanelPermission } from "@/modules/admin/services/permissions";

export { shareAction, paymentsAction, loanDecideAction } from "../schemas/actions";

type PaymentInput = NonNullable<AccountingActionFor<"share">["payments"]>[number];
const paymentData = (p: PaymentInput) => ({
  method: p.method, amount: BigInt(p.amount), date: p.method === "نقد" ? tehranDay() : p.status === "paid" ? (p.paidDate ?? p.date) : p.date,
  referenceNumber: p.reference || null, status: p.status,
});

export async function share(actor: PanelActor, action: AccountingActionFor<"share">) {
  allow(actor, "accounting");
  await db.$transaction(async (tx) => {
    const rows = await tx.surgery.findMany({ where: {
      id: { in: action.surgeryIds }, status: "completed", shareLink: null,
    }, select: { id: true, doctorId: true } });
    const first = need(rows[0], "جراحی‌های انتخاب‌شده قابل ثبت نیستند.", 409);
    need(rows.length === action.surgeryIds.length && rows.every((r) => r.doctorId === first.doctorId),
      "جراحی‌های انتخاب‌شده قابل ثبت نیستند.", 409);
    const itemAmounts = action.itemAmounts;
    if (itemAmounts) need(rows.every((row) => (itemAmounts[row.id] ?? 0) > 0) &&
      rows.reduce((total, row) => total + (itemAmounts[row.id] ?? 0), 0) === action.total,
    "مبلغ سهم برای هر جراحی را وارد کنید.");
    const committed = action.payments.reduce((total, p) => total + p.amount, 0);
    need(committed <= action.total, "جمع ردیف‌های پرداخت از سهم بیشتر است.");
    const paid = action.payments.filter((p) => p.status === "paid").reduce((total, p) => total + p.amount, 0);
    await tx.surgeryShare.create({ data: {
      surgeryId: first.id, doctorId: first.doctorId, amount: BigInt(action.total), paidAmount: BigInt(paid),
      paidAt: paid ? new Date() : null, status: paid === action.total ? "settled" : "balance",
      dueDate: committed < action.total ? action.dueDate : null,
      items: { create: rows.map((row) => ({ surgeryId: row.id, amount: itemAmounts ? BigInt(itemAmounts[row.id]!) : null })) },
      payments: { create: action.payments.map(paymentData) },
    } });
  }, { isolationLevel: "Serializable" });
  return;
}

export async function payments(actor: PanelActor, action: AccountingActionFor<"payments">) {
  allow(actor, "accounting");
  await db.$transaction(async (tx) => {
    const share = need(await tx.surgeryShare.findUnique({ where: { id: action.id }, include: { payments: true } }),
      "سهم در دسترس نیست.", 404);
    const originals = new Map(share.payments.map((row) => [row.id, row]));
    // The browser submits existing rows along with additions. Paid rows are immutable.
    const submittedIds = new Set(action.rows.flatMap((row) => row.id && originals.has(row.id) ? [row.id] : []));
    need(submittedIds.size === share.payments.length, "فهرست پرداخت‌ها تغییر کرده است.", 409);
    need(new Set(action.rows.flatMap((row) => row.id ? [row.id] : [])).size === action.rows.filter((row) => row.id).length,
      "ردیف پرداخت تکراری است.");
    let committed = 0n;
    let paid = 0n;
    for (const row of action.rows) {
      const previous = row.id ? originals.get(row.id) : undefined;
      need(!row.id || previous, "ردیف پرداخت در دسترس نیست.", 409);
      const data = paymentData(row);
      const effective = previous ?? data;
      const settle = previous?.status === "planned" && row.status === "paid";
      if (settle) need(row.method === previous.method && BigInt(row.amount) === previous.amount, "روش و مبلغ پرداخت برنامه‌ریزی‌شده قابل تغییر نیست.");
      committed += effective.amount;
      if (settle || effective.status === "paid") paid += effective.amount;
      if (!previous) await tx.payment.create({ data: { ...data, surgeryShareId: share.id } });
      else if (settle) await tx.payment.update({
        where: { id: previous.id }, data: { status: "paid", date: data.date, scheduledFor: previous.date, referenceNumber: data.referenceNumber },
      });
    }
    need(committed <= share.amount, "مبلغ پرداخت از مانده بیشتر است.");
    await tx.surgeryShare.update({ where: { id: share.id }, data: {
      paidAmount: paid, paidAt: paid > share.paidAmount ? new Date() : share.paidAt,
      status: paid === share.amount ? "settled" : "balance",
    } });
  }, { isolationLevel: "Serializable" });
  return;
}

export async function loanDecide(actor: PanelActor, action: AccountingActionFor<"loanDecide">) {
  allow(actor, "accounting", "admin");
  if (actor.role === "admin") need(await hasPanelPermission(actor, "adminLoans"), "دسترسی مجاز نیست.", 403);
  await db.$transaction(async (tx) => {
    const existing = need(await tx.panelLoanCase.findUnique({
      where: { loanRequestId: action.id }, include: { loan: { select: { amount: true } } },
    }), "درخواست در دسترس نیست.", 404);
    if (action.status === "approved") need(action.amount &&
      (existing.loan.amount === 0n || BigInt(action.amount) <= existing.loan.amount), "مبلغ مصوب را بررسی کنید.");
    if (action.status === "deposited") need(action.date && action.date <= tehranDay() && action.reference && existing.approvedAmount &&
      (!action.amount || BigInt(action.amount) <= existing.approvedAmount),
      "تاریخ و مرجع واریز را وارد کنید.");
    const change = await tx.loanRequest.updateMany({
      where: { id: existing.loanRequestId, status: action.status === "deposited" ? "approved" : "review" },
      data: { status: action.status },
    });
    need(change.count, "وضعیت درخواست تغییر کرده است.", 409);
    await tx.panelLoanCase.update({ where: { loanRequestId: existing.loanRequestId },
      data: { approvedAmount: action.status === "approved" ? BigInt(action.amount!) : undefined,
        depositedAt: action.status === "deposited" ? action.date : undefined,
        depositedAmount: action.status === "deposited" ? action.amount ? BigInt(action.amount) : existing.approvedAmount : undefined,
        depositReference: action.status === "deposited" ? action.reference : undefined,
        depositRecord: action.status === "deposited" ? action.record || null : undefined,
      },
    });
  }, { isolationLevel: "Serializable" });
  return;
}
