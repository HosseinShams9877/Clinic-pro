"use client";

import { useState } from "react";
import { dateNumeric } from "@/core/i18n/civil-date";
import { faNumber, money } from "@/core/i18n/numbers";
import { PanelDialog } from "@/components/panel/PanelDialog";
import { PanelFacts } from "@/components/panel/PanelFacts";
import { DateFilters, inRange, PanelTabs, useDateRange } from "@/components/panel/PanelFilters";
import { PanelTable } from "@/components/panel/PanelTable";
import type { ShareRecord } from "@/modules/panels/types/records";
import { balance, paidHistory, surgeryPeriod } from "../lib/ledger";

export function PaymentHistoryDialog({ doctor, shares, initial, close }: {
  doctor: string; shares: ShareRecord[]; initial: "settled" | "open"; close: () => void;
}) {
  const [tab, setTab] = useState<"paid" | "open">(initial === "settled" ? "paid" : "open");
  const [detailId, setDetailId] = useState<string>();
  const operation = useDateRange();
  const payment = useDateRange();
  const dates = tab === "paid" ? payment : operation;
  const kind = tab === "paid" ? "پرداخت" : "عمل";
  const paidRows = tab === "paid" && !dates.invalid ? paidHistory(shares, dates.range) : [];
  const openShares = tab === "open" && !dates.invalid ? shares.filter((share) => balance(share) > 0 &&
    ((!dates.range.from && !dates.range.to) || share.cases.some((row) => inRange(row.date, dates.range)))) : [];
  const detail = openShares.find((share) => share.id === detailId);
  const total = shares.reduce((sum, share) => sum + share.total, 0);
  const paid = shares.reduce((sum, share) => sum + share.paid, 0);
  return <PanelDialog title={"گردش حساب " + doctor} className="accounting-history-dialog" onClose={close}>
    <PanelFacts className="accounting-ledger-totals accounting-history-totals"
      items={[["جمع سهم", money(total)], ["پرداخت‌شده", money(paid)], ["مانده کل", money(total - paid)]]} />
    <div className="accounting-history-filters" key={tab}>
      <DateFilters range={dates.range} setRange={(range) => {
        dates.setRange(range);
        setDetailId(undefined);
      }} fromLabel={"از تاریخ " + kind} toLabel={"تا تاریخ " + kind} />
    </div>
    <PanelTabs tabs={[["paid", "پرداخت‌شده‌ها"], ["open", "حساب‌های دارای مانده"]]} value={tab}
      setValue={(next) => { setTab(next); setDetailId(undefined); }} className="office-voice-tabs accounting-history-tabs"
      label="نوع گردش حساب" />
    <div aria-live="polite">
      {dates.invalid ? <p className="doctor-error" role="alert">تاریخ پایان باید برابر یا بعد از تاریخ شروع باشد.</p>
        : tab === "paid" ? (paidRows.length ? <PanelTable
          headings={["تاریخ پرداخت", "مبلغ", "روش", "بابت سهم جراحی", "شماره پیگیری / چک"]}
          rows={paidRows.map(({ payment, share }) => [
            dateNumeric(payment.date), money(payment.amount), payment.method, surgeryPeriod(share), payment.reference || "—",
          ])} /> : <p className="office-empty">پرداخت قطعی در این بازه وجود ندارد.</p>)
        : openShares.length ? <PanelTable headings={["تاریخ یا بازه عمل", "تعداد عمل", "سهم", "پرداخت‌شده", "مانده", "وضعیت", "عملیات"]}
          rows={openShares.map((share) => [surgeryPeriod(share), faNumber(share.cases.length), money(share.total), money(share.paid), money(balance(share)),
            <span key="status" className="office-status waiting">{share.paid ? "بخشی پرداخت‌شده" : "پرداخت‌نشده"}</span>,
            <button key="details" type="button" aria-expanded={detailId === share.id}
              onClick={() => setDetailId(detailId === share.id ? undefined : share.id)}>جزئیات</button>,
          ])} /> : <p className="office-empty">سهم دارای مانده در این بازه وجود ندارد.</p>}
      {detail && <section className="accounting-ledger-card accounting-history-detail">
        <h3>جزئیات سهم · {surgeryPeriod(detail)}</h3>
        <h4>عمل‌های مشمول</h4>
        <PanelTable headings={["کد عمل", "بیمار", "نوع عمل", "تاریخ عمل"]}
          rows={detail.cases.map((row) => [<bdi key="code">{row.code}</bdi>, row.patient, row.type, dateNumeric(row.date)])} />
        <h4>پرداخت‌های مربوط</h4>
        {detail.payments.length ? <PanelTable headings={["تاریخ پرداخت یا سررسید", "روش", "مبلغ", "وضعیت", "شماره پیگیری / چک"]}
          rows={detail.payments.map((row) => [
            dateNumeric(row.date), row.method, money(row.amount), row.status === "paid" ? "پرداخت‌شده" : "برنامه‌ریزی‌شده", row.reference || "—",
          ])} /> : <p className="office-empty">پرداختی برای این سهم ثبت نشده است.</p>}
      </section>}
    </div>
  </PanelDialog>;
}
