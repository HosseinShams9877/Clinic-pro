"use client";

// The voice queue expands forms and applies archive filters without replacing DOM nodes.
import { useEffect, useRef, useState } from "react";
import { dateNumeric, tehranDay, timestampTime } from "@/core/i18n/civil-date";
import { faText, field } from "@/core/i18n/numbers";
import { AppointmentForm } from "@/components/panel/AppointmentForm";
import { PanelFacts } from "@/components/panel/PanelFacts";
import { PanelDialog } from "@/components/panel/PanelDialog";
import { PanelTable } from "@/components/panel/PanelTable";
import { PersianDateField } from "@/components/panel/PersianDateField";
import { surgeryStatuses } from "@/components/panel/SurgeryCalendar";
import { usePanelForm, type SubmitAction } from "@/components/panel/use-panel-form";
import type { SurgeryRecord, VoiceRecord } from "@/modules/panels/types/records";
import type { SecretaryAction } from "../types";
import { surgeryTypes } from "../constants/surgery-types";
import { matchVoice, voiceCode } from "../lib/voice-archive";

const initialFilters = { doctor: "", search: "", sentFrom: "", sentTo: "", archivedFrom: "", archivedTo: "" };
const stamp = (value: string) => dateNumeric(tehranDay(new Date(value)));

export function VoiceQueue({ rows, voices, archive, showTabs, submit }: {
  rows: SurgeryRecord[]; voices: VoiceRecord[]; archive: boolean; showTabs: boolean; submit: SubmitAction<SecretaryAction>;
}) {
  const [filters, setFilters] = useState(initialFilters);
  const [error, setError] = useState("");
  const [playing, setPlaying] = useState("");
  const relevant = voices.filter((voice) => Boolean(voice.resolved) === archive);
  const linked = (voice: VoiceRecord) => rows.filter((row) => row.voiceId === voice.id);
  const visible = relevant.filter((voice) => matchVoice(voice, linked(voice), filters));
  return <section className="office-board">
    <h2>ویس‌های پزشکان</h2>
    {showTabs && <div className="office-voice-tabs" role="navigation" aria-label="وضعیت ویس">
      <a href="#office/voices" aria-current={!archive ? "page" : undefined}>در انتظار تعیین</a>
      <a href="#office/voices/archive" aria-current={archive ? "page" : undefined}>بایگانی</a>
    </div>}
    {archive && <form className="finance-filters office-archive-filters" onReset={() => { setFilters(initialFilters); setError(""); }}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const next = { doctor: field(data, "doctor"), search: field(data, "search"),
          sentFrom: field(data, "sentFrom"), sentTo: field(data, "sentTo"),
          archivedFrom: field(data, "archivedFrom"), archivedTo: field(data, "archivedTo") };
        if ((next.sentTo && next.sentFrom > next.sentTo) || (next.archivedTo && next.archivedFrom > next.archivedTo)) {
          setError("تاریخ پایان باید برابر یا بعد از تاریخ شروع باشد."); return;
        }
        setError(""); setFilters(next);
      }}>
      <label>پزشک<select name="doctor"><option value="">همه پزشکان</option>
        {[...new Set(relevant.map((voice) => voice.doctor))].map((name) => <option key={name}>{name}</option>)}</select></label>
      <label>نام بیمار یا کد ویس<input type="search" name="search" /></label>
      <PersianDateField name="sentFrom" label="از تاریخ ارسال" /><PersianDateField name="sentTo" label="تا تاریخ ارسال" />
      <PersianDateField name="archivedFrom" label="از تاریخ بایگانی" /><PersianDateField name="archivedTo" label="تا تاریخ بایگانی" />
      <button className="solid">اعمال فیلتر</button><button type="reset">پاک‌کردن فیلترها</button>
      <p className="doctor-error" role="alert">{error}</p>
    </form>}
    {!visible.length && <p className="office-empty">ویسی برای نمایش وجود ندارد.</p>}
    <div className="office-column-head" aria-hidden="true">
      {["کد ویس و پزشک", archive ? "ارسال و بایگانی" : "زمان ارسال", "پخش ویس", "نوبت‌های متصل", archive ? "جزئیات" : "عملیات"]
        .map((label) => <span key={label}>{label}</span>)}
    </div>
    {visible.map((voice, index) => <VoiceCard key={voice.id} voice={voice} rows={linked(voice)}
      archive={archive} showTabs={showTabs} initiallyOpen={index === 0} playing={playing} onPlay={setPlaying} submit={submit} />)}
  </section>;
}

