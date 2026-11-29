"use client";

// Queue filters and the schedule form are local interactions. The schedule writes through a mutation.
import { useState } from "react";
import { dateLong, tehranDay } from "@/core/i18n/civil-date";
import { faText, field } from "@/core/i18n/numbers";
import { AppointmentTime } from "@/components/panel/AppointmentTime";
import { arrivalTime } from "@/components/panel/AppointmentForm";
import { PanelDialog } from "@/components/panel/PanelDialog";
import { PanelTabs } from "@/components/panel/PanelFilters";
import { PanelTable } from "@/components/panel/PanelTable";
import { PersianDateField } from "@/components/panel/PersianDateField";
import { usePanelForm, type SubmitAction } from "@/components/panel/use-panel-form";
import type { ReferralRecord } from "@/modules/panels/types/records";
import type { ReceptionActionFor } from "../types";
import { referralTabs } from "../constants/referral-tabs";
import { appointmentLabel } from "../lib/referrals";

export function ReferralQueue({ rows, submit }: {
  rows: ReferralRecord[]; submit: SubmitAction<ReceptionActionFor<"scheduleReferral">>;
}) {
  const [tab, setTab] = useState<"pending" | "archive">("pending");
  const [selection, setSelection] = useState<string>();
  const [notice, setNotice] = useState("");
  const archive = tab === "archive";
  const selected = rows.find((row) => row.id === selection);
  const visible = rows.filter((row) => Boolean(row.appointment) === archive);
  const form = usePanelForm(submit);
  return <section className="office-board patient-request-queue">
    <PanelTabs tabs={referralTabs.map(([key, title]) => [key, title + " (" + faText(rows.filter((row) =>
      Boolean(row.appointment) === (key === "archive")).length) + ")"] as const)}
      value={tab} setValue={setTab} className="appointment-toolbar" label="وضعیت درخواست‌ها" solid={false} />
    <p className="appointment-feedback" role="status">{notice}</p>
    <div className="appointment-queue-list">
      {visible.length ? <PanelTable tableClassName="doctor-table appointment-table"
        headings={["بیمار", "کد پیگیری", "تاریخ ثبت", ...(archive ? ["زمان مراجعه", "پیامک آزمایشی"] : []), "اقدام"]}
        rows={visible.map((row) => [row.patient, <bdi key="id">{row.id}</bdi>, dateLong(tehranDay(new Date(row.createdAt))),
          ...(archive ? [appointmentLabel(row.appointment), row.appointment?.sms ? "ثبت شد" : "—"] : []),
          <button key="open" type="button" onClick={() => { form.setError(""); setSelection(row.id); }}>
            {archive ? "مشاهده جزئیات" : "بررسی درخواست"}</button>])} /> :
        <p className="office-empty">{archive ? "هنوز نوبتی بایگانی نشده است." : "درخواستی در انتظار بررسی نیست."}</p>}
    </div>
    {selected && <PanelDialog className="appointment-dialog" title={selected.appointment ? "جزئیات نوبت" : "بررسی برگه پزشک"}
      onClose={() => setSelection(undefined)}>
      <p><strong>{selected.patient}</strong> · <bdi>{selected.id}</bdi></p>
      {selected.note && <p>{selected.note}</p>}
      {selected.attachment && <img className="appointment-referral" src={selected.attachment} alt="تصویر برگه پزشک" />}
      {selected.appointment ? <>
        <p>{appointmentLabel(selected.appointment)}</p>
        <p><strong>متن پیامک آزمایشی</strong><br />{selected.appointment.sms}</p>
      </> : <form className="patient-request-form" onSubmit={async (event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const date = field(data, "date");
        if (!date) { form.setError("روز مراجعه را از امروز به بعد انتخاب کنید."); return; }
        if (await form.run({ action: "scheduleReferral", id: selected.dbId, date, time: arrivalTime(data) })) {
          setSelection(undefined);
          setNotice("نوبت در پنل بیمار ثبت شد. متن پیامک آزمایشی در بایگانی قابل مشاهده است.");
        }
      }}>
        <PersianDateField name="date" label="روز مراجعه" optional={false} />
        <AppointmentTime />
        <button className="solid" disabled={form.pending}>ثبت نوبت و پیامک آزمایشی</button>
        <p className="doctor-error" role="alert">{form.error}</p>
      </form>}
    </PanelDialog>}
  </section>;
}
