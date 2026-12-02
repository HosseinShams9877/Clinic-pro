"use client";

import { useState } from "react";
import { dateNumeric, tehranDay } from "@/core/i18n/civil-date";
import { faNumber, money, normalizedSearch } from "@/core/i18n/numbers";
import { PanelTable } from "@/components/panel/PanelTable";
import { PanelDialog } from "@/components/panel/PanelDialog";
import { PanelFacts } from "@/components/panel/PanelFacts";
import { PanelTabs } from "@/components/panel/PanelFilters";
import { PersianDateField } from "@/components/panel/PersianDateField";
import { usePanelForm, type SubmitAction } from "@/components/panel/use-panel-form";
import type { AccountingActionFor } from "../types";
import type { ShareRecord } from "@/modules/panels/types/records";
import { balance, existingPayments, newPayment, outstandingPayments, paidHistory, paymentReference, paymentsFromDrafts,
  surgeryPeriod, unallocated, type PaymentRow } from "../lib/ledger";
import { paymentsAction } from "../schemas/actions";
import { PaymentFields } from "./PaymentSchedule";

type Submit = SubmitAction<AccountingActionFor<"payments">>;
const statuses = { overdue: "از سررسید گذشته", today: "سررسید امروز", upcoming: "در انتظار سررسید", paid: "پرداخت‌شده" } as const;
function classify(date: string, status: string, today: string): keyof typeof statuses {
  if (status === "paid") return "paid";
  return !date || date > today ? "upcoming" : date === today ? "today" : "overdue";
}

type DialogChoice = { shareId: string; kind: "flow" | "payment"; paymentId?: string; fromFlow?: boolean };
export function AccountingLedger({ shares, search, history, submit }: {
  shares: ShareRecord[]; search: string; history: boolean; submit: Submit;
}) {
  const [tab, setTab] = useState<"upcoming" | "overdue">("upcoming");
  const [selection, setSelection] = useState<DialogChoice>();
  const [notice, setNotice] = useState("");
  const visible = shares.filter((share) => normalizedSearch(share.doctor).includes(normalizedSearch(search)));
  const today = tehranDay();
  const dueRows = visible.filter((share) => balance(share) > 0).map((share) => ({
    share, entries: outstandingPayments(share).filter((row) => (row.date && row.date < today ? "overdue" : "upcoming") === tab),
  })).filter(({ entries }) => entries.length);
  const paid = history ? paidHistory(visible, { from: "", to: "" }) : [];
  const detail = shares.find((share) => share.id === selection?.shareId);
  function open(shareId: string, kind: DialogChoice["kind"], paymentId?: string, fromFlow = false) {
    setSelection({ shareId, kind, paymentId, fromFlow });
  }
  function closePayment() {
    if (selection?.fromFlow && detail) open(detail.id, "flow");
    else setSelection(undefined);
  }
  return <div className="accounting-work">
    <p className="accounting-message" role="status">{notice}</p>
    {history ? paid.length ? <PanelTable headings={["تاریخ پرداخت", "پزشک", "مبلغ", "روش", "بابت سهم جراحی", "مرجع پرداخت"]}
      rows={paid.map(({ payment, share }) => [dateNumeric(payment.date), share.doctor, money(payment.amount),
        payment.method, surgeryPeriod(share), paymentReference(payment.method, payment.reference)])} />
      : <p className="office-empty">پرداخت انجام‌شده‌ای برای نمایش وجود ندارد.</p> : <>
      <PanelTabs tabs={[["upcoming", statuses.upcoming], ["overdue", statuses.overdue]]} value={tab} setValue={setTab}
        className="office-voice-tabs accounting-history-tabs" label="سررسید حساب‌های پرداختنی" />
      {dueRows.length ? <PanelTable headings={["پزشک", "حساب جراحی", "ماندهٔ این تب", "سررسید", "عملیات"]}
        rows={dueRows.map(({ share, entries }) => [share.doctor, surgeryPeriod(share),
          money(entries.reduce((sum, row) => sum + row.amount, 0)),
          [...new Set(entries.map((row) => row.date))].sort().map((date) => date ? dateNumeric(date) : "تعیین نشده").join("، "),
          <div key="actions" className="accounting-account-actions">
            <button type="button" className="solid" onClick={() => open(share.id, "payment")}>ثبت پرداخت</button>
            <button type="button" onClick={() => open(share.id, "flow")}>بررسی</button>
          </div>])} /> : <p className="office-empty">{search ? "حسابی مطابق جست‌وجو پیدا نشد." : "در این وضعیت مانده‌ای وجود ندارد."}</p>}
    </>}
    {detail && selection?.kind === "flow" && <AccountFlow share={detail} today={today} close={() => setSelection(undefined)}
      pay={(id) => open(detail.id, "payment", id, true)} />}
    {detail && selection?.kind === "payment" && <PaymentDialog key={detail.id + (selection.paymentId ?? "")} share={detail}
      paymentId={selection.paymentId} submit={submit} close={closePayment} saved={() => {
        closePayment();
        setNotice("پرداخت ثبت شد و در سوابق پرداخت قابل مشاهده است.");
      }} />}
  </div>;
}

