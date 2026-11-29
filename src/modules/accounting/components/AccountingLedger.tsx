"use client";

// Ledger filters and payment detail dialogs hydrate independently of the server reads.
import { useState } from "react";
import { dateNumeric, tehranDay } from "@/core/i18n/civil-date";
import { faNumber, money, normalizedSearch } from "@/core/i18n/numbers";
import { PanelTable } from "@/components/panel/PanelTable";
import { PanelDialog } from "@/components/panel/PanelDialog";
import { PanelFacts } from "@/components/panel/PanelFacts";
import { DateFilters, inRange, PanelTabs, useDateRange } from "@/components/panel/PanelFilters";
import { usePanelForm, type SubmitAction } from "@/components/panel/use-panel-form";
import type { AccountingActionFor } from "../types";
import type { ShareRecord } from "@/modules/panels/types/records";
import { balance, existingPayments, newPayment, paymentsFromDrafts, scheduled } from "../lib/ledger";
import { paymentsAction } from "../schemas/actions";
import { PaymentFields } from "./PaymentSchedule";

export function AccountingLedger({ shares, search, history, submit }: {
  shares: ShareRecord[]; search: string; history: boolean; submit: SubmitAction<AccountingActionFor<"payments">>;
}) {
  const [doctor, setDoctor] = useState("");
  const [active, setActive] = useState<"settled" | "open">("settled");
  const [detailId, setDetailId] = useState<string>();
  const visible = shares.filter((share) => normalizedSearch(share.doctor).includes(normalizedSearch(search)) &&
    (history ? (balance(share) === 0) === (active === "settled") : balance(share) > 0));
  const names = [...new Set(visible.map((share) => share.doctor))];
  const detail = shares.find((share) => share.id === detailId);
  const filtered = shares.filter((share) => share.doctor === doctor);
  return <div className="accounting-work">
    {history && <PanelTabs tabs={[["settled", "حساب‌های تسویه‌شده"], ["open", "حساب‌های دارای مانده"]]}
      value={active} setValue={setActive} className="office-voice-tabs" label="وضعیت حساب" />}
    {!history && doctor ? <>
      <header className="accounting-ledger-title"><h2>گردش حساب {doctor}</h2>
        <button type="button" onClick={() => setDoctor("")}>بازگشت به فهرست</button></header>
      {filtered.map((share) => <LedgerCard key={share.id} share={share} onOpen={() => setDetailId(share.id)} />)}
    </> : names.length ? <PanelTable headings={["پزشک", "سهم تأییدشده", "پرداخت‌شده", "مانده قابل پرداخت", "وضعیت", "عملیات"]}
      rows={names.map((name) => {
        const entries = visible.filter((share) => share.doctor === name);
        const totals = entries.reduce((acc, row) => ({ total: acc.total + row.total, paid: acc.paid + row.paid }), { total: 0, paid: 0 });
        return [name, money(totals.total), money(totals.paid), money(totals.total - totals.paid),
          <span key="status" className={"office-status " + (totals.paid ? "confirmed" : "waiting")}>
            {totals.paid === totals.total ? "تسویه‌شده" : totals.paid ? "بخشی پرداخت‌شده" : "پرداخت‌نشده"}</span>,
          <button key="open" type="button" onClick={() => setDoctor(name)}>{history ? "مشاهده سوابق" : "گردش حساب"}</button>];
      })} /> : <p className="office-empty">حسابی مطابق فیلترها پیدا نشد.</p>}
    {history && doctor && <HistoryDialog key={doctor} doctor={doctor} shares={filtered} initial={active}
      close={() => setDoctor("")} />}
    {!history && detail && <PaymentDialog key={detail.id} share={detail} submit={submit} close={() => setDetailId(undefined)} />}
  </div>;
}

function SurgeryTable({ share }: { share: ShareRecord }) {
  return <PanelTable headings={["بیمار", "نوع عمل", "تاریخ واقعی", ...(share.mode === "each" ? ["مبلغ سهم"] : [])]}
    rows={share.cases.map((row) => [row.patient, row.type, dateNumeric(row.date),
      ...(share.mode === "each" ? [row.amount ? money(row.amount) : "—"] : [])])} />;
}

function ShareFacts({ share, className }: { share: ShareRecord; className?: string }) {
  return <PanelFacts className={className} items={[["کل سهم", money(share.total)], ["پرداخت‌شده", money(share.paid)],
    ["مانده", money(balance(share))], ["مانده بدون برنامه", money(balance(share) - scheduled(share))]]} />;
}

function LedgerCard({ share, onOpen }: { share: ShareRecord; onOpen: () => void }) {
  const first = share.cases[0]?.date;
  const last = share.cases.at(-1)?.date;
  return <article className="accounting-ledger-card">
    <header><strong>{first === last ? "جمع یک روز" : "جمع چند روز"} · {dateNumeric(first)}{first !== last ? " تا " + dateNumeric(last) : ""}</strong>
      <span>{faNumber(share.cases.length)} عمل</span></header>
    <ShareFacts className="accounting-ledger-totals" share={share} />
    <details><summary>عمل‌های مشمول</summary><SurgeryTable share={share} /></details>
    {share.payments.map((row) => <div key={row.id} className={"accounting-ledger-payment " + (row.status === "paid" ? "confirmed" : "waiting")}>
      <span>{row.status === "paid" ? "پرداخت قبلی" : "پرداخت برنامه‌ریزی‌شده"} · {row.method}</span>
      <strong>{money(row.amount)}</strong><span>{dateNumeric(row.date)}</span></div>)}
    <button type="button" className={balance(share) > 0 ? "solid" : undefined} onClick={onOpen}>{balance(share) > 0 ? "ثبت پرداخت" : "جزئیات پرداخت"}</button>
  </article>;
}

