"use client";

// The application check and submission use the authenticated patient mutation hook.
import { useEffect, useState } from "react";
import { PanelFacts } from "@/components/panel/PanelFacts";
import { dateNumeric } from "@/core/i18n/civil-date";
import { faText, money } from "@/core/i18n/numbers";
import { usePanelForm, type SubmitAction } from "@/components/panel/use-panel-form";
import type { PatientActionFor } from "../types";
import type { PatientPanelData } from "../types";
import { loanCheckAction } from "../schemas/actions";

const statuses: Record<string, string> = { review: "در دست بررسی", approved: "تأییدشده", rejected: "ردشده" };

export function PatientLoan({ data, submit, onTitle }: {
  data: PatientPanelData; submit: SubmitAction<PatientActionFor<"loanCheck" | "loanApply">>; onTitle: (title: string) => void;
}) {
  const [input, setInput] = useState("");
  const [checked, setChecked] = useState("");
  const form = usePanelForm(submit);
  const row = checked ? data.loans[0] : undefined;
  useEffect(() => {
    onTitle(row ? row.status === "review" ? "درخواست ثبت شد" : "پیگیری درخواست وام" : "درخواست وام من");
    return () => onTitle("درخواست وام من");
  }, [row, onTitle]);
  async function check(value: string) {
    const parsed = loanCheckAction.safeParse({ action: "loanCheck", nationalId: value });
    if (!parsed.success) { form.setError("کد ملی باید ۱۰ رقم باشد."); return; }
    const result = await form.run(parsed.data);
    setChecked(result ? parsed.data.nationalId : "");
    if (result) setInput("");
  }
  const ownCode = data.profile.testNationalId;
  if (row) {
    const status = row.status === "deposited" ? "approved" : row.status;
    const deposit = row.status === "deposited" ? "واریزشده" : row.status === "approved" ? "در انتظار واریز" : "واریز نشده";
    return <section className="patient-card patient-loan-track">
      <div className="patient-loan-code"><span>کد پیگیری</span><strong><bdi>{faText(row.id)}</bdi></strong></div>
      <PanelFacts items={[
        ["وضعیت درخواست", <span key="status" className={"loan-chip " + status}>{statuses[status]}</span>],
        ["وضعیت واریز", <span key="deposit" className={"loan-chip " + (row.status === "deposited" ? "deposited" : row.status === "approved" ? "review" : "loan-unpaid")}>{deposit}</span>],
        ...(row.status === "deposited" ? [["تاریخ واریز", dateNumeric(row.depositDate)], ["مبلغ واریز", money(row.deposited ?? 0)], ["مقصد واریز", "حساب کلینیک"]] as const : []),
      ]} />
      <button type="button" onClick={() => { setChecked(""); setInput(""); }}>بررسی کد دیگر</button>
    </section>;
  }
  return <>
    <section className="patient-card patient-loan-check">
      <form className="patient-request-form" onSubmit={(event) => { event.preventDefault(); void check(input); }}>
        <h2>بررسی امکان درخواست وام</h2>
        <label>کد ملی بیمار<input name="nationalId" dir="ltr" inputMode="numeric" maxLength={10} autoComplete="off" required
          value={input} onChange={(event) => setInput(event.target.value)} placeholder={checked ? data.profile.nationalId : undefined} /></label>
        <p className="doctor-error" role="alert">{form.error}</p>
        <button className="solid" disabled={form.pending}>بررسی امکان درخواست</button>
      </form>
      {checked && <><div className="patient-loan-eligible"><h2><span aria-hidden="true">✓</span> امکان ثبت درخواست دارید</h2>
        <button className="solid" type="button" disabled={form.pending}
          onClick={() => form.run({ action: "loanApply", nationalId: checked })}>ارسال درخواست وام</button></div>
        <p className="patient-loan-explanation">نتیجه نهایی پس از بررسی حسابداری اعلام می‌شود.</p></>}
    </section>
    {data.mobileTest && ownCode && <details className="patient-loan-samples"><summary>داده‌های تست</summary><div>
      <button type="button" disabled={form.pending} onClick={() => { setInput(ownCode); void check(ownCode); }}>کد ملی حساب آزمایشی <bdi>{faText(ownCode)}</bdi></button>
    </div></details>}
  </>;
}
