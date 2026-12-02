"use client";

// Loan lookup, filters, and review dialogs are interactive, while all writes remain server-validated.
import { useState } from "react";
import { dateNumeric, tehranDay } from "@/core/i18n/civil-date";
import { toAsciiDigits } from "@/core/i18n/digits";
import { faNumber, faText, field, money, normalizedSearch, parseAmount } from "@/core/i18n/numbers";
import { DateFilters, emptyRange, inRange, PanelTabs, useDateRange } from "@/components/panel/PanelFilters";
import { PanelTable } from "@/components/panel/PanelTable";
import { PanelDialog } from "@/components/panel/PanelDialog";
import { PanelFacts } from "@/components/panel/PanelFacts";
import { PanelMoneyInput } from "@/components/panel/PanelMoneyInput";
import { PersianDateField } from "@/components/panel/PersianDateField";
import { usePanelForm, type SubmitAction } from "@/components/panel/use-panel-form";
import type { AccountingActionFor } from "@/modules/accounting/types";
import type { LoanRecord } from "@/modules/panels/types/records";
import { nationalId } from "@/core/api/fields";
import { loanLabels } from "@/modules/accounting/constants/payment";
import { loanDecideAction } from "@/modules/accounting/schemas/actions";

type Tab = keyof typeof loanLabels;
const labelFor = (status: string) => loanLabels[status as Tab] ?? status;

export function LoanReview({ rows, submit }: { rows: LoanRecord[]; submit: SubmitAction<AccountingActionFor<"loanDecide">> }) {
  const [tab, setTab] = useState<Tab>("review");
  const [search, setSearch] = useState("");
  const dates = useDateRange();
  const [selectedId, setSelectedId] = useState("");
  const [lookup, setLookup] = useState<string>();
  const [lookupError, setLookupError] = useState("");
  const selected = rows.find((row) => row.id === selectedId);
  const result = rows.find((row) => row.nationalId === lookup);
  const visible = rows.filter((row) => row.status === tab && inRange(row.date, dates.range) &&
    normalizedSearch(row.patient + " " + row.id).includes(normalizedSearch(search)));
  return <div className="accounting-work">
    <form className="loan-lookup" onSubmit={(event) => {
      event.preventDefault();
      const parsed = nationalId.safeParse(field(new FormData(event.currentTarget), "nationalId"));
      if (!parsed.success) { setLookupError("کد ملی باید دقیقاً ۱۰ رقم باشد."); return; }
      setLookupError(""); setLookup(parsed.data);
    }}>
      <div><h2>بررسی وام با کد ملی</h2></div>
      <input name="nationalId" inputMode="numeric" maxLength={10} aria-label="کد ملی بیمار" placeholder="کد ملی ۱۰ رقمی" autoComplete="off" dir="ltr" />
      <button className="solid">بررسی</button><p className="doctor-error" role="alert">{lookupError}</p>
    </form>
    <PanelTabs<Tab> tabs={(Object.keys(loanLabels) as Tab[]).map((key) => [key, <>{loanLabels[key]} <span>{faNumber(rows.filter((row) => row.status === key).length)}</span></>])}
      value={tab} setValue={setTab} className="loan-tabs" label="وضعیت درخواست" solid={false} />
    <form className="loan-filters" onSubmit={(event) => event.preventDefault()} onReset={() => { setSearch(""); dates.setRange(emptyRange); }}>
      <label>جست‌وجوی درخواست<input type="search" placeholder="نام بیمار یا شناسه درخواست" value={search}
        onChange={(event) => setSearch(event.target.value)} /></label>
      <DateFilters range={dates.range} setRange={dates.setRange} fromLabel="از تاریخ درخواست" toLabel="تا تاریخ درخواست" />
      <button type="reset">پاک‌کردن فیلترها</button>
    </form>
    {dates.invalid ? <p className="doctor-error" role="alert">تاریخ پایان باید برابر یا بعد از تاریخ شروع باشد.</p> :
      visible.length ? <PanelTable headings={["نام بیمار", "شناسه درخواست", "تاریخ درخواست", "مبلغ درخواستی (تومان)", "وضعیت", "عملیات"]}
        rows={visible.map((row) => [row.patient, <bdi key="id">{faText(row.id)}</bdi>, dateNumeric(row.date), row.amount ? faNumber(row.amount) : "—",
          <span key="status" className={"loan-chip " + row.status}>{labelFor(row.status)}</span>,
          <div key="open" className="accounting-account-actions"><button type="button" onClick={() => setSelectedId(row.id)}>جزئیات</button>
            {row.status === "approved" && <button className="solid" type="button" onClick={() => setSelectedId(row.id)}>ثبت واریز</button>}</div>])}
        /> : <p className="office-empty">درخواستی مطابق فیلترها پیدا نشد.</p>}
    {lookup && <PanelDialog title="نتیجه بررسی کد ملی" onClose={() => setLookup(undefined)}>
      <PanelFacts items={[["کد ملی", <bdi key="national">{faText(lookup.slice(0, 3))}••••{faText(lookup.slice(-3))}</bdi>],
        ["وضعیت استعلام", result ? "درخواست یافت شد" : "درخواستی یافت نشد"],
        ...(result ? [["نام بیمار", result.patient], ["شناسه درخواست", faText(result.id)], ["وضعیت درخواست", labelFor(result.status)]] as const : [])]} />
      {result && <button type="button" onClick={() => { setLookup(undefined); setSelectedId(result.id); }}>مشاهده درخواست</button>}
    </PanelDialog>}
    {selected && <LoanDetails key={selected.id} row={selected} submit={submit}
      onSaved={(status) => { setSelectedId(""); setTab(status); }} onClose={() => setSelectedId("")} />}
  </div>;
}

