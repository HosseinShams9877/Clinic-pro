"use client";

// Week navigation, filtering, and appointment dialogs are interactive.
import { useState } from "react";
import { dateShort, dateWeekday, shiftDays, tehranDay, weekDifference, weekdays, weekStart } from "@/core/i18n/civil-date";
import { faText, field } from "@/core/i18n/numbers";
import type { DoctorOption, SurgeryRecord } from "@/modules/panels/types/records";
import type { ActionFor } from "@/modules/panels/types/actions";
import { AppointmentForm, arrivalTime } from "./AppointmentForm";
import { AppointmentTime } from "./AppointmentTime";
import { PanelDialog } from "./PanelDialog";
import { PanelFacts } from "./PanelFacts";
import { PanelTable } from "./PanelTable";
import { PanelToast, usePanelToast } from "./PanelToast";
import { PersianDateField } from "./PersianDateField";
import { usePanelForm, type SubmitAction } from "./use-panel-form";

export const surgeryStatuses: Record<string, string> = {
  waiting: "در انتظار پذیرش", confirmed: "تأییدشده", rejected: "ردشده", completed: "انجام‌شده",
};

const origins: Record<string, string> = {
  doctor: "ارسال از پنل پزشک", office: "ارسال از پنل منشی", reception: "ثبت مستقیم پذیرش",
};

type Decision = "confirmed" | "rejected" | "completed";
type Selection = { kind: "book"; date: string } | { kind: "details" | Decision; id: string };