function AccountFlow({ share, today, close, pay }: {
  share: ShareRecord; today: string; close: () => void; pay: (id?: string) => void;
}) {
  const priority = Object.keys(statuses);
  const rows = [...share.payments.filter((row) => row.status === "paid"), ...outstandingPayments(share)]
    .map((row) => ({ ...row, kind: classify(row.date, row.status, today) }))
    .sort((a, b) => priority.indexOf(a.kind) - priority.indexOf(b.kind) || a.date.localeCompare(b.date));
  return <PanelDialog className="accounting-flow-dialog" title={"بررسی حساب · " + share.doctor} onClose={close}>
    <div className="accounting-flow-period"><div><span>بازهٔ انجام جراحی</span><strong>{surgeryPeriod(share)}</strong></div>
      <span>{faNumber(share.cases.length)} عمل</span></div>
    <PanelFacts className="accounting-ledger-totals" items={[["کل سهم", money(share.total)], ["پرداخت‌شده", money(share.paid)], ["مانده", money(balance(share))]]} />
    <PanelTable headings={["وضعیت", "روش پرداخت", "مبلغ (تومان)", "تاریخ پرداخت / سررسید", "مرجع پرداخت", "عملیات"]}
      rows={rows.map((row) => [<span key="status" className="accounting-flow-status" data-status={row.kind}>{statuses[row.kind]}</span>,
        row.method, faNumber(row.amount), row.date ? dateNumeric(row.date) : "تعیین نشده", paymentReference(row.method, row.reference),
        row.kind === "paid" ? "—" : <button key="payment" className="solid" type="button" onClick={() => pay(row.id || undefined)}>پرداخت</button>])} />
    <details><summary>عمل‌های مشمول همین حساب</summary>
      <PanelTable headings={["کد عمل", "بیمار", "نوع عمل", "تاریخ عمل", ...(share.mode === "each" ? ["سهم پزشک"] : [])]}
        rows={share.cases.map((row) => [<bdi key="code">{row.code}</bdi>, row.patient, row.type, dateNumeric(row.date),
          ...(share.mode === "each" ? [money(row.amount ?? 0)] : [])])} /></details>
  </PanelDialog>;
}

function PaymentDialog({ share, paymentId, submit, close, saved }: {
  share: ShareRecord; paymentId?: string; submit: Submit; close: () => void; saved: () => void;
}) {
  const [choice, setChoice] = useState(paymentId ?? "");
  const [draft, setDraft] = useState({ ...newPayment(), date: tehranDay() });
  const [paidDate, setPaidDate] = useState(tehranDay);
  const [reference, setReference] = useState<string>();
  const form = usePanelForm(submit);
  const rows = existingPayments(share);
  const planned = rows.filter((row) => row.status === "planned");
  const selected = planned.find((row) => row.id === choice);
  const available = unallocated(share);
  async function save(payments: PaymentRow[]) {
    const parsed = paymentsAction.safeParse({ action: "payments", id: share.id, rows: payments });
    if (!parsed.success) { form.setError("مبلغ، تاریخ و شماره پیگیری پرداخت را بررسی کنید."); return; }
    if (await form.run(parsed.data)) saved();
  }
  return <PanelDialog className="accounting-payment-dialog accounting-compact-payment" title={"ثبت پرداخت · " + share.doctor} onClose={close}>
    <div className="accounting-flow-period"><div><span>حساب جراحی</span><strong>{surgeryPeriod(share)}</strong></div>
      <div><span>مانده</span><strong>{money(balance(share))}</strong></div></div>
    <form onSubmit={(event) => {
      event.preventDefault();
      if (selected) {
        void save(rows.map((row) => row.id === selected.id ? { ...row, status: "paid", paidDate, reference: reference ?? selected.reference } : row));
        return;
      }
      const next = paymentsFromDrafts([draft])[0]!;
      if (next.amount > available) { form.setError("مبلغ از ماندهٔ بدون برنامه بیشتر است."); return; }
      void save([...rows, next]);
    }}>
      {!!planned.length && <label>ردیف پرداخت<select value={choice} required={!available} onChange={(event) => {
        setChoice(event.target.value); setReference(undefined); setPaidDate(tehranDay()); form.setError("");
      }}>
        <option value="">{available ? "پرداخت از مانده بدون برنامه" : "انتخاب ردیف پرداخت"}</option>
        {planned.map((row) => <option key={row.id} value={row.id}>{row.method} · {money(row.amount)} · {dateNumeric(row.date)}</option>)}
      </select></label>}
      {selected ? <>
        <PanelFacts items={[[("مبلغ " + selected.method), money(selected.amount)], ["سررسید ثبت‌شده", dateNumeric(selected.date)]]} />
        <PersianDateField name="actualDate" label="تاریخ انجام پرداخت" value={paidDate} onChange={setPaidDate} optional={false} />
        <label>{selected.method === "چک" ? "شماره چک" : "شماره پیگیری حواله"}<input value={reference ?? selected.reference ?? ""}
          maxLength={80} required={selected.method === "چک"} onChange={(event) => setReference(event.target.value)} /></label>
      </> : !!available && <PaymentFields row={draft} change={setDraft} />}
      <p className="doctor-error" role="alert">{form.error}</p>
      <footer><button type="button" onClick={close}>بازگشت</button>
        <button className="solid" disabled={form.pending || (!selected && !available)}>تأیید پرداخت</button></footer>
    </form>
  </PanelDialog>;
}
