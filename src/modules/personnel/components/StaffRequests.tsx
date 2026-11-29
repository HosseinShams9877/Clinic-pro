"use client";

// The request filters, popup, and submission form manage only local UI state.
import { useState } from "react";
import { dateNumeric } from "@/core/i18n/civil-date";
import { faText, field, parseAmount } from "@/core/i18n/numbers";
import { DateFilters, emptyRange, inRange, useDateRange } from "@/components/panel/PanelFilters";
import { PanelDialog } from "@/components/panel/PanelDialog";
import { PanelFacts } from "@/components/panel/PanelFacts";
import { PanelTable } from "@/components/panel/PanelTable";
import { PanelMoneyInput } from "@/components/panel/PanelMoneyInput";
import { PersianDateField } from "@/components/panel/PersianDateField";
import { usePanelForm, type SubmitAction } from "@/components/panel/use-panel-form";
import type { PersonnelActionFor } from "../types";
import type { PersonnelPanelData } from "../types";
import { requestStatuses, requestTypes } from "../constants/personnel";
import { financialRequest, requestSummary } from "../lib/personnel";
import { staffRequestAction } from "../schemas/actions";

export function StaffRequests({ rows }: { rows: PersonnelPanelData["requests"] }) {
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const { range, setRange, invalid } = useDateRange();
  const [selected, setSelected] = useState<PersonnelPanelData["requests"][number]>();
  const visible = rows.filter((row) => (!type || row.type === type) && (!status || row.status === status) && inRange(row.date, range));
  const chip = (row: (typeof rows)[number]) => <span className={"office-status " + row.status}>{requestStatuses[row.status]}</span>;
  const open = (row: (typeof rows)[number]) => <button type="button" onClick={() => setSelected(row)}>مشاهده</button>;
  return <section className="office-board">
    <form className="loan-filters staff-request-filters" onSubmit={(event) => event.preventDefault()}
      onReset={() => { setType(""); setStatus(""); setRange(emptyRange); }}>
      <label>نوع درخواست<select value={type} onChange={(event) => setType(event.target.value)}>
        <option value="">همه نوع‌ها</option>{requestTypes.map((value) => <option key={value}>{value}</option>)}
      </select></label>
      <label>وضعیت<select value={status} onChange={(event) => setStatus(event.target.value)}>
        <option value="">همه وضعیت‌ها</option>{Object.entries(requestStatuses).map(([key, value]) => <option key={key} value={key}>{value}</option>)}
      </select></label>
      <DateFilters range={range} setRange={setRange} fromLabel="از تاریخ ثبت" toLabel="تا تاریخ ثبت" />
      <button type="reset">پاک‌کردن فیلترها</button>
    </form>
    <div aria-live="polite">{invalid ? <p className="doctor-error" role="alert">تاریخ پایان باید برابر یا بعد از تاریخ شروع باشد.</p>
      : visible.length ? <>
        <PanelTable className="patient-lab-table" headings={["کد پیگیری", "نوع درخواست", "تاریخ ثبت", "خلاصه درخواست", "وضعیت", "جزئیات"]}
          rows={visible.map((row) => [<bdi key="id">{faText(row.id)}</bdi>, row.type, dateNumeric(row.date), requestSummary(row), chip(row), open(row)])} />
        <div className="patient-lab-cards">{visible.map((row) => <article className="staff-request-card" key={row.id}>
          <header><bdi>{faText(row.id)}</bdi>{chip(row)}</header><h2>{row.type}</h2>
          <p>{dateNumeric(row.date)} · {requestSummary(row)}</p>{open(row)}
        </article>)}</div>
      </> : <p className="office-empty">درخواستی مطابق فیلترها پیدا نشد.</p>}</div>
    {selected && <PanelDialog title="جزئیات درخواست" className="staff-dialog" onClose={() => setSelected(undefined)}>
      <h3>{selected.type}</h3><PanelFacts items={[["کد پیگیری", faText(selected.id)], ["تاریخ ثبت", dateNumeric(selected.date)],
        ["خلاصه درخواست", requestSummary(selected)], ["وضعیت", chip(selected)], ...(selected.note ? [["توضیحات", selected.note]] as const : [])]} />
      <section className="office-board"><h3>پاسخ مسئول بررسی</h3><p>{selected.response || "هنوز پاسخی ثبت نشده است."}</p></section>
    </PanelDialog>}
  </section>;
}

export function StaffRequestDialog({ initialType, submit, fixed = false, close, saved }: {
  initialType: PersonnelActionFor<"staffRequest">["type"]; submit: SubmitAction<PersonnelActionFor<"staffRequest">>;
  fixed?: boolean; close: () => void; saved: () => void;
}) {
  const [type, setType] = useState(initialType);
  const form = usePanelForm(submit);
  const financial = financialRequest(type);
  const correction = type === "اصلاح اطلاعات";
  const title = fixed ? "درخواست " + type : "درخواست جدید";
  return <PanelDialog title={title} className="staff-dialog" onClose={close}>
    <form onSubmit={async (event) => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const parsed = staffRequestAction.safeParse({
        action: "staffRequest", type, from: field(data, "from") || undefined, to: field(data, "to") || undefined,
        amount: financial ? parseAmount(field(data, "amount")) : undefined, note: field(data, "note"),
        field: field(data, "field") || undefined,
      });
      if (!parsed.success) { form.setError("اطلاعات درخواست را بررسی کنید."); return; }
      if (await form.run(parsed.data)) saved();
    }}>
      {!fixed && <label>نوع درخواست<select value={type} onChange={(event) => {
        const value = requestTypes.find((option) => option === event.target.value);
        if (value) { setType(value); form.setError(""); }
      }}>{requestTypes.map((value) => <option key={value}>{value}</option>)}</select></label>}
      {!financial && !correction && <div className="staff-request-dates" key={type}>
        <PersianDateField name="from" label="از تاریخ" optional={false} />
        <PersianDateField name="to" label="تا تاریخ" optional={type === "جابه‌جایی شیفت"} />
      </div>}
      {financial && <label>مبلغ درخواستی (تومان)<PanelMoneyInput name="amount" maxLength={22} required /></label>}
      {correction && (fixed ? <label>اطلاعات نیازمند اصلاح<select name="field">
        {["نام و نام خانوادگی", "کد پرسنلی", "کد ملی", "شماره همراه"].map((value) => <option key={value}>{value}</option>)}
      </select></label> : <label>اطلاعات نیازمند اصلاح<input name="field" maxLength={80} required /></label>)}
      <label>{correction ? "توضیح اصلاح" : "توضیحات (اختیاری)"}<textarea name="note" rows={3} maxLength={400} required={correction}
        placeholder={correction ? undefined : "در صورت نیاز توضیحات خود را وارد کنید."} /></label>
      <p className="doctor-error" role="alert">{form.error}</p>
      <footer><button className="solid" disabled={form.pending}>ارسال درخواست</button></footer>
      <small>پس از ارسال: در انتظار بررسی</small>
    </form>
  </PanelDialog>;
}
