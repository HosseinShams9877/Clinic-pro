"use client";

// Selection, draft amounts, and confirmation belong to the review form.
import { useState } from "react";
import { dateNumeric } from "@/core/i18n/civil-date";
import { faNumber, money, normalizedSearch, parseAmount } from "@/core/i18n/numbers";
import { PanelDialog } from "@/components/panel/PanelDialog";
import { PanelFacts } from "@/components/panel/PanelFacts";
import { PanelMoneyInput } from "@/components/panel/PanelMoneyInput";
import { PanelTable } from "@/components/panel/PanelTable";
import { usePanelForm, type SubmitAction } from "@/components/panel/use-panel-form";
import type { AccountingActionFor } from "../types";
import type { AccountingPanelData } from "../types";
import { shareAction } from "../schemas/actions";
import { paymentsFromDrafts, pendingSurgeries, totalPayments, type PaymentDraft } from "../lib/ledger";
import { PaymentSchedule } from "./PaymentSchedule";

export function AccountReview({ data, search, submit }: {
  data: AccountingPanelData; search: string; submit: SubmitAction<AccountingActionFor<"share">>;
}) {
  const pending = pendingSurgeries(data.surgeries, data.shares);
  const names = [...new Set(pending.map((row) => row.doctor))].filter((name) => normalizedSearch(name).includes(normalizedSearch(search)));
  const [doctor, setDoctor] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [mode, setMode] = useState<"total" | "each">("total");
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [totalInput, setTotalInput] = useState("");
  const [terms, setTerms] = useState<PaymentDraft[]>([]);
  const [preview, setPreview] = useState<AccountingActionFor<"share">>();
  const [notice, setNotice] = useState("");
  const form = usePanelForm(submit);
  const rows = pending.filter((row) => row.doctor === doctor);
  const selection = rows.filter((row) => selected.includes(row.id));
  const total = mode === "total" ? parseAmount(totalInput) : selection.reduce((sum, row) => sum + parseAmount(amounts[row.id] || ""), 0);
  const reset = () => { setSelected([]); setAmounts({}); setTotalInput(""); setTerms([]); form.setError(""); };
  return <>
    <p className="accounting-message" role="status">{notice}</p>
    <div className="accounting-cards">
      {names.length ? names.map((name) => <button key={name} type="button" aria-pressed={doctor === name} onClick={() => {
        setDoctor(name); reset();
      }}><strong>{name}</strong><span>{faNumber(pending.filter((row) => row.doctor === name).length)} عمل بررسی‌نشده</span></button>)
        : <p className="office-empty">{pending.length ? "پزشکی با این نام پیدا نشد." : "همهٔ عمل‌ها بررسی شده‌اند."}</p>}
    </div>
    <div className="accounting-work">
      {!!rows.length && <form className="accounting-form" onSubmit={(event) => {
        event.preventDefault();
        const itemAmounts = mode === "each" ? Object.fromEntries(selection.map((row) => [row.id, parseAmount(amounts[row.id] ?? "")])) : undefined;
        const payments = paymentsFromDrafts(terms);
        const parsed = shareAction.safeParse({ action: "share", surgeryIds: selection.map((row) => row.id), total, itemAmounts, payments });
        if (!parsed.success || totalPayments(payments) > total) {
          form.setError("عمل‌ها، مبلغ سهم و شرایط پرداخت را بررسی کنید."); return;
        }
        form.setError(""); setPreview(parsed.data);
      }}>
        <h2>عمل‌های بررسی‌نشده · {doctor}</h2>
        <fieldset className="accounting-modes"><legend>روش ثبت سهم</legend>
          <label><input name="share-mode" type="radio" checked={mode === "total"} onChange={() => setMode("total")} /> مبلغ کل</label>
          <label><input name="share-mode" type="radio" checked={mode === "each"} onChange={() => setMode("each")} /> سهم هر عمل جداگانه</label>
        </fieldset>
        <PanelTable headings={["انتخاب", "نام بیمار", "نوع عمل", "تاریخ واقعی جراحی", ...(mode === "each" ? ["مبلغ سهم (تومان)"] : [])]}
          rows={rows.map((row) => [
            <input key="select" type="checkbox" aria-label={"انتخاب " + row.name} checked={selected.includes(row.id)}
              onChange={(event) => setSelected(event.target.checked ? [...selected, row.id] : selected.filter((id) => id !== row.id))} />,
            row.name, row.type, dateNumeric(row.completed),
            ...(mode === "each" ? [<PanelMoneyInput key="amount" aria-label={"مبلغ سهم " + row.name}
              initial={parseAmount(amounts[row.id] || "")} disabled={!selected.includes(row.id)}
              onAmount={(value) => setAmounts({ ...amounts, [row.id]: value })} />] : []),
          ])} />
        <label className="flex items-center gap-2"><input type="checkbox" checked={selection.length === rows.length}
          onChange={(event) => setSelected(event.target.checked ? rows.map((row) => row.id) : [])} /> انتخاب همه</label>
        {mode === "total" && <label>مبلغ کل سهم (تومان)<PanelMoneyInput key={doctor} initial={parseAmount(totalInput)} onAmount={setTotalInput} /></label>}
        <p className="accounting-total"><span>مبلغ کل</span><strong>{money(total)}</strong></p>
        <PaymentSchedule key={doctor} rows={terms} setRows={setTerms} total={total} />
        <p className="doctor-error" role="alert">{preview ? "" : form.error}</p>
        <button className="solid">بازبینی و ثبت سهم</button>
      </form>}
    </div>
    {preview && <PanelDialog title="تأیید ثبت سهم" className={preview.payments.length ? "accounting-payment-dialog" : ""}
      onClose={() => setPreview(undefined)}>
      <PanelFacts items={[["پزشک", doctor], ["تعداد عمل", faNumber(preview.surgeryIds.length)], ["مبلغ کل", money(preview.total)]]} />
      <PanelTable headings={["بیمار", "نوع عمل", "تاریخ واقعی جراحی"]} rows={selection.map((row) => [row.name, row.type, dateNumeric(row.completed)])} />
      {!!preview.payments.length && <PanelTable headings={["روش", "مبلغ", "وضعیت", "تاریخ", "شماره پیگیری / چک"]}
        rows={preview.payments.map((row) => [row.method, money(row.amount), row.status === "paid" ? "پرداخت‌شده" : "برنامه‌ریزی‌شده", dateNumeric(row.date), row.reference || "—"])} />}
      <p className="doctor-error" role="alert">{form.error}</p>
      <footer><button type="button" onClick={() => setPreview(undefined)}>انصراف</button><button type="button" className="solid" disabled={form.pending}
        onClick={async () => {
          if (await form.run(preview)) { setNotice(faNumber(preview.surgeryIds.length) + " عمل و شرایط پرداخت ثبت شد."); reset(); setPreview(undefined); }
        }}>ثبت سهم و شرایط پرداخت</button></footer>
    </PanelDialog>}
  </>;
}
