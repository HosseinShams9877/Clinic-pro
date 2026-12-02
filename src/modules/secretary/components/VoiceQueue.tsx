"use client";

// The voice queue expands forms and applies archive filters without replacing DOM nodes.
import { useEffect, useId, useRef, useState } from "react";
import { dateNumeric, tehranDay, timestampTime } from "@/core/i18n/civil-date";
import { faText } from "@/core/i18n/numbers";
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
import { matchVoice } from "../lib/voice-archive";

const initialFilters = { doctor: "", search: "", sentFrom: "", sentTo: "", archivedFrom: "", archivedTo: "" };
const stamp = (value: string) => dateNumeric(tehranDay(new Date(value)));

export function VoiceQueue({ rows, voices, archive, showTabs, submit }: {
  rows: SurgeryRecord[]; voices: VoiceRecord[]; archive: boolean; showTabs: boolean; submit: SubmitAction<SecretaryAction>;
}) {
  const [filters, setFilters] = useState(initialFilters);
  const invalid = (filters.sentTo && filters.sentFrom > filters.sentTo) ||
    (filters.archivedTo && filters.archivedFrom > filters.archivedTo);
  const [playing, setPlaying] = useState("");
  const relevant = voices.filter((voice) => Boolean(voice.resolved) === archive);
  const linked = (voice: VoiceRecord) => rows.filter((row) => row.voiceId === voice.id);
  const visible = invalid ? [] : relevant.filter((voice) => matchVoice(voice, linked(voice), filters));
  const set = (field: keyof typeof initialFilters, value: string) => setFilters((current) => ({ ...current, [field]: value }));
  return <section className="office-board">
    <h2>ویس‌های پزشکان</h2>
    {showTabs && <div className="office-voice-tabs" role="navigation" aria-label="وضعیت ویس">
      <a href="#office/voices" aria-current={!archive ? "page" : undefined}>در انتظار تعیین</a>
      <a href="#office/voices/archive" aria-current={archive ? "page" : undefined}>بایگانی</a>
    </div>}
    {archive && <form className="finance-filters office-archive-filters" onReset={() => setFilters(initialFilters)}
      onSubmit={(event) => event.preventDefault()}>
      <label>پزشک<select value={filters.doctor} onChange={(event) => set("doctor", event.target.value)}><option value="">همه پزشکان</option>
        {[...new Set(relevant.map((voice) => voice.doctor))].map((name) => <option key={name}>{name}</option>)}</select></label>
      <label>نام بیمار یا کد ویس<input type="search" value={filters.search} onChange={(event) => set("search", event.target.value)} /></label>
      <PersianDateField name="sentFrom" label="از تاریخ ارسال" value={filters.sentFrom} onChange={(value) => set("sentFrom", value)} />
      <PersianDateField name="sentTo" label="تا تاریخ ارسال" value={filters.sentTo} onChange={(value) => set("sentTo", value)} />
      <PersianDateField name="archivedFrom" label="از تاریخ بایگانی" value={filters.archivedFrom} onChange={(value) => set("archivedFrom", value)} />
      <PersianDateField name="archivedTo" label="تا تاریخ بایگانی" value={filters.archivedTo} onChange={(value) => set("archivedTo", value)} />
      <button type="reset">پاک‌کردن فیلترها</button>
      {invalid && <p className="doctor-error" role="alert">تاریخ پایان باید برابر یا بعد از تاریخ شروع باشد.</p>}
    </form>}
    {!visible.length && <p className="office-empty">ویسی برای نمایش وجود ندارد.</p>}
    <div className="office-column-head" aria-hidden="true">
      {["کد ویس و پزشک", archive ? "ارسال و بایگانی" : "زمان ارسال", "پخش ویس", "نوبت‌های متصل", archive ? "جزئیات" : "عملیات"]
        .map((label) => <span key={label}>{label}</span>)}
    </div>
    {visible.map((voice, index) => <VoiceCard key={voice.id} voice={voice} rows={linked(voice)}
      archive={archive} initiallyOpen={index === 0} playing={playing} onPlay={setPlaying} submit={submit} />)}
  </section>;
}