function VoiceCard({ voice, rows, archive, showTabs, initiallyOpen, submit, playing, onPlay }: {
  voice: VoiceRecord; rows: SurgeryRecord[]; archive: boolean; showTabs: boolean; initiallyOpen: boolean;
  submit: SubmitAction<SecretaryAction>; playing: string; onPlay: (id: string) => void;
}) {
  const [open, setOpen] = useState(initiallyOpen);
  const [confirm, setConfirm] = useState(false);
  const [saved, setSaved] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const audio = useRef<HTMLAudioElement>(null);
  const form = usePanelForm(submit);
  const label = "ویس " + voiceCode(voice.id);
  const id = "office-voice-" + voice.id;
  useEffect(() => {
    if (playing && playing !== voice.id) audio.current?.pause();
  }, [playing, voice.id]);
  async function changeArchive() {
    if (await form.run({ action: "archiveVoice", id: voice.id, archive: !archive })) {
      setConfirm(false);
      window.location.hash = archive ? "#office/voices" : "#office/voices/archive";
    }
  }
  return <article className="office-voice">
    <div className="office-voice-row">
      <div className="office-voice-name"><strong>{label}</strong><span>{voice.doctor}</span></div>
      <div className="office-stamp"><span>{stamp(voice.at)}</span><small>ساعت {timestampTime(voice.at)}</small>
        {voice.resolved && <small>بایگانی {stamp(voice.resolved)}</small>}</div>
      <audio ref={audio} src={voice.audio} controls preload="metadata" aria-label={"پخش " + label}
        onPlay={() => onPlay(voice.id)} />
      <span className="office-count">{faText(rows.length)} نوبت</span>
      <div className="office-actions">
        <button type="button" className="solid" aria-expanded={open} aria-controls={id} onClick={() => setOpen(true)}>{archive ? "مشاهده جزئیات" : "رزرو نوبت جراحی"}</button>
        <button type="button" data-toggle-booking="" aria-label={"باز یا بسته کردن جزئیات " + label}
          aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>⌄</button>
      </div>
    </div>
    <section id={id} className="office-detail" hidden={!open}>
      <header><h3>{label} · {voice.doctor}</h3><button type="button" onClick={() => {
        if (audio.current?.paused) void audio.current.play().catch(() => form.setError("پخش ویس ممکن نیست."));
        else audio.current?.pause();
      }}>پخش / مکث ویس</button></header>
      {voice.note && <p className="office-note">{voice.note}</p>}
      <div className="office-detail-grid">
        {archive ? <section className="office-card"><h4>اطلاعات ویس بایگانی‌شده</h4><PanelFacts simple items={[
          ["پزشک", voice.doctor], ["زمان بایگانی", voice.resolved ? stamp(voice.resolved) + "، " + timestampTime(voice.resolved) : "—"],
          ["رسیدگی توسط", voice.secretary || "منشی مطب"],
        ]} /></section> : <AppointmentForm key={formKey} voiceId={voice.id} types={surgeryTypes} submit={submit} onSaved={() => setSaved(true)} />}
        <section className="office-card">
          <h4>نوبت‌های متصل به همین ویس ({faText(rows.length)})</h4>
          {rows.length ? <PanelTable headings={["کد نوبت", "نام بیمار", "روز پیشنهادی", "وضعیت"]} label="نوبت‌های جراحی"
            rows={rows.map((row) => [row.id, row.name, dateNumeric(row.date),
              <span key="status" className={"office-status " + row.status}>{surgeryStatuses[row.status]}
                {row.reason && <small className="office-reason">{row.reason}</small>}</span>])} />
            : <p className="office-empty">هنوز نوبتی ثبت نشده است.</p>}
          {!archive && <button className="office-next" type="button" onClick={() => { setFormKey(formKey + 1); setSaved(false); }}>ثبت بیمار بعدی</button>}
          {(archive || showTabs) && <button type="button" disabled={!archive && rows.length === 0} onClick={() => setConfirm(true)}>
            {archive ? "بازگشایی ویس" : "پایان رسیدگی و بایگانی"}</button>}
          <p className="office-message success" role="status">{saved ? "نوبت در صف پذیرش ثبت شد." : ""}</p>
          {!confirm && <p className="office-message" role="alert">{form.error}</p>}
        </section>
      </div>
    </section>
    {confirm && <PanelDialog title={archive ? "بازگشایی ویس" : "بایگانی ویس"} onClose={() => setConfirm(false)}>
      <p>{label} · {voice.doctor}</p><p className="office-message" role="alert">{form.error}</p>
      <button className="solid" type="button" disabled={form.pending} onClick={changeArchive}>تأیید</button>
    </PanelDialog>}
  </article>;
}