function PaymentDialog({ share, submit, close }: {
  share: ShareRecord; submit: SubmitAction<AccountingActionFor<"payments">>; close: () => void;
}) {
  const [draft, setDraft] = useState({ ...newPayment(), date: tehranDay() });
  const [key, setKey] = useState(0);
  const [notice, setNotice] = useState("");
  const form = usePanelForm(submit);
  const rows = existingPayments(share);
  const available = balance(share) - scheduled(share);
  const save = async (payments: typeof rows) => {
    const parsed = paymentsAction.safeParse({ action: "payments", id: share.id, rows: payments });
    if (!parsed.success) { form.setError("مبلغ، تاریخ و شماره پیگیری پرداخت را بررسی کنید."); return; }
    if (await form.run(parsed.data)) {
      setNotice("اطلاعات پرداخت ثبت شد.");
      setDraft({ ...newPayment(), date: tehranDay() });
      setKey(key + 1);
    }
  };
  return <PanelDialog className="accounting-payment-dialog" title={(balance(share) > 0 ? "ثبت پرداخت" : "جزئیات پرداخت") + " · " + share.doctor} onClose={close}>
    <ShareFacts share={share} />
    {!!rows.length && <PanelTable headings={["روش", "مبلغ", "تاریخ", "وضعیت", "شماره پیگیری / چک", "عملیات"]}
      rows={rows.map((row) => [row.method, money(row.amount), dateNumeric(row.date), row.status === "paid" ? "پرداخت‌شده" : "برنامه‌ریزی‌شده",
        row.reference || "—", row.status === "planned" ? <button key="complete" disabled={form.pending} type="button"
          onClick={() => save(rows.map((payment) => payment.id === row.id ? { ...payment, status: "paid", paidDate: tehranDay() } : payment))}>
          ثبت پرداخت</button> : "—"])} />}
    <p className="doctor-error" role="alert">{form.error}</p><p className="accounting-message" role="status">{notice}</p>
    {available > 0 && <form onSubmit={(event) => {
      event.preventDefault();
      const next = paymentsFromDrafts([draft])[0]!;
      if (next.amount > available) { form.setError("مبلغ از ماندهٔ بدون برنامه بیشتر است."); return; }
      void save([...rows, next]);
    }}>
      <PaymentFields key={key} row={draft} change={setDraft} />
      <p>تخصیص به سهم {dateNumeric(share.date)} · {faNumber(share.cases.length)} عمل</p>
      <footer><button type="button" onClick={close}>انصراف</button><button className="solid" disabled={form.pending}>تأیید پرداخت</button></footer>
    </form>}
  </PanelDialog>;
}

function HistoryDialog({ doctor, shares, initial, close }: {
  doctor: string; shares: ShareRecord[]; initial: "settled" | "open"; close: () => void;
}) {
  const [tab, setTab] = useState<"paid" | "open">(initial === "settled" ? "paid" : "open");
  const operation = useDateRange();
  const payment = useDateRange();
  const rows = shares.filter((share) => (tab === "paid" ? share.paid > 0 : balance(share) > 0) &&
    share.cases.some((row) => inRange(row.date, operation.range)));
  return <PanelDialog title={"سوابق پرداخت · " + doctor} className="accounting-payment-dialog" onClose={close}>
    <PanelTabs tabs={[["paid", "سوابق پرداخت"], ["open", "حساب‌های دارای مانده"]]} value={tab} setValue={setTab}
      className="office-voice-tabs" label="نوع سابقه" />
    <div className="finance-filters">
      <DateFilters range={operation.range} setRange={operation.setRange} fromLabel="از تاریخ جراحی" toLabel="تا تاریخ جراحی" />
      {tab === "paid" && <DateFilters range={payment.range} setRange={payment.setRange} fromLabel="از تاریخ پرداخت" toLabel="تا تاریخ پرداخت" />}
    </div>
    {operation.invalid || payment.invalid ? <p className="doctor-error" role="alert">بازه تاریخ معتبر نیست.</p> :
      rows.length ? rows.map((share) => {
        const paidRows = share.payments.filter((row) => row.status === "paid" && inRange(row.date, payment.range));
        if (tab === "paid" && !paidRows.length) return null;
        return <details key={share.id} className="accounting-ledger-card">
          <summary>{dateNumeric(share.date)} · {money(tab === "paid" ? share.paid : balance(share))} · جزئیات</summary>
          <ShareFacts share={share} /><SurgeryTable share={share} />
          <PanelTable headings={["روش پرداخت", "مبلغ", "تاریخ پرداخت", "شماره پیگیری"]}
            rows={paidRows.map((row) => [row.method, money(row.amount), dateNumeric(row.date), row.reference || "—"])} />
        </details>;
      }) : <p className="office-empty">رکوردی مطابق فیلترها پیدا نشد.</p>}
  </PanelDialog>;
}
