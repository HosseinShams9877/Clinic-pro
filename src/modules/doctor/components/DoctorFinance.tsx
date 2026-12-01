"use client";

// Finance tabs, date filters, and details respond to the selected ledger view.
import { useState } from "react";
import { dateShort } from "@/core/i18n/civil-date";
import { faNumber, faText } from "@/core/i18n/numbers";
import { PanelIcon } from "@/components/panel/PanelIcon";
import { PanelTable } from "@/components/panel/PanelTable";
import { PanelDialog } from "@/components/panel/PanelDialog";
import { DateFilters, emptyRange, inRange, PanelTabs, useDateRange } from "@/components/panel/PanelFilters";
import type { ShareRecord } from "@/modules/panels/types/records";
import type { DoctorPanelData } from "../types";
import { shareLabels } from "../constants/status";
import { lastPaidDate, sharePeriod } from "../lib/finance";

type Tab = "pending" | "balance" | "settled";

export function DoctorFinance({ data, section, dashboard = false }: {
  data: DoctorPanelData; section: string; dashboard?: boolean;
}) {
  const initial: Tab = section.endsWith("/settled") ? "settled" : section.endsWith("/balance") ? "balance" : "pending";
  const [tab, setTab] = useState<Tab>(initial);
  const [openTab, setOpenTab] = useState<"pending" | "balance">(initial === "balance" ? "balance" : "pending");
  const [type, setType] = useState("");
  const [operation, setOperation] = useState(emptyRange);
  const payment = useDateRange();
  const [selected, setSelected] = useState<ShareRecord>();
  const pending = data.surgeries.filter((row) => row.completed && row.share === "pending");
  const balance = data.shares.filter((row) => row.total > row.paid);
  const settled = data.shares.filter((row) => row.total === row.paid);
  const types = [...new Set([...pending.map((row) => row.type), ...data.shares.flatMap((share) => share.cases.map((row) => row.type))].filter(Boolean))];
  const pendingRows = pending.filter((row) => (!type || row.type === type) && inRange(row.completed!, operation));
  const shareRows = (tab === "balance" ? balance : settled).filter((row) => {
    if (!row.cases.some((item) => (!type || item.type === type) && inRange(item.date, operation))) return false;
    if (tab !== "settled" || (!payment.range.from && !payment.range.to)) return true;
    const last = lastPaidDate(row.payments);
    return Boolean(last) && inRange(last, payment.range);
  });
  const invalid = (tab === "settled" && payment.invalid) || Boolean(operation.from && operation.to && operation.from > operation.to);
  const count = tab === "pending" ? pendingRows.length : shareRows.length;
  return <section className={dashboard ? "doctor-shares" : "doctor-finance"}>
    {dashboard ? <header>
      <h2><PanelIcon name="coins" stroke={1.8} /> سهم جراحی‌های باز</h2>
      <div className="doctor-tabs" role="group" aria-label="وضعیت سهم">
        <button type="button" aria-pressed={tab === "pending"} className={tab === "pending" ? "active" : undefined} onClick={() => setTab("pending")}>در انتظار محاسبه</button>
        <button type="button" aria-pressed={tab === "balance"} className={tab === "balance" ? "active" : undefined} onClick={() => setTab("balance")}>محاسبه‌شده، دارای مانده</button>
      </div>
      <a className="finance-dashboard-link" href={"#doctor/finance/" + tab}>مشاهده بخش مالی</a>
    </header> : <>
      <PanelTabs tabs={[["outstanding", <>در انتظار پرداخت<span>{faNumber(pending.length + balance.length)}</span></>],
        ["settled", <>تسویه‌شده‌ها<span>{faNumber(settled.length)}</span></>]]}
        value={tab === "settled" ? "settled" : "outstanding"} setValue={(value) => setTab(value === "settled" ? "settled" : openTab)}
        className="finance-tabs primary" label="وضعیت حساب" solid={false} />
      {tab !== "settled" && <PanelTabs tabs={[["pending", <>در انتظار محاسبه<span>{faNumber(pending.length)}</span></>],
        ["balance", <>دارای مانده<span>{faNumber(balance.length)}</span></>]]}
        value={tab} setValue={(value) => { setTab(value); setOpenTab(value); }}
        className="finance-tabs secondary" label="حساب‌های باز" solid={false} />}
      <form className="finance-filters" onSubmit={(event) => event.preventDefault()} onReset={() => {
        setType(""); setOperation(emptyRange); payment.setRange(emptyRange);
      }}>
        <label>نوع عمل<select value={type} onChange={(event) => setType(event.target.value)}>
          <option value="">همه عمل‌ها</option>{types.map((entry) => <option key={entry}>{entry}</option>)}
        </select></label>
        <DateFilters range={operation} setRange={setOperation} fromLabel="از تاریخ عمل" toLabel="تا تاریخ عمل" />
        {tab === "settled" && <DateFilters range={payment.range} setRange={payment.setRange}
          fromLabel="از تاریخ آخرین پرداخت" toLabel="تا تاریخ آخرین پرداخت" />}
        <button type="reset">پاک‌کردن فیلترها</button>
      </form>
      <p className="finance-count">{faNumber(count)} مورد</p>
    </>}
    {invalid ? <p className="finance-empty" role="alert">تاریخ پایان باید برابر یا بعد از تاریخ شروع باشد.</p>
      : !count && !dashboard ? <p className="finance-empty">موردی با این فیلترها پیدا نشد.</p>
      : tab === "pending" ? <PanelTable label="سهم جراحی‌ها" className={dashboard ? "" : "finance-table"}
        headings={dashboard ? ["بیمار", "عمل جراحی", "تاریخ واقعی", "وضعیت", "مبلغ سهم (تومان)"] : ["کد جراحی", "بیمار", "نوع عمل", "تاریخ واقعی", "وضعیت"]}
        rows={pendingRows.map((row) => [
          ...(dashboard ? [] : [<bdi key="code">{row.code}</bdi>]), <strong key="name">{row.name}</strong>, row.type, dateShort(row.completed),
          <span key="status" className={dashboard ? "doctor-chip neutral" : "finance-chip pending"}>{shareLabels.pending}</span>,
          ...(dashboard ? ["—"] : []),
        ])} /> : shareRows.length ? <PanelTable className={dashboard ? "" : "finance-table"} label={tab === "settled" ? "تسویه‌شده‌ها" : "دارای مانده"}
        headings={["ثبت سهم", "روز / بازه عمل", "تعداد عمل", "سهم پزشک", "پرداخت‌شده",
          ...(tab === "settled" ? ["آخرین پرداخت", "وضعیت"] : ["مانده"]), "جزئیات"]}
        rows={shareRows.map((share) => {
          const period = sharePeriod(share);
          return [period.label, period.dates, faNumber(share.cases.length) + " عمل", <FinanceMoney key="total" amount={share.total} />,
            <FinanceMoney key="paid" amount={share.paid} />,
            ...(tab === "settled" ? [dateShort(lastPaidDate(share.payments)), <span key="status" className="finance-chip settled">تسویه‌شده</span>]
              : [<span key="balance" className="finance-balance"><FinanceMoney amount={share.total - share.paid} /></span>]),
            <button key="details" type="button" aria-label={"جزئیات " + period.label + "، " + period.dates}
              onClick={() => setSelected(share)}>جزئیات</button>];
        })} /> : <p className="finance-empty">رکوردی مطابق فیلترها پیدا نشد.</p>}
    {selected && <PanelDialog title="جزئیات ثبت سهم" plain onClose={() => setSelected(undefined)}>
      <div className="finance-detail">
        <p className="finance-detail-period"><strong>{sharePeriod(selected).label}</strong> · {sharePeriod(selected).dates} · {faNumber(selected.cases.length)} عمل</p>
        <div className="finance-metrics">{([["سهم پزشک", selected.total], ["پرداخت‌شده", selected.paid], ["مانده", selected.total - selected.paid]] as const)
          .map(([label, amount]) => <div key={label}><span>{label}</span><FinanceMoney amount={amount} /></div>)}</div>
        <div className="finance-detail-tables">
          <section><h3>عمل‌های مشمول</h3><PanelTable className="finance-table" label="عمل‌های مشمول"
            headings={["ردیف", "کد جراحی", "بیمار", "نوع عمل", "تاریخ واقعی"]}
            rows={selected.cases.map((row, index) => [faNumber(index + 1), <bdi key="code">{row.code}</bdi>, row.patient, row.type, dateShort(row.date)])} /></section>
          <PaymentDetails share={selected} />
        </div>
      </div>
    </PanelDialog>}
  </section>;
}

function FinanceMoney({ amount }: { amount: number }) {
  return <span className="finance-money"><b>{faNumber(amount)}</b> <small>تومان</small></span>;
}

function PaymentDetails({ share }: { share: ShareRecord }) {
  const paid = share.payments.filter((payment) => payment.status === "paid");
  return <section><h3>پرداخت‌های مرتبط</h3>{paid.length
    ? <PanelTable className="finance-table" label="پرداخت‌های مرتبط" headings={["نوع پرداخت", "مبلغ", "تاریخ پرداخت", "شماره پیگیری"]}
      rows={paid.map((row) => [row.method, <FinanceMoney key="amount" amount={row.amount} />, dateShort(row.date),
        <bdi key="reference">{faText(row.reference) || "—"}</bdi>])} />
    : <p className="finance-empty">هنوز پرداختی برای این ثبت سهم انجام نشده است.</p>}</section>;
}
