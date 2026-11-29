"use client";

// Upload selection and the review request dialog keep their state local.
import { useEffect, useState } from "react";
import { dateLong, tehranDay } from "@/core/i18n/civil-date";
import { field } from "@/core/i18n/numbers";
import { PanelTable } from "@/components/panel/PanelTable";
import { PanelDialog } from "@/components/panel/PanelDialog";
import { usePanelForm, type SubmitAction } from "@/components/panel/use-panel-form";
import type { ReferralRecord } from "@/modules/panels/types/records";
import type { PatientActionFor } from "../types";
import { referralAttachment } from "../schemas/attachment";
import { visitLabel } from "../lib/presentation";

export function PatientAppointments({ rows, patient, submit }: {
  rows: ReferralRecord[]; patient: string; submit: SubmitAction<PatientActionFor<"referral">>;
}) {
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState("");
  return <>
    <section className="patient-card appointment-content">
      <div className="appointment-toolbar"><h2>نوبت‌های من</h2>
        <button type="button" className="solid" onClick={() => setOpen(true)}>ثبت نوبت جدید</button></div>
      <p>{patient}</p>
      {rows.length ? <PanelTable tableClassName="doctor-table appointment-table"
        headings={["کد پیگیری", "تاریخ ثبت", "وضعیت", "زمان مراجعه"]}
        rows={rows.map((row) => [<bdi key="id">{row.id}</bdi>, dateLong(tehranDay(new Date(row.createdAt))),
          <span key="status" className={"appointment-status " + (row.appointment ? "confirmed" : "waiting")}>
            {row.appointment ? "نوبت تعیین شد" : "در انتظار بررسی"}</span>, visitLabel(row.appointment)])} />
        : <p className="office-empty">هنوز نوبتی ثبت نکرده‌اید.</p>}
      <p className="appointment-feedback" role="status">{notice}</p>
    </section>
    {open && <ReferralUpload submit={submit} close={() => setOpen(false)} saved={() => {
      setOpen(false); setNotice("درخواست ثبت شد و در انتظار بررسی پذیرش است.");
    }} />}
  </>;
}

function ReferralUpload({ submit, close, saved }: { submit: SubmitAction<PatientActionFor<"referral">>; close: () => void; saved: () => void }) {
  const form = usePanelForm(submit);
  const [file, setFile] = useState<File>();
  const [url, setUrl] = useState("");
  const [input, setInput] = useState(0);
  useEffect(() => {
    if (!file) { setUrl(""); return; }
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);
  return <PanelDialog title="ثبت نوبت جدید" onClose={close} className="appointment-dialog">
    <form className="patient-request-form" onSubmit={async (event) => {
      event.preventDefault();
      const validated = referralAttachment.safeParse(file);
      if (!validated.success) { form.setError("عکس برگهٔ پزشک را انتخاب کنید."); return; }
      if (await form.run({ action: "referral", description: field(new FormData(event.currentTarget), "note") }, validated.data)) saved();
    }}>
      <div className="referral-picker">
        <input id="appointment-referral" key={input} name="referral" type="file" accept="image/jpeg,image/png,image/webp"
          aria-describedby="referral-help" required onChange={(event) => {
            const selected = event.target.files?.[0];
            const parsed = referralAttachment.safeParse(selected);
            setFile(parsed.success ? parsed.data : undefined);
            form.setError(parsed.success ? "" : "عکس برگه را با فرمت JPG، PNG یا WebP و حداکثر حجم ۱ مگابایت انتخاب کنید.");
          }} />
        <label htmlFor="appointment-referral"><span className="referral-icon" aria-hidden="true">↑</span>
          <strong>عکس برگهٔ پزشک</strong><span className="referral-pick-action">انتخاب عکس</span></label>
        <p id="referral-help">JPG، PNG یا WebP تا ۱ مگابایت</p>
        {file && url && <div className="referral-selection">
          <img src={url} alt="پیش‌نمایش برگهٔ پزشک" onError={() => { setFile(undefined); setInput(input + 1); form.setError("این فایل تصویر معتبری نیست."); }} />
          <bdi>{file.name}</bdi><button type="button" onClick={() => { setFile(undefined); setInput(input + 1); }}>حذف عکس</button>
        </div>}
      </div>
      <label>توضیحات برای پذیرش (اختیاری)<textarea name="note" maxLength={400} rows={2}
        placeholder="اگر نکته‌ای برای پذیرش دارید، اینجا بنویسید." /></label>
      <p>پذیرش برگه را بررسی می‌کند و روز و ساعت مراجعه در جدول نمایش داده می‌شود.</p>
      <p className="doctor-error" role="alert">{form.error}</p>
      <button className="solid" type="submit" disabled={form.pending}>ارسال برای بررسی</button>
    </form>
  </PanelDialog>;
}
