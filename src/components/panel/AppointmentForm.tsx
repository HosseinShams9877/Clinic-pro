"use client";

// Booking form submission and reset are local interaction state.
import { useState } from "react";
import type { DoctorOption } from "@/modules/panels/types/records";
import type { ActionFor } from "@/modules/panels/types/actions";
import { defaultSurgeryTypes } from "@/modules/panels/content/default-surgery-types";
import { field } from "@/core/i18n/numbers";
import { AppointmentTime } from "./AppointmentTime";
import { PersianDateField } from "./PersianDateField";
import { SurgeryTypeSelect } from "./SurgeryTypeSelect";
import { usePanelForm, type SubmitAction } from "./use-panel-form";

export function arrivalTime(form: FormData) {
  const hour = field(form, "arrivalHour");
  return hour ? hour + ":" + (field(form, "arrivalMinute") || "00") : "";
}

export function AppointmentForm({ date, submit, onSaved, doctors, direct, voiceId, types, onCancel }: {
  date?: string; submit: SubmitAction<ActionFor<"book">>; onSaved: (date: string) => void;
  doctors?: DoctorOption[]; direct?: boolean; voiceId?: string; types?: readonly string[];
  onCancel?: () => void;
}) {
  const form = usePanelForm(submit);
  const inline = Boolean(voiceId);
  const [doctorId, setDoctorId] = useState(!direct && doctors?.length === 1 ? doctors[0]?.id ?? "" : "");
  const [reset, setReset] = useState(0);
  const catalog = doctors?.find((doctor) => doctor.id === doctorId)?.types ?? [];
  const options = direct || catalog.length ? catalog : types ?? defaultSurgeryTypes;
  const requiresType = inline || direct || doctors !== undefined;
  const placeholder = direct && !doctorId ? "ابتدا پزشک را انتخاب کنید"
    : direct && !options.length ? "نوع جراحی برای این پزشک ثبت نشده است" : "جست‌وجو و انتخاب نوع جراحی";
  return <form className={inline ? "office-card" : undefined} onSubmit={async (event) => {
    event.preventDefault();
    const element = event.currentTarget;
    const data = new FormData(element);
    const day = field(data, "date");
    const type = field(data, "type");
    if (!day) { form.setError("روز پیشنهادی را انتخاب کنید."); return; }
    if (!type && (requiresType || field(data, "typeSearch"))) {
      form.setError("نوع جراحی را از فهرست انتخاب کنید."); return;
    }
    const saved = await form.run({
      action: "book", name: field(data, "name"), type,
      phone: field(data, "phone"), date: day, time: direct ? arrivalTime(data) : undefined,
      doctorId: field(data, "doctor") || undefined, voiceId,
    });
    if (saved) {
      if (inline) { element.reset(); setReset((previous) => previous + 1); }
      onSaved(day);
    }
  }}>
    {inline && <h4>رزرو نوبت جراحی</h4>}
    {direct && <DoctorSelect doctors={doctors ?? []} selected={doctorId} onChange={setDoctorId} />}
    <label>{inline || direct ? "نام بیمار" : "نام و نام خانوادگی بیمار"}<input name="name" required maxLength={90}
      placeholder={inline ? "نام و نام خانوادگی بیمار" : undefined} /></label>
    <label>{inline || direct ? "شماره همراه" : "شماره تماس"}<input name="phone" required
      type={inline ? "tel" : "text"} dir={inline ? "ltr" : undefined} inputMode="tel" maxLength={15}
      placeholder={inline ? "۰۹۱۲۳۴۵۶۷۸۹" : undefined} /></label>
    {!direct && doctors && <DoctorSelect doctors={doctors} selected={doctorId} onChange={setDoctorId} />}
    <SurgeryTypeSelect key={doctorId + "/" + reset} options={options} required={requiresType}
      disabled={Boolean(direct && (!doctorId || !options.length))} placeholder={placeholder} />
    <PersianDateField name="date" label="روز پیشنهادی" defaultValue={date} optional={false} />
    {direct && <AppointmentTime />}
    <p role="alert" className={inline ? "office-message" : "doctor-error"}>{form.error}</p>
    {direct ? <footer><button type="button" onClick={onCancel}>انصراف</button>
      <button disabled={form.pending || !options.length} className="solid">ثبت نوبت</button></footer>
      : <button disabled={form.pending || doctors?.length === 0} className={inline ? "solid office-submit" : "solid"}>
        {inline ? "ثبت و ارسال به پذیرش" : "ارسال برای پذیرش"}</button>}
  </form>;
}

function DoctorSelect({ doctors, selected, onChange }: {
  doctors: DoctorOption[]; selected: string; onChange: (id: string) => void;
}) {
  return <label>پزشک<select name="doctor" required value={selected} onChange={(event) => onChange(event.target.value)}>
    <option value="">{doctors.length ? "انتخاب پزشک" : "پزشکی در دسترس نیست"}</option>
    {doctors.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
  </select></label>;
}
