"use client";

// The voice archive uses local filters and opens details on demand.
import { useState } from "react";
import { dateShort, tehranDay, timestampDay, timestampTime } from "@/core/i18n/civil-date";
import { faNumber, normalizedSearch } from "@/core/i18n/numbers";
import { DateFilters, inRange, PanelTabs, useDateRange } from "@/components/panel/PanelFilters";
import { PanelDialog } from "@/components/panel/PanelDialog";
import { PanelFacts } from "@/components/panel/PanelFacts";
import { PanelTable } from "@/components/panel/PanelTable";
import { surgeryStatuses } from "@/components/panel/SurgeryCalendar";
import { VoicePlayer } from "@/components/panel/VoicePlayer";
import { usePanelForm, type SubmitAction } from "@/components/panel/use-panel-form";
import type { SurgeryRecord, VoiceRecord } from "@/modules/panels/types/records";
import type { DoctorActionFor } from "../types";

export function DoctorVoices({ voices, surgeries, submit }: {
  voices: VoiceRecord[]; surgeries: SurgeryRecord[]; submit: SubmitAction<DoctorActionFor<"deleteVoice">>;
}) {
  const [tab, setTab] = useState<"pending" | "archive">("pending");
  const [search, setSearch] = useState("");
  const { range, setRange, invalid } = useDateRange();
  const [applied, setApplied] = useState({ search: "", range });
  const [selected, setSelected] = useState<VoiceRecord>();
  const [appointment, setAppointment] = useState<SurgeryRecord>();
  const [deleting, setDeleting] = useState<VoiceRecord>();
  const deletion = usePanelForm(submit);
  const linked = (voice: VoiceRecord) => surgeries.filter((row) => voice.links.includes(row.id));
  const matches = voices.filter((voice) => Boolean(voice.resolved) === (tab === "archive") &&
    normalizedSearch([voice.code, voice.id, ...linked(voice).flatMap((row) => [row.name, row.code])].join(" ")).includes(normalizedSearch(applied.search)) &&
    inRange(tehranDay(new Date((tab === "archive" ? voice.resolved : voice.at) ?? voice.at)), applied.range));
  return <section className="voice-panel">
    <PanelTabs tabs={[["pending", "در انتظار تعیین"], ["archive", "بایگانی"]]} value={tab} setValue={setTab}
      className="doctor-tabs voice-tabs" label="وضعیت ویس‌ها" solid={false} />
    <form className="voice-filters" onSubmit={(event) => { event.preventDefault(); if (!invalid) setApplied({ search, range }); }}
      onReset={() => { const cleared = { from: "", to: "" }; setSearch(""); setRange(cleared); setApplied({ search: "", range: cleared }); }}>
      <label>جست‌وجوی ویس<input type="search" value={search} onChange={(event) => setSearch(event.target.value)}
        placeholder="کد ویس یا نام بیمار" /></label>
      <DateFilters range={range} setRange={setRange} />
      <div className="voice-filter-actions"><button className="solid">اعمال فیلتر</button><button type="reset">پاک‌کردن</button></div>
    </form>
    {invalid && <p className="doctor-error" role="alert">تاریخ پایان باید برابر یا بعد از تاریخ شروع باشد.</p>}
    <div className="voice-results">
      {matches.length ? <PanelTable tableClassName="voice-table" headings={["کد ویس", tab === "archive" ? "زمان تعیین" : "زمان ارسال", "پخش ویس", "جراحی‌های متصل", "وضعیت", "عملیات"]}
        rows={matches.map((voice) => {
          const stamp = voice.resolved ?? voice.at;
          return [<bdi key="code">{voice.code}</bdi>,
            <span key="date">{timestampDay(stamp)}<br /><small>{timestampTime(stamp)}</small></span>,
            <VoicePlayer key={voice.id} url={voice.audio} label="پخش ویس" />, faNumber(linked(voice).length),
            <span key="status" className={"voice-status " + (voice.resolved ? "resolved" : "waiting")}>{voice.resolved ? "تعیین‌شده" : "تعیین‌نشده"}</span>,
            <div className="voice-row-actions" key="actions">
              <button type="button" onClick={() => setSelected(voice)}>جزئیات</button>
              {voice.canDelete && <button type="button" onClick={() => {
                deletion.setError("");
                setDeleting(voice);
              }}>حذف ویس</button>}
            </div>];
        })} /> : <p className="office-empty">ویسی برای نمایش وجود ندارد.</p>}
    </div>
    {selected && !appointment && <PanelDialog plain title="جزئیات ویس" onClose={() => setSelected(undefined)}>
      <PanelFacts simple items={[["کد ویس", <bdi key="code">{selected.code}</bdi>], ["زمان ارسال", timestampDay(selected.at) + "، " + timestampTime(selected.at)],
        ["زمان تعیین", selected.resolved ? timestampDay(selected.resolved) : "—"], ["منشی", selected.secretary], ["توضیحات", selected.note || "—"]]} />
      <VoicePlayer url={selected.audio} label="پخش ویس" />
      {!!linked(selected).length && <PanelTable headings={["کد نوبت", "بیمار", "نوع جراحی", "تاریخ", "وضعیت", "عملیات"]}
        rows={linked(selected).map((row) => [<bdi key="code">{row.code}</bdi>, row.name, row.type, dateShort(row.date), surgeryStatuses[row.status],
          <button key="details" type="button" onClick={() => setAppointment(row)}>مشاهده نوبت</button>])} />}
    </PanelDialog>}
    {appointment && <PanelDialog plain title="جزئیات نوبت" onClose={() => setAppointment(undefined)}>
      <PanelFacts simple items={[["کد نوبت", <bdi key="code">{appointment.code}</bdi>], ["بیمار", appointment.name], ["نوع جراحی", appointment.type], ["تاریخ", dateShort(appointment.date)],
        ["ساعت حضور", appointment.time || "تعیین نشده"], ["وضعیت", surgeryStatuses[appointment.status]], ["دلیل رد", appointment.reason]]} />
    </PanelDialog>}
    {deleting && <PanelDialog plain title="حذف ویس" onClose={() => setDeleting(undefined)}>
      <p>ویس <bdi>{deleting.code}</bdi> حذف شود؟</p>
      <p className="doctor-error" role="alert">{deletion.error}</p>
      <button className="solid" type="button" disabled={deletion.pending} onClick={async () => {
        if (await deletion.run({ action: "deleteVoice", id: deleting.id })) setDeleting(undefined);
      }}>حذف ویس</button>
    </PanelDialog>}
  </section>;
}