function VoiceCard({ voice, rows, archive, initiallyOpen, submit, playing, onPlay }: {
  voice: VoiceRecord; rows: SurgeryRecord[]; archive: boolean; initiallyOpen: boolean;
  submit: SubmitAction<SecretaryAction>; playing: string; onPlay: (id: string) => void;
}) {
  const [open, setOpen] = useState(initiallyOpen);
  const [confirm, setConfirm] = useState(false);
  const [saved, setSaved] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const audio = useRef<HTMLAudioElement>(null);
  const detail = useRef<HTMLElement>(null);
  const form = usePanelForm(submit);
  const label = "ویس " + voice.code;
  const id = "office-voice-" + voice.id;
  const canArchive = archive || rows.length > 0;
  const archiveLabel = archive ? "بازگشایی ویس" : "پایان رسیدگی و بایگانی";
  useEffect(() => {
    if (playing && playing !== voice.id) audio.current?.pause();
  }, [playing, voice.id]);
  async function changeArchive() {
    if (await form.run({ action: "archiveVoice", id: voice.id, archive: !archive })) {
      setConfirm(false);
      window.location.hash = archive ? "#office/voices" : "#office/voices/archive";
    }
  }
  function togglePlayback() {
    if (audio.current?.paused) void audio.current.play().catch(() => form.setError("پخش ویس ممکن نیست."));
    else audio.current?.pause();
  }
  function openBooking() {
    setOpen(true);
    requestAnimationFrame(() => detail.current?.querySelector<HTMLElement>(archive ? "header button" : 'input[name="name"]')?.focus());
  }
  function askArchive() {
    form.setError("");
    setConfirm(true);
  }
  return <article className="office-voice">
    <div className="office-voice-row">
      <div className="office-voice-name"><strong>ویس <bdi>{voice.code}</bdi></strong><span>{voice.doctor}</span></div>
      <div className="office-stamp"><span>{stamp(voice.at)}</span><small>ساعت {timestampTime(voice.at)}</small>
        {voice.resolved && <small>بایگانی {stamp(voice.resolved)}</small>}</div>
      <audio ref={audio} src={voice.audio} controls preload="metadata" aria-label={"پخش " + label}
        onPlay={() => onPlay(voice.id)} />
      <span className="office-count">{faText(rows.length)} نوبت</span>
      <div className="office-actions">
        <button type="button" className="solid" aria-expanded={open} aria-controls={id} onClick={openBooking}>{archive ? "مشاهده جزئیات" : "رزرو نوبت جراحی"}</button>
        <VoiceActions label={label} onDetails={() => setOpen(!open)} open={open}
          onPlayback={togglePlayback} onArchive={askArchive} archiveLabel={archiveLabel} canArchive={canArchive} />
      </div>
    </div>
    <section ref={detail} id={id} className="office-detail" hidden={!open}>
      <header><h3>ویس <bdi>{voice.code}</bdi> · {voice.doctor}</h3><button type="button" onClick={togglePlayback}>پخش / مکث ویس</button></header>
      {voice.note && <p className="office-note">{voice.note}</p>}
      <div className="office-detail-grid">
        {archive ? <section className="office-card"><h4>اطلاعات ویس بایگانی‌شده</h4><PanelFacts simple items={[
          ["پزشک", voice.doctor], ["زمان بایگانی", voice.resolved ? stamp(voice.resolved) + "، " + timestampTime(voice.resolved) : "—"],
          ["رسیدگی توسط", voice.secretary || "منشی مطب"],
        ]} /></section> : <AppointmentForm key={formKey} voiceId={voice.id} types={surgeryTypes} submit={submit} onSaved={() => setSaved(true)} />}
        <section className="office-card">
          <h4>نوبت‌های متصل به همین ویس ({faText(rows.length)})</h4>
          {rows.length ? <PanelTable headings={["کد نوبت", "نام بیمار", "روز پیشنهادی", "وضعیت"]} label="نوبت‌های جراحی"
            rows={rows.map((row) => [<bdi key="code">{row.code}</bdi>, row.name, dateNumeric(row.date),
              <span key="status" className={"office-status " + row.status}>{surgeryStatuses[row.status]}
                {row.reason && <small className="office-reason">{row.reason}</small>}</span>])} />
            : <p className="office-empty">هنوز نوبتی ثبت نشده است.</p>}
          {!archive && <button className="office-next" type="button" onClick={() => { setFormKey(formKey + 1); setSaved(false); }}>ثبت بیمار بعدی</button>}
          <button type="button" disabled={!canArchive} onClick={askArchive}>{archiveLabel}</button>
          <p className="office-message success" role="status">{saved ? "نوبت در صف پذیرش ثبت شد." : ""}</p>
        </section>
      </div>
    </section>
    {!confirm && form.error && <p className="office-message" role="alert">{form.error}</p>}
    {confirm && <PanelDialog title={archive ? "بازگشایی ویس" : "بایگانی ویس"} onClose={() => setConfirm(false)}>
      <p>ویس <bdi>{voice.code}</bdi> · {voice.doctor}</p><p className="office-message" role="alert">{form.error}</p>
      <button className="solid" type="button" disabled={form.pending} onClick={changeArchive}>{archive ? "بازگشایی" : "بایگانی"}</button>
    </PanelDialog>}
  </article>;
}

function VoiceActions({ label, open, canArchive, archiveLabel, onDetails, onPlayback, onArchive }: {
  label: string; open: boolean; canArchive: boolean; archiveLabel: string;
  onDetails: () => void; onPlayback: () => void; onArchive: () => void;
}) {
  const id = useId();
  const [expanded, setExpanded] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!expanded) return;
    const dismiss = (event: PointerEvent) => { if (!menu.current?.contains(event.target as Node)) setExpanded(false); };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [expanded]);
  function run(action: () => void) {
    trigger.current?.focus();
    setExpanded(false);
    action();
  }
  return <div className="office-action-menu" ref={menu}
    onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setExpanded(false); }}
    onKeyDown={(event) => {
      if (expanded && event.key === "Escape") {
        event.preventDefault();
        trigger.current?.focus();
        setExpanded(false);
      }
    }}>
    <button type="button" ref={trigger} aria-label={"عملیات " + label} aria-expanded={expanded} aria-controls={id}
      onClick={() => setExpanded(!expanded)}>عملیات <span aria-hidden="true">⌄</span></button>
    <div id={id} className="office-action-options" hidden={!expanded}>
      <button type="button" onClick={() => run(onDetails)}>{open ? "بستن جزئیات" : "مشاهده جزئیات"}</button>
      <button type="button" onClick={() => run(onPlayback)}>پخش / مکث ویس</button>
      <button type="button" disabled={!canArchive} onClick={() => run(onArchive)}>{archiveLabel}</button>
    </div>
  </div>;
}