export function SurgeryCalendar({ rows, submitBook, submitDecision, doctors, types, mode = "doctor", appointments = false, quick }: {
  rows: SurgeryRecord[]; submitBook: SubmitAction<ActionFor<"book">>; submitDecision?: SubmitAction<ActionFor<"decide">>;
  doctors?: DoctorOption[]; types?: readonly string[]; mode?: "doctor" | "secretary" | "reception"; appointments?: boolean;
  quick?: { date: string; onClose: () => void };
}) {
  const [week, setWeek] = useState(0);
  const [view, setView] = useState<"week" | "list">("week");
  const [doctor, setDoctor] = useState("");
  const [selection, setSelection] = useState<Selection>();
  const [notice, setNotice] = useState("");
  const today = tehranDay();
  const start = weekStart(today);
  const first = shiftDays(start, week * 7);
  const visible = rows.filter((row) => (!doctor || row.doctorId === doctor) &&
    row.date >= first && row.date <= shiftDays(first, 6) && (mode !== "doctor" || row.status !== "completed"));
  const active = quick ? { kind: "book" as const, date: quick.date } : selection;
  const row = active && "id" in active ? rows.find((entry) => entry.id === active.id) : undefined;
  const reception = mode === "reception";
  const toast = usePanelToast();
  const close = () => { setSelection(undefined); quick?.onClose(); };
  const set = (kind: "details" | Decision, id: string) => setSelection({ kind, id });

  return <>
    {appointments && reception && <div className="reception-toolbar">
      <label>پزشک <select value={doctor} onChange={(event) => setDoctor(event.target.value)}>
        <option value="">همه پزشکان</option>{doctors?.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
      </select></label>
      <div className="office-voice-tabs" role="group" aria-label="نوع نمایش">
        <button type="button" aria-pressed={view === "week"} className={view === "week" ? "solid" : undefined} onClick={() => setView("week")}>جدول هفتگی</button>
        <button type="button" aria-pressed={view === "list"} className={view === "list" ? "solid" : undefined} onClick={() => setView("list")}>نمای لیستی</button>
      </div>
    </div>}
    {view === "week" && <div className="doctor-week-wrap" tabIndex={0} role="region" aria-label="تقویم جراحی">
      <div id="doctor-week">{weekdays.map((label, index) => {
        const date = shiftDays(first, index);
        const dayRows = visible.filter((entry) => entry.date === date);
        return <section key={date} className={"doctor-day" + (date === today ? " is-today" : "")}>
          <header><strong>{label}</strong><span>{dateShort(date)}{date === today && " · امروز"}</span>
            {(!reception || appointments) && <button type="button" onClick={() => setSelection({ kind: "book", date })}>＋ ثبت نوبت</button>}
          </header>
          <div className="doctor-slots">{dayRows.length ? dayRows.map((entry) => <AppointmentCard key={entry.id}
            entry={entry} reception={reception} onSelect={(kind) => set(kind, entry.id)} />) : <p>بدون نوبت</p>}</div>
        </section>;
      })}</div>
    </div>}
    {view === "list" && (visible.length
      ? <PanelTable className="reception-list" headings={["بیمار", "پزشک", "نوع جراحی", "روز جراحی", "ساعت حضور", "وضعیت", "عملیات"]}
        rows={visible.toSorted((a, b) => a.date.localeCompare(b.date)).map((entry) => [
          entry.name, entry.doctor, entry.type, dateWeekday(entry.date), faText(entry.time || "—"), surgeryStatuses[entry.status],
          <button key="details" type="button" onClick={() => set("details", entry.id)}>جزئیات</button>,
        ])} /> : <p className="office-empty">نوبتی در این هفته برای فیلتر انتخاب‌شده وجود ندارد.</p>)}
    <div className="doctor-week-controls" aria-label="جابه‌جایی هفته">
      <button type="button" onClick={() => setWeek(week - 1)}>هفته قبل</button>
      <button type="button" className={reception && week === 0 ? "solid" : undefined} onClick={() => setWeek(0)}>هفته جاری</button>
      <button type="button" onClick={() => setWeek(week + 1)}>هفته بعد</button>
    </div>
    {mode === "doctor" ? <PanelToast message={toast.notice} />
      : <p className="doctor-error reception-message" role="status">{notice}</p>}
    {active?.kind === "book" && <PanelDialog title={reception ? "ثبت نوبت جدید" : "ثبت نوبت جراحی"} onClose={close} plain={!reception}>
      <AppointmentForm date={active.date} submit={submitBook} doctors={doctors} types={types} direct={reception}
        onCancel={close} onSaved={(date) => {
          setWeek(weekDifference(start, date));
          if (mode === "doctor") toast.show("نوبت در انتظار تأیید پذیرش ثبت شد.");
          else setNotice(reception ? "نوبت ثبت شد." : "نوبت در انتظار تأیید پذیرش ثبت شد.");
          close();
        }} />
    </PanelDialog>}
    {active?.kind === "details" && row && <PanelDialog title="جزئیات نوبت" onClose={close} plain={!reception}>
      <PanelFacts simple={!reception} items={[
        ["کد نوبت", <bdi key="code">{row.code}</bdi>], ["بیمار", row.name], ["روز جراحی", dateShort(row.date)], ["نوع جراحی", row.type || "—"],
        ...(mode !== "doctor" ? [["پزشک", row.doctor] as const] : []),
        ["ساعت حضور", row.time ? faText(row.time) : "تعیین نشده"], ["وضعیت", surgeryStatuses[row.status]],
        ...(reception ? [["مبدأ درخواست", origins[row.source]] as const] : []),
        ...(row.reason ? [["دلیل رد", row.reason] as const] : []),
      ]} />
      {reception && row.status === "waiting" && <DecisionButtons onSelect={(kind) => set(kind, row.id)} />}
      {reception && row.status === "confirmed" && row.date <= today &&
        <button type="button" onClick={() => set("completed", row.id)}>ثبت انجام جراحی</button>}
    </PanelDialog>}
    {active && active.kind !== "book" && active.kind !== "details" && row && submitDecision &&
      <DecisionDialog key={active.kind} row={row} decision={active.kind} submit={submitDecision} close={close} saved={(date) => {
        if (date) setWeek(weekDifference(start, date));
        setNotice(active.kind === "rejected" ? "رد نوبت و دلیل آن ثبت شد." :
          active.kind === "confirmed" ? "نوبت تأیید شد." : "انجام جراحی ثبت شد و برای حسابداری در دسترس است.");
        close();
      }} />}
  </>;
}

function AppointmentCard({ entry, reception, onSelect }: {
  entry: SurgeryRecord; reception: boolean; onSelect: (kind: "details" | Decision) => void;
}) {
  const status = surgeryStatuses[entry.status];
  return <article className={"doctor-slot " + entry.status}>
    {reception && <b>{status}</b>}
    <strong>{entry.name}</strong>
    {(entry.type || reception) && <small>{entry.type || "جراحی"}</small>}
    {reception && <><small>{entry.doctor}</small><small className="reception-source">{origins[entry.source]}</small></>}
    {entry.time && <small>ساعت حضور {faText(entry.time)}</small>}
    {!reception && <b>{entry.status === "waiting" ? "در انتظار تأیید پذیرش" : status}</b>}
    <button type="button" onClick={() => onSelect("details")}>جزئیات</button>
    {reception && entry.status === "waiting" && <DecisionButtons onSelect={onSelect} />}
    {reception && entry.status === "rejected" && <button type="button" onClick={() => onSelect("details")}>مشاهده دلیل</button>}
  </article>;
}

function DecisionButtons({ onSelect }: { onSelect: (kind: Decision) => void }) {
  return <div className="reception-actions">
    <button type="button" onClick={() => onSelect("confirmed")}>تأیید</button>
    <button type="button" onClick={() => onSelect("rejected")}>رد</button>
  </div>;
}

function DecisionDialog({ row, decision, submit, close, saved }: {
  row: SurgeryRecord; decision: Decision; submit: SubmitAction<ActionFor<"decide">>; close: () => void;
  saved: (date: string) => void;
}) {
  const form = usePanelForm(submit);
  const title = { confirmed: "تأیید نوبت", rejected: "رد نوبت", completed: "ثبت انجام جراحی" }[decision];
  return <PanelDialog title={title} onClose={close}>
    <PanelFacts items={[["نام بیمار", row.name], ["تاریخ جراحی", dateWeekday(row.date)], ["نوع جراحی", row.type || "—"], ["مبدأ درخواست", origins[row.source]]]} />
    <form onSubmit={async (event) => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const date = field(data, "date");
      if (await form.run({ action: "decide", id: row.id, status: decision,
        date: date || undefined, reason: field(data, "reason") || undefined, time: arrivalTime(data) })) saved(date);
    }}>
      {decision === "rejected"
        ? <label>دلیل رد نوبت <textarea name="reason" required maxLength={400} rows={3}
          placeholder="مثلاً ظرفیت اتاق عمل در این روز تکمیل است" /></label>
        : <PersianDateField name="date" label={decision === "completed" ? "تاریخ واقعی جراحی" : "تاریخ جراحی"}
          defaultValue={row.date} optional={false} />}
      {decision === "confirmed" && <AppointmentTime />}
      <p className="doctor-error" role="alert">{form.error}</p>
      <footer><button type="button" onClick={close}>انصراف</button>
        <button className={decision === "rejected" ? "reception-danger" : "solid"} disabled={form.pending}>
          {decision === "rejected" ? "ثبت رد نوبت" : title}</button>
      </footer>
    </form>
  </PanelDialog>;
}
