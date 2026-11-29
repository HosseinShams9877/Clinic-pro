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
import type { SurgeryRecord, VoiceRecord } from "@/modules/panels/types/records";
import { voiceCode } from "../lib/finance";

export function DoctorVoices({ voices, surgeries }: { voices: VoiceRecord[]; surgeries: SurgeryRecord[] }) {
  const [tab, setTab] = useState<"pending" | "archive">("pending");
  const [search, setSearch] = useState("");
  const { range, setRange, invalid } = useDateRange();
  const [applied, setApplied] = useState({ search: "", range });
  const [selected, setSelected] = useState<VoiceRecord>();
  const [appointment, setAppointment] = useState<SurgeryRecord>();
  const linked = (voice: VoiceRecord) => surgeries.filter((row) => voice.links.includes(row.id));
  const matches = voices.filter((voice) => Boolean(voice.resolved) === (tab === "archive") &&
    normalizedSearch([voiceCode(voice.id), voice.id, ...linked(voice).flatMap((row) => [row.name, row.id])].join(" ")).includes(normalizedSearch(applied.search)) &&
    inRange(tehranDay(new Date((tab === "archive" ? voice.resolved : voice.at) ?? voice.at)), applied.range));
  return <section className="voice-panel">
    <PanelTabs tabs={[["pending", "در انتظار تعیین"], ["archive", "بایگانی"]]} value={tab} setValue={setTab}
      className="voice-tabs" label="وضعیت ویس‌ها" solid={false} />
    <form className="voice-filters" onSubmit={(event) => { event.preventDefault(); if (!invalid) setApplied({ search, range }); }}
      onReset={() => { const cleared = { from: "", to: "" }; setSearch(""); setRange(cleared); setApplied({ search: "", range: cleared }); }}>
      <label>جست‌وجوی ویس<input type="search" value={search} onChange={(event) => setSearch(event.target.value)}
        placeholder="کد ویس یا نام بیمار" /></label>
      <DateFilters range={range} setRange={setRange} />
      <div className="voice-filter-actions"><button className="solid">اعمال فیلتر</button><button type="reset">پاک‌کردن</button></div>
    </form>
    {invalid && <p className="doctor-error" role="alert">تاریخ پایان باید برابر یا بعد از تاریخ شروع باشد.</p>}
    <div className="voice-results">
      {matches.length ? <PanelTable tableClassName="voice-table" headings={["کد ویس", "زمان ارسال", "پخش ویس", "جراحی‌های متصل", "وضعیت", "جزئیات"]}
        rows={matches.map((voice) => [<bdi key="id">{voiceCode(voice.id)}</bdi>,
          <span key="date">{timestampDay(voice.at)}<br /><small>{timestampTime(voice.at)}</small></span>,
          <VoicePlayer key={voice.id} url={voice.audio} label="پخش ویس" />, faNumber(linked(voice).length),
          <span key="status" className={"voice-status " + (voice.resolved ? "resolved" : "waiting")}>{voice.resolved ? "تعیین‌شده" : "تعیین‌نشده"}</span>,
          <button key="details" type="button" onClick={() => setSelected(voice)}>جزئیات</button>])} /> : <p className="office-empty">ویسی برای نمایش وجود ندارد.</p>}
    </div>
    {selected && !appointment && <PanelDialog plain title="جزئیات ویس" onClose={() => setSelected(undefined)}>
      <PanelFacts simple items={[["کد ویس", voiceCode(selected.id)], ["زمان ارسال", timestampDay(selected.at) + "، " + timestampTime(selected.at)],
        ["زمان تعیین", selected.resolved ? timestampDay(selected.resolved) : "—"], ["منشی", selected.secretary], ["توضیحات", selected.note || "—"]]} />
      <VoicePlayer url={selected.audio} label="پخش ویس" />
      {!!linked(selected).length && <PanelTable headings={["بیمار", "نوع جراحی", "تاریخ", "وضعیت", "عملیات"]}
        rows={linked(selected).map((row) => [row.name, row.type, dateShort(row.date), surgeryStatuses[row.status],
          <button key="details" type="button" onClick={() => setAppointment(row)}>مشاهده نوبت</button>])} />}
    </PanelDialog>}
    {appointment && <PanelDialog plain title="جزئیات نوبت" onClose={() => setAppointment(undefined)}>
      <PanelFacts simple items={[["بیمار", appointment.name], ["نوع جراحی", appointment.type], ["تاریخ", dateShort(appointment.date)],
        ["ساعت حضور", appointment.time || "تعیین نشده"], ["وضعیت", surgeryStatuses[appointment.status]], ["دلیل رد", appointment.reason]]} />
    </PanelDialog>}
  </section>;
}
