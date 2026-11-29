"use client";

// Booking form submission and reset are local interaction state.
import type { DoctorOption } from "@/modules/panels/types/records";
import type { ActionFor } from "@/modules/panels/types/actions";
import { field } from "@/core/i18n/numbers";
import { AppointmentTime } from "./AppointmentTime";
import { PersianDateField } from "./PersianDateField";
import { usePanelForm, type SubmitAction } from "./use-panel-form";

export function arrivalTime(form: FormData) {
  const hour = field(form, "arrivalHour");
  return hour ? hour + ":" + (field(form, "arrivalMinute") || "00") : "";
}

export function AppointmentForm({ date, submit, onSaved, doctors, direct, voiceId, types, defaultDoctor, onCancel }: {
  date?: string; submit: SubmitAction<ActionFor<"book">>; onSaved: (date: string) => void;
  doctors?: DoctorOption[]; direct?: boolean; voiceId?: string; types?: readonly string[];
  defaultDoctor?: string; onCancel?: () => void;
}) {
  const form = usePanelForm(submit);
  const inline = Boolean(voiceId);
  return <form className={inline ? "office-card" : undefined} onSubmit={async (event) => {
    event.preventDefault();
    const element = event.currentTarget;
    const data = new FormData(element);
    const day = field(data, "date");
    if (!day) { form.setError("روز پیشنهادی را انتخاب کنید."); return; }
    const saved = await form.run({
      action: "book", name: field(data, "name"), type: field(data, "type"),
      phone: field(data, "phone"), date: day, time: direct ? arrivalTime(data) : undefined,
      doctorId: field(data, "doctor") || undefined, voiceId,
    });
    if (saved) { if (inline) element.reset(); onSaved(day); }
  }}>
    {inline && <h4>رزرو نوبت جراحی</h4>}
    {direct && <DoctorSelect doctors={doctors ?? []} selected={defaultDoctor} />}
    <label>{inline || direct ? "نام بیمار" : "نام و نام خانوادگی بیمار"}<input name="name" required maxLength={90}
      placeholder={inline ? "نام و نام خانوادگی بیمار" : undefined} /></label>
    <label>{inline || direct ? "شماره همراه" : "شماره تماس"}<input name="phone" required
      type={inline ? "tel" : "text"} dir={inline ? "ltr" : undefined} inputMode="tel" maxLength={15}
      placeholder={inline ? "۰۹۱۲۳۴۵۶۷۸۹" : undefined} /></label>
    {!direct && doctors && <DoctorSelect doctors={doctors} selected={defaultDoctor} />}
    <label>نوع جراحی{types
      ? <select name="type" required><option value="">انتخاب نوع جراحی</option>{types.map((type) =>
        <option key={type}>{type}</option>)}</select>
      : <input name="type" required={direct || Boolean(doctors)} maxLength={80} />}</label>
    <PersianDateField name="date" label="روز پیشنهادی" defaultValue={date} optional={false} />
    {direct && <AppointmentTime />}
    <p role="alert" className={inline ? "office-message" : "doctor-error"}>{form.error}</p>
    {direct ? <footer><button type="button" onClick={onCancel}>انصراف</button>
      <button disabled={form.pending} className="solid">ثبت نوبت</button></footer>
      : <button disabled={form.pending} className={inline ? "solid office-submit" : "solid"}>
        {inline ? "ثبت و ارسال به پذیرش" : "ارسال برای پذیرش"}</button>}
  </form>;
}

function DoctorSelect({ doctors, selected }: { doctors: DoctorOption[]; selected?: string }) {
  return <label>پزشک<select name="doctor" required defaultValue={selected ?? ""}>
    <option value="">انتخاب پزشک</option>
    {doctors.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
  </select></label>;
}
