"use client";

import { useState } from "react";
import { PanelTable } from "@/components/panel/PanelTable";
import { dateNumeric, tehranDay } from "@/core/i18n/civil-date";
import { faNumber, normalizedSearch } from "@/core/i18n/numbers";
import { serviceCreditStatus as status, type ServiceCreditSummary } from "../schemas/serviceCredit";
import type { ClinicServiceCreditPayment } from "../services/serviceCreditViews";

const headings = ["خدمت", "مبلغ (ریال)", "کد درخواست نوبت", "وضعیت", "مرجع بانکی", "تاریخ"];

function cells(row: ServiceCreditSummary, clinic: boolean, requestId?: string) {
  const confirmed = row.status === status.confirmed;
  const failed = row.status === status.failed;
  const label = confirmed ? (clinic ? "پرداخت تضمین‌شده بانکی" : "پرداخت با اعتبار بانکی")
    : failed ? "پرداخت ناموفق" : (row.status === status.review ? "نیازمند بررسی حسابداری" : "در انتظار تأیید بانک");
  return [
    row.serviceName,
    row.amount === null ? "—" : faNumber(row.amount),
    row.referralCode ? <bdi key="referral">{row.referralCode}</bdi> : "—",
    <span key="status" className={"loan-chip " + (confirmed ? "approved" : failed ? "rejected" : "review")}>{label}</span>,
    <bdi key="reference">{row.referenceNumber ?? requestId ?? "—"}</bdi>,
    dateNumeric(tehranDay(new Date(row.updatedAt))),
  ];
}

export function PatientCreditReceipts({ rows }: { rows: ServiceCreditSummary[] }) {
  return <PanelTable className="service-credit-table" tableClassName="doctor-table" label="رسیدهای پرداخت با اعتبار بانکی"
    headings={headings} rows={rows.map((row) => cells(row, false))} />;
}

export function ClinicCreditPayments({ rows, accounting = false }: { rows: ClinicServiceCreditPayment[]; accounting?: boolean }) {
  const [search, setSearch] = useState("");
  const visible = rows.filter((row) => normalizedSearch([
    row.patient, row.fileCode, row.serviceName, row.referenceNumber, row.referralCode, row.bankRequestId,
  ].join(" ")).includes(normalizedSearch(search)));
  if (!accounting && !rows.length) return null;

  return <section className="office-board clinic-credit-payments" aria-labelledby="clinic-credit-payments-title">
    <h2 id="clinic-credit-payments-title">پرداخت خدمات با اعتبار بانک تجارت</h2>
    {rows.length > 0 && <label className="accounting-search">جست‌وجوی پرداخت
      <input type="search" placeholder="نام بیمار، پرونده یا مرجع بانکی" value={search} onChange={(event) => setSearch(event.target.value)} />
    </label>}
    {visible.length ? <PanelTable label="پرداخت خدمات با اعتبار بانکی" className="service-credit-table" tableClassName="doctor-table"
      headings={["بیمار", "شماره پرونده", ...headings.map((heading) => accounting && heading === "مرجع بانکی" ? "مرجع بانکی یا شناسه استعلام" : heading)]}
      rows={visible.map((row) => [row.patient, <bdi key="file">{row.fileCode}</bdi>, ...cells(row, true, row.bankRequestId)])} />
      : <p className="office-empty">{rows.length ? "پرداختی مطابق جست‌وجو پیدا نشد." : "پرداختی ثبت نشده است."}</p>}
  </section>;
}
