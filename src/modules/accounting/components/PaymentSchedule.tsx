"use client";

// Draft payment rows exist locally until the user confirms the accounting mutation.
import { useState } from "react";
import { PanelMoneyInput } from "@/components/panel/PanelMoneyInput";
import { PersianDateField } from "@/components/panel/PersianDateField";
import { tehranDay } from "@/core/i18n/civil-date";
import { money, parseAmount } from "@/core/i18n/numbers";
import { paymentMethods } from "../constants/payment";
import { makeChecks, newPayment, paymentsFromDrafts, totalPayments, type PaymentDraft } from "../lib/ledger";

export function PaymentFields({ row, change }: { row: PaymentDraft; change: (row: PaymentDraft) => void }) {
  return <div className="accounting-payment-fields">
    <label>روش پرداخت<select value={row.method} onChange={(event) => {
      const method = paymentMethods.find((value) => value === event.target.value);
      if (method === "نقد") change({ ...row, method, status: "paid", date: tehranDay(), reference: "" });
      else if (method) change({ ...row, method, reference: method === row.method ? row.reference : "" });
    }}>{paymentMethods.map((method) => <option key={method}>{method}</option>)}</select></label>
    <label>مبلغ (تومان)<PanelMoneyInput initial={parseAmount(row.amount)} onAmount={(amount) => change({ ...row, amount })} maxLength={22} /></label>
    {row.method === "نقد" ? <span>امروز · پرداخت‌شده</span> : <>
      <label>وضعیت<select value={row.status} onChange={(event) => change({ ...row, status: event.target.value === "paid" ? "paid" : "planned" })}>
        <option value="paid">پرداخت‌شده</option><option value="planned">برنامه‌ریزی‌شده</option>
      </select></label>
      <PersianDateField name="paymentDate" label={row.method === "چک" && row.status === "planned" ? "سررسید چک" : "تاریخ پرداخت"}
        value={row.date} onChange={(date) => change({ ...row, date })} optional={false} />
      <label>{row.method === "چک" ? "شماره چک" : "شماره پیگیری حواله"}<input value={row.reference ?? ""} maxLength={80}
        onChange={(event) => change({ ...row, reference: event.target.value })} /></label>
    </>}
  </div>;
}

export function PaymentSchedule({ rows, total, setRows, dueDate }: {
  rows: PaymentDraft[]; total: number; setRows: (value: PaymentDraft[]) => void; dueDate: string;
}) {
  const [count, setCount] = useState("3");
  const [gap, setGap] = useState("1");
  const [unit, setUnit] = useState<"day" | "month">("month");
  const [first, setFirst] = useState("");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const saved = paymentsFromDrafts(rows);
  const paid = totalPayments(saved.filter((row) => row.status === "paid"));
  const planned = totalPayments(saved.filter((row) => row.status === "planned"));
  const available = total - paid - planned;
  const covered = totalPayments(saved.filter((row) => row.status === "planned" && row.date)) + (dueDate ? Math.max(available, 0) : 0);
  const update = (id: string | undefined, next: PaymentDraft) => setRows(rows.map((row) => row.id === id ? next : row));
  return <fieldset className="accounting-terms"><legend>شرایط پرداخت</legend>
    {rows.map((row, index) => <div key={row.id} className="accounting-term-row">
      <PaymentFields row={row} change={(next) => update(row.id, next)} />
      <button type="button" aria-label={"حذف پرداخت " + (index + 1)} onClick={() => setRows(rows.filter((item) => item.id !== row.id))}>×</button>
    </div>)}
    <div className="accounting-term-actions"><button type="button"
      onClick={() => setRows([...rows, { ...newPayment(), id: crypto.randomUUID() }])}>＋ افزودن ردیف پرداخت</button></div>
    <details className="accounting-check-builder"><summary>تولید چند چک</summary>
      <div className="accounting-payment-fields">
        <label>تعداد چک<input inputMode="numeric" value={count} onChange={(event) => setCount(event.target.value)} /></label>
        <label>فاصله بین چک‌ها<input inputMode="numeric" value={gap} onChange={(event) => setGap(event.target.value)} /></label>
        <label>واحد فاصله<select value={unit} onChange={(event) => setUnit(event.target.value === "day" ? "day" : "month")}>
          <option value="month">ماه شمسی</option><option value="day">روز</option></select></label>
        <PersianDateField name="checkFirst" label="اولین سررسید" value={first} onChange={setFirst} optional={false} />
        <label>مبلغ کل چک‌ها (تومان)<PanelMoneyInput onAmount={setAmount} placeholder="پیش‌فرض: مانده بدون برنامه" /></label>
      </div>
      <p role="alert" className="doctor-error">{error}</p>
      <button className="solid" type="button" onClick={() => {
        const total = amount ? parseAmount(amount) : available;
        const checks = makeChecks({ count: parseAmount(count), gap: parseAmount(gap), unit, first, total });
        if (!checks.length || total > available) { setError("تعداد، تاریخ یا مبلغ چک‌ها معتبر نیست."); return; }
        setRows([...rows, ...checks.map((row) => ({ ...row, id: crypto.randomUUID() }))]); setError("");
      }}>تولید چک‌ها</button>
    </details>
    <div className="accounting-term-summary">
      {([["سهم پزشک", total], ["پرداخت‌شده", paid], ["برنامه‌ریزی‌شده", covered],
        ["ماندهٔ بدون برنامه", Math.max(total - paid - covered, 0)]] as const).map(([label, value]) =>
        <span key={label}>{label} <strong>{money(value)}</strong></span>)}
    </div>
  </fieldset>;
}