function LoanDetails({ row, submit, onSaved, onClose }: {
  row: LoanRecord; submit: SubmitAction<AccountingActionFor<"loanDecide">>; onSaved: (status: Tab) => void; onClose: () => void;
}) {
  const form = usePanelForm(submit);
  return <PanelDialog title={row.status === "deposited" ? "جزئیات واریز" : "جزئیات درخواست"} onClose={onClose}>
    <PanelFacts items={[
      ["نام بیمار", row.patient], ["وضعیت", <span key="status" className={"loan-chip " + row.status}>{labelFor(row.status)}</span>],
      ["شناسه درخواست", <bdi key="id">{faText(row.id)}</bdi>], ["تاریخ درخواست", dateNumeric(row.date)], ["مبلغ درخواستی", row.amount ? money(row.amount) : "—"],
      ...(row.approved ? [["مبلغ مصوب", money(row.approved)]] as const : []),
      ...(row.status === "deposited" ? [["مبلغ واریزشده", money(row.deposited ?? 0)], ["تاریخ واریز", dateNumeric(row.depositDate)],
        ["مرجع بانکی", row.reference], ["پرونده بیمار", row.record]] as const : []),
    ]} />
    {(row.status === "review" || row.status === "approved") && <form onSubmit={async (event) => {
      event.preventDefault();
      const trigger = (event.nativeEvent as SubmitEvent).submitter;
      const status = trigger instanceof HTMLButtonElement ? trigger.value : "";
      const data = new FormData(event.currentTarget);
      const amount = parseAmount(field(data, "amount"));
      const parsed = loanDecideAction.safeParse({
        action: "loanDecide", id: row.dbId, status, amount: amount || undefined,
        date: field(data, "depositDate") || undefined, reference: toAsciiDigits(field(data, "reference")) || undefined,
        record: field(data, "record") || undefined,
      });
      if (!parsed.success || (status === "deposited" && (!amount || amount > (row.approved ?? 0)))) {
        form.setError("مبلغ و تاریخ و مرجع پرداخت را بررسی کنید."); return;
      }
      if (await form.run(parsed.data)) onSaved(parsed.data.status);
    }}>
      <label>{row.status === "review" ? "مبلغ مصوب (تومان)" : "مبلغ واقعی واریز (تومان)"}
        <PanelMoneyInput name="amount" initial={row.status === "review" ? row.amount : row.approved} /></label>
      {row.status === "approved" && <>
        <PersianDateField name="depositDate" label="تاریخ واریز" defaultValue={tehranDay()} optional={false} />
        <label>مرجع بانکی<input name="reference" required maxLength={80} /></label>
        <label>شماره پرونده بیمار (اختیاری)<input name="record" maxLength={80} /></label><p>مقصد واریز: حساب کلینیک</p>
      </>}
      <p className="doctor-error" role="alert">{form.error}</p>
      <footer>{row.status === "review" && <button name="decision" value="rejected" disabled={form.pending}>رد درخواست</button>}
        <button className="solid" name="decision" value={row.status === "review" ? "approved" : "deposited"} disabled={form.pending}>
          {row.status === "review" ? "تأیید درخواست" : "ثبت واریز"}</button></footer>
    </form>}
  </PanelDialog>;
}
