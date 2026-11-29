"use client";

// Filter selection and private payslip details are hydrated on the personnel view.
import { useEffect, useState } from "react";
import { dateNumeric } from "@/core/i18n/civil-date";
import { faText, money } from "@/core/i18n/numbers";
import { PanelDialog } from "@/components/panel/PanelDialog";
import { PanelFacts } from "@/components/panel/PanelFacts";
import { PanelTable } from "@/components/panel/PanelTable";
import type { PersonnelPanelData } from "../types";
import { payslipAmounts } from "../lib/personnel";
import { requestStatuses } from "../constants/personnel";

type Payslip = PersonnelPanelData["payslips"][number];
const period = (row: Payslip) => row.month + " " + faText(row.year);
const headings = ["دوره", "جمع دریافتی‌ها", "جمع کسورات", "خالص پرداختی", "تاریخ پرداخت", "عملیات"];
const slipCells = (row: Payslip) => [...payslipAmounts(row).map(money), dateNumeric(row.date)];

export function StaffPayroll({ data, advance }: { data: PersonnelPanelData; advance: () => void }) {
  const [year, setYear] = useState(String(data.payslips[0]?.year ?? ""));
  const [month, setMonth] = useState("");
  const [selected, setSelected] = useState<Payslip>();
  const [tracking, setTracking] = useState(false);
  const rows = data.payslips.filter((row) => (!year || row.year === Number(year)) && (!month || row.month === month));
  const operation = (row: Payslip) => <button type="button" onClick={() => setSelected(row)}>مشاهده فیش</button>;
  const advances = data.requests.filter((row) => row.type === "مساعده");
  return <section className="office-board">
    <div className="staff-payroll-filters">
      <label>سال<select value={year} onChange={(event) => setYear(event.target.value)}>
        <option value="">همه سال‌ها</option>{[...new Set(data.payslips.map((row) => row.year))].map((value) =>
          <option key={value} value={value}>{faText(value)}</option>)}
      </select></label>
      <label>ماه<select value={month} onChange={(event) => setMonth(event.target.value)}>
        <option value="">همه ماه‌ها</option>{[...new Set(data.payslips.map((row) => row.month))].map((value) =>
          <option key={value}>{value}</option>)}
      </select></label>
    </div>
    <div className="staff-payroll-actions"><button type="button" className="solid" onClick={advance}>درخواست مساعده</button>
      <button type="button" onClick={() => setTracking(true)}>پیگیری مساعده</button></div>
    <div className="staff-payroll-list" aria-live="polite">
      {rows.length ? <>
        <PanelTable className="patient-lab-table" headings={headings} rows={rows.map((row) => [period(row), ...slipCells(row), operation(row)])} />
        <div className="patient-lab-cards">{rows.map((row) => <article key={row.id}>
          <h2>{period(row)}</h2><PanelFacts className="staff-payroll-mobile" items={slipCells(row).map((value, index) => [headings[index + 1] ?? "", value])} />
          {operation(row)}
        </article>)}</div>
      </> : <p className="office-empty">فیشی مطابق فیلترها پیدا نشد.</p>}
    </div>
    {selected && <PayslipDetails row={selected} close={() => setSelected(undefined)} />}
    {tracking && <PanelDialog className="staff-dialog" title="پیگیری مساعده" onClose={() => setTracking(false)}>
      {advances.length ? advances.map((row) => <article className="staff-request-row" key={row.id}>
        <div><strong>{money(row.amount ?? 0)}</strong><p>تاریخ ثبت: {dateNumeric(row.date)}</p></div>
        <span className={"office-status " + row.status}>{requestStatuses[row.status]}</span>
      </article>) : <p className="office-empty">درخواست مساعده‌ای ثبت نشده است.</p>}
      {!!advances.length && <a className="patient-lab-back" href="#staff/requests" onClick={() => setTracking(false)}>مشاهده در درخواست‌های من</a>}
    </PanelDialog>}
  </section>;
}

function PayslipDetails({ row, close }: { row: Payslip; close: () => void }) {
  const [download, setDownload] = useState(row.file ?? "");
  const incomeLabels = ["حقوق پایه", "اضافه‌کاری", "فوق‌العاده شیفت"];
  const deductionLabels = ["جمع کسورات"];
  useEffect(() => {
    if (row.file) return;
    const heading = "فیش حقوقی " + period(row);
    const escape = (value: string) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
    const html = '<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><title>' + escape(heading) + '</title>' +
      '<style>body{font:16px Tahoma,sans-serif;max-width:650px;margin:32px auto;padding:16px}p{margin:8px 0}</style>' +
      '<h1>' + escape(heading) + '</h1><p>کلینیک خیرخواه</p><p>تاریخ پرداخت: ' + dateNumeric(row.date) + '</p>' +
      '<p>حقوق پایه: ' + money(row.income[0] ?? 0) + '</p><p>اضافه‌کاری: ' + money(row.income[1] ?? 0) +
      '</p><p>فوق‌العاده شیفت: ' + money(row.income[2] ?? 0) + '</p><p>جمع کسورات: ' + money(payslipAmounts(row)[1] ?? 0) +
      '</p><p>خالص پرداختی: ' + money(row.net) + '</p></html>';
    const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
    setDownload(url);
    return () => URL.revokeObjectURL(url);
  }, [row]);
  const facts = (title: string, labels: string[], amounts: number[]) => <section className="staff-payroll-items">
    <h3>{title}</h3><PanelFacts className="panel-payroll-lines" items={amounts.map((value, index) => [labels[index] ?? "", money(value)])} />
  </section>;
  return <PanelDialog title={"فیش حقوقی " + period(row)} className="staff-dialog" onClose={close}>
    {facts("دریافتی‌ها", incomeLabels, row.income)}{facts("کسورات", deductionLabels, row.deductions)}
    {facts("خلاصه", headings.slice(1, 4), payslipAmounts(row))}
    <p>تاریخ پرداخت: {dateNumeric(row.date)}</p>
    {download && <a className="patient-lab-button panel-payroll-download" href={download} download={row.file ? true : "payslip-" + row.id + ".html"}>دانلود فیش</a>}
  </PanelDialog>;
}
