"use client";

import { useEffect, useState } from "react";
import { PanelDialog } from "@/components/panel/PanelDialog";
import { PanelTabs } from "@/components/panel/PanelFilters";
import { usePanelForm, type SubmitAction } from "@/components/panel/use-panel-form";
import { faNumber, normalizedSearch } from "@/core/i18n/numbers";
import { timestampDay, timestampTime } from "@/core/i18n/civil-date";
import { useAdminCatalog } from "../queries/panel";
import type { AdminActionFor, AdminPanelData } from "../types";
import type { CatalogSlot, CmsValue } from "../types/catalog";

type Kind = CatalogSlot["kind"];
type Content = AdminPanelData["contents"][number]["value"];
const types = [["image", "▧ عکس‌ها"], ["video", "▷ فیلم‌ها"], ["text", "≡ متن‌ها"]] as const;
const permission = { image: "cmsImage", video: "cmsVideo", text: "cmsText" } as const;
const langs = { fa: "فارسی", en: "انگلیسی", ar: "عربی" } as const;
const pageSize = 12;
const path = (slot: CatalogSlot) => [slot.page, slot.section, slot.label, slot.lang && langs[slot.lang]].filter(Boolean).join(" / ");
const asset = (src: string) => src.startsWith("assets/img/") ? "/" + src.slice(7) : src.startsWith("/uploads/cms/") ? "/api/panels/cms-media/" + src.slice("/uploads/cms/".length) :
  src.startsWith("/api/panels/files/") || src.startsWith("blob:") ? src : "";
const publishedValue = (slot: CatalogSlot, state?: Content) => state ? state.current.value : slot.initial;
const priority = (slot: CatalogSlot) => slot.label === "بنر بالای صفحه" ? 0 : slot.label === "تصویر معرفی مرکز" ? 1 :
  slot.id === "doctor.kheirkhah.photo" ? 2 : 3;
type Edit = { slot: CatalogSlot; stage?: Stage; value?: string };

export function SiteEditor({ data, submit }: {
  data: AdminPanelData; submit: SubmitAction<AdminActionFor<"adminCms" | "adminCmsDelete">>;
}) {
  const { data: catalog, error } = useAdminCatalog();
  const enabled = types.filter(([kind]) => data.access[permission[kind]]);
  const [kind, setKind] = useState<Kind>(enabled[0]?.[0] ?? "image");
  const [page, setPage] = useState("");
  const [search, setSearch] = useState("");
  const [number, setNumber] = useState(1);
  const [selected, setSelected] = useState<Edit>();
  const [watch, setWatch] = useState<CatalogSlot>();
  const byId = new Map(data.contents.map(({ id, value }) => [id, value]));
  const ofKind = catalog?.filter((slot) => slot.kind === kind).sort((a, b) => priority(a) - priority(b)) ?? [];
  const pages = [...new Set(ofKind.map((slot) => slot.page))];
  const list = ofKind.filter((slot) => (!page || page === slot.page) &&
    normalizedSearch(path(slot)).includes(normalizedSearch(search)));
  const last = Math.max(1, Math.ceil(list.length / pageSize));
  const current = Math.min(number, last);
  const resetPage = (value: string) => { setPage(value); setNumber(1); };
  return <section className="clinic-cms">
    <PanelTabs tabs={enabled} value={kind} setValue={(next) => { setKind(next); resetPage(""); setSearch(""); }}
      label="تنظیمات سایت اصلی" className="clinic-user-tabs" solid={false} />
    <p className="clinic-cms-note">انتشار در نسخهٔ آزمایشی تنظیمات سایت دیده می‌شود.</p>
    {error ? <p className="doctor-error" role="alert">{error.message}</p> :
      !catalog ? <p role="status">در حال دریافت جایگاه‌های سایت…</p> :
      kind === "text" ? <TextTree slots={ofKind} byId={byId} edit={setSelected} submit={submit} canPublish={data.access.cmsPublish} /> : <>
        <div className="clinic-admin-actions clinic-cms-filters">
          <label>انتخاب صفحه<select value={page} onChange={(event) => resetPage(event.target.value)}><option value="">همه صفحه‌ها</option>
            {pages.map((entry) => <option key={entry}>{entry}</option>)}</select></label>
          <label>جست‌وجوی محل یا پزشک<input type="search" placeholder="مثلاً معرفی مرکز" value={search}
            onChange={(event) => { setSearch(event.target.value); setNumber(1); }} /></label>
        </div>
        <div className="clinic-cms-list">
          {list.slice((current - 1) * pageSize, current * pageSize).map((slot) => {
            const value = publishedValue(slot, byId.get(slot.id));
            return <article className="clinic-cms-item" key={slot.id}>
              <Media kind={kind} value={value} thumb />
              <div><p>{slot.page} / {slot.section}</p><h2>{slot.label}</h2>
                {kind === "video" && <p>{value ? "فیلم دارد" : "بدون فیلم"}</p>}</div>
              <div className="clinic-admin-actions">
                {kind === "video" && value && <button type="button" onClick={() => setWatch(slot)}>مشاهده</button>}
                <button className="solid" type="button" onClick={() => setSelected({ slot })}>
                  {kind === "image" ? "جایگزینی عکس" : value ? "جایگزینی فیلم" : "افزودن فیلم"}</button>
              </div>
            </article>;
          })}
          {!list.length && <p className="office-empty">موردی با این فیلتر پیدا نشد.</p>}
        </div>
        {last > 1 && <nav className="clinic-admin-actions clinic-cms-pagination" aria-label="صفحه‌بندی جایگاه‌ها">
          <button type="button" disabled={current === 1} onClick={() => setNumber(current - 1)}>قبلی</button>
          <span>{faNumber(current)} از {faNumber(last)}</span>
          <button type="button" disabled={current === last} onClick={() => setNumber(current + 1)}>بعدی</button>
        </nav>}
      </>}
    {selected && <SlotEditor key={selected.slot.id} slot={selected.slot} content={byId.get(selected.slot.id)}
      initialStage={selected.stage} initialValue={selected.value} canPublish={data.access.cmsPublish}
      submit={submit} close={() => setSelected(undefined)} />}
    {watch && <PanelDialog title="مشاهده فیلم" className="clinic-cms-dialog" onClose={() => setWatch(undefined)}>
      <p className="clinic-cms-path">{path(watch)}</p>
      <Media kind="video" value={publishedValue(watch, byId.get(watch.id))} />
    </PanelDialog>}
  </section>;
}

function TextTree({ slots, byId, edit, submit, canPublish }: {
  slots: CatalogSlot[]; byId: Map<string, Content>; edit: (selection: Edit) => void;
  submit: SubmitAction<AdminActionFor<"adminCms" | "adminCmsDelete">>; canPublish: boolean;
}) {
  const [group, setGroup] = useState({ page: "درباره ما", section: "معرفی مرکز" });
  const [language, setLanguage] = useState<keyof typeof langs>("fa");
  const [choosing, setChoosing] = useState(false);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const form = usePanelForm(submit);
  const [notice, setNotice] = useState("");
  const pages = new Map<string, Map<string, CatalogSlot[]>>();
  for (const slot of slots) {
    const sections = pages.get(slot.page) ?? new Map<string, CatalogSlot[]>();
    const fields = sections.get(slot.section) ?? [];
    fields.push(slot);
    sections.set(slot.section, fields);
    pages.set(slot.page, sections);
  }
  const fields = pages.get(group.page)?.get(group.section) ?? [];
  const variants = [...new Set(fields.flatMap((slot) => slot.lang ?? []))];
  const active = variants.includes(language) ? language : variants[0];
  return <div className={"clinic-cms-text-layout" + (choosing ? " choosing" : "")}>
    <aside className="clinic-cms-tree"><h2>ساختار صفحه‌ها</h2>
      {[...pages].map(([page, sections]) => <details key={page} open={group.page === page || page === "صفحه اصلی"}>
        <summary>{page}</summary>
        {[...sections.keys()].map((section) => <button type="button" key={section}
          aria-current={group.page === page && group.section === section ? "true" : undefined} onClick={() => {
            setGroup({ page, section }); setChoosing(false);
          }}>{section}</button>)}
      </details>)}
    </aside>
    <section className="clinic-cms-text-panel">
      <header className="clinic-admin-actions"><h2>{group.page} / {group.section}</h2>
        <button className="clinic-cms-mobile-back" type="button" onClick={() => setChoosing(true)}>بازگشت به بخش‌ها</button></header>
      {variants.length > 1 && <label>زبان<select value={active} onChange={(event) => setLanguage(event.target.value as keyof typeof langs)}>
        {variants.map((variant) => <option key={variant} value={variant}>{langs[variant]}</option>)}</select></label>}
      {fields.filter((slot) => !slot.lang || slot.lang === active).map((slot) => {
        const record = byId.get(slot.id);
        const value = edits[slot.id] ?? String((record?.draft ? record.draft.value : publishedValue(slot, record)) ?? "");
        const props = { value, dir: slot.lang === "en" ? "ltr" : "rtl", maxLength: slot.style === "long" ? 8000 : 300,
          onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
            const text = event.currentTarget.value;
            setEdits((current) => ({ ...current, [slot.id]: text }));
          } };
        return <div className="clinic-cms-text-field" key={slot.id}>
          <label>{slot.label}{slot.style === "long" ? <textarea {...props} /> : <input {...props} />}</label>
          <div className="clinic-admin-actions">
            <button type="button" onClick={() => edit({ slot, stage: "preview", value })}>پیش‌نمایش</button>
            <button type="button" disabled={form.pending} onClick={async () => {
              setNotice("");
              if (await form.run({ action: "adminCms", slot: slot.id, mode: "draft", base: record?.current.seq ?? 0, value })) {
                setNotice("پیش‌نویس ذخیره شد.");
              }
            }}>ذخیره پیش‌نویس</button>
            {canPublish && <button className="solid" type="button" onClick={() => edit({ slot, stage: "publish", value })}>انتشار</button>}
            <button type="button" onClick={() => edit({ slot, stage: "history", value })}>سابقه تغییرات</button>
          </div>
        </div>;
      })}
      {notice && <p role="status">{notice}</p>}
      {form.error && <p className="doctor-error" role="alert">{form.error}</p>}
    </section>
  </div>;
}

function Media({ kind, value, thumb = false }: { kind: Kind; value: CmsValue; thumb?: boolean }) {
  const src = value && typeof value === "object" ? asset(value.src) : "";
  return <div className={thumb ? "clinic-cms-thumb" : "clinic-cms-media"}>
    {src && kind === "image" && value && typeof value === "object" ?
      // The catalog contains original and private uploaded file URLs.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt={value.alt ?? ""} /> :
      src && kind === "video" ? <video controls={!thumb} preload="metadata" src={src} /> : <span>فایلی ثبت نشده است.</span>}
  </div>;
}

type Stage = "edit" | "preview" | "publish" | "history" | "exit";
function SlotEditor({ slot, content, canPublish, submit, close, initialStage, initialValue }: {
  slot: CatalogSlot; content?: Content; canPublish: boolean;
  submit: SubmitAction<AdminActionFor<"adminCms" | "adminCmsDelete">>; close: () => void; initialStage?: Stage; initialValue?: string;
}) {
  const [stage, setStage] = useState<Stage>(initialStage ?? "edit");
  const [value, setValue] = useState<CmsValue>(initialValue ?? (content?.draft ? content.draft.value : publishedValue(slot, content)));
  const [clean, setClean] = useState(JSON.stringify(value));
  const [attachment, setAttachment] = useState<File>();
  const [url, setUrl] = useState("");
  const [mobile, setMobile] = useState(false);
  const [restore, setRestore] = useState<number>();
  const [notice, setNotice] = useState("");
  const [removing, setRemoving] = useState<number | "draft">();
  const form = usePanelForm(submit);
  const published = publishedValue(slot, content);
  const valueWithFile = url ? { src: url, alt: typeof value === "object" && value ? value.alt : "" } : value;
  const version = restore === undefined ? valueWithFile : restore === 0 ? slot.initial :
    content?.history.find((row) => row.seq === restore)?.value ?? null;
  const base = content?.current.seq ?? 0;
  const dirty = Boolean(attachment) || JSON.stringify(value) !== clean;
  useEffect(() => {
    if (!attachment) { setUrl(""); return; }
    const result = URL.createObjectURL(attachment);
    setUrl(result);
    return () => URL.revokeObjectURL(result);
  }, [attachment]);
  async function save(mode: "draft" | "publish") {
    const payload = attachment && value === null ? { src: "upload", alt: "" } : value;
    const response = await form.run({ action: "adminCms", slot: slot.id, mode, base, value: payload, restored: restore }, attachment);
    if (!response) return false;
    if (mode === "publish") { close(); return true; }
    if (attachment) { close(); return true; }
    setClean(JSON.stringify(value));
    setNotice("پیش‌نویس ذخیره شد.");
    setStage("edit");
    return true;
  }
  async function remove(target: number | "draft") {
    const done = await form.run({ action: "adminCmsDelete", slot: slot.id, seq: target === "draft" ? undefined : target });
    setRemoving(undefined);
    if (!done) return;
    setNotice(target === "draft" ? "پیش‌نویس و فایل آن حذف شد." : "این سابقه و فایل آن حذف شد.");
    if (target === "draft") { setValue(publishedValue(slot, content)); setClean(JSON.stringify(publishedValue(slot, content))); setAttachment(undefined); }
  }
  function back() {
    setRestore(undefined);
    form.setError("");
    setStage("edit");
  }
  const titles: Record<Stage, string> = {
    edit: "ویرایش " + slot.label, preview: "پیش‌نمایش", publish: "تأیید انتشار", history: "سابقه تغییرات", exit: "تغییرهای ذخیره‌نشده",
  };
  function open(stage: Stage) { form.setError(""); setStage(stage); }
  return <PanelDialog title={titles[stage]} className={stage === "preview" ? "clinic-cms-preview-dialog" : "clinic-cms-dialog"}
    onClose={() => { if (initialStage && stage === initialStage) close(); else if (stage !== "edit") back(); else if (dirty) open("exit"); else close(); }}>
    <p className="clinic-cms-path">{path(slot)}</p>
    {stage === "edit" && <>
      {slot.kind === "text" ? <label>متن پیشنهادی
        <textarea dir={slot.lang === "en" ? "ltr" : "rtl"} value={typeof value === "string" ? value : ""}
          maxLength={slot.style === "long" ? 8000 : 300} onChange={(event) => setValue(event.target.value)} />
      </label> : <>
        <div className="clinic-cms-pair">
          <div><h3>نسخهٔ فعلی</h3><Media kind={slot.kind} value={published} /></div>
          <div><h3>نسخهٔ پیشنهادی</h3><Media kind={slot.kind} value={valueWithFile} /></div>
        </div>
        <label>انتخاب فایل<input type="file" accept={slot.kind === "image" ? "image/jpeg,image/png,image/webp" : "video/mp4,video/webm"}
          onChange={(event) => setAttachment(event.target.files?.[0])} /></label>
        {slot.kind === "image" && <label>متن جایگزین تصویر<input value={value && typeof value === "object" ? value.alt ?? "" : ""}
          maxLength={300} onChange={(event) => setValue({ src: value && typeof value === "object" ? value.src : "upload", alt: event.target.value })} /></label>}
        {slot.optional && <button type="button" onClick={() => { setAttachment(undefined); setValue(null); }}>حذف فایل</button>}
      </>}
      <div className="clinic-admin-actions">
        <button type="button" onClick={() => open("preview")}>پیش‌نمایش</button>
        <button type="button" disabled={form.pending} onClick={() => void save("draft")}>ذخیره پیش‌نویس</button>
        {canPublish && <button type="button" className="solid" onClick={() => open("publish")}>انتشار</button>}
        <button type="button" onClick={() => open("history")}>سابقه تغییرات</button>
        {content?.draft && (removing === "draft"
          ? <><button type="button" className="danger" disabled={form.pending} onClick={() => void remove("draft")}>تأیید حذف پیش‌نویس</button>
            <button type="button" onClick={() => setRemoving(undefined)}>انصراف</button></>
          : <button type="button" className="danger" onClick={() => setRemoving("draft")}>حذف پیش‌نویس</button>)}
      </div>
      <p role="status">{notice}</p>
    </>}
    {stage === "preview" && <>
      <div className="clinic-admin-actions"><button type="button" aria-pressed={!mobile} onClick={() => setMobile(false)}>دسکتاپ</button>
        <button type="button" aria-pressed={mobile} onClick={() => setMobile(true)}>موبایل</button></div>
      <div className={"clinic-cms-preview" + (mobile ? " mobile" : "")}>
        {slot.kind === "text" ? <p dir={slot.lang === "en" ? "ltr" : "rtl"}>{typeof version === "string" ? version : ""}</p>
          : <Media kind={slot.kind} value={version} />}
      </div>
    </>}
    {stage === "publish" && <>
      <div className="clinic-cms-pair">
        <div><h3>نسخهٔ فعلی</h3>{slot.kind === "text" ? <p>{String(published ?? "")}</p> : <Media kind={slot.kind} value={published} />}</div>
        <div><h3>نسخهٔ پیشنهادی</h3>{slot.kind === "text" ? <p>{String(version ?? "")}</p> : <Media kind={slot.kind} value={version} />}</div>
      </div>
      <div className="clinic-admin-actions"><button type="button" onClick={back}>بازگشت</button>
        <button className="solid" type="button" disabled={form.pending} onClick={() => void save("publish")}>تأیید انتشار</button></div>
    </>}
    {stage === "history" && [...(content?.history ?? []), { seq: 0, value: slot.initial, actor: "", time: "" }].map((entry) =>
      <article className="clinic-cms-history" key={entry.seq}><span>{entry.seq ? "نسخه " + faNumber(entry.seq) : "نسخه اولیه"}{entry.time &&
        " · " + timestampDay(entry.time) + "، " + timestampTime(entry.time) + " · " + entry.actor}</span>
        <div className="clinic-admin-actions">
          <button type="button" onClick={() => { setRestore(entry.seq); open("preview"); }}>پیش‌نمایش</button>
          {canPublish && entry.seq !== base && <button type="button" onClick={() => { setRestore(entry.seq); open("publish"); }}>بازگردانی</button>}
          {entry.seq !== 0 && entry.seq !== base && (removing === entry.seq
            ? <><button type="button" className="danger" disabled={form.pending} onClick={() => void remove(entry.seq)}>تأیید حذف</button>
              <button type="button" onClick={() => setRemoving(undefined)}>انصراف</button></>
            : <button type="button" className="danger" onClick={() => setRemoving(entry.seq)}>حذف</button>)}
          {entry.seq !== 0 && entry.seq === base && <span>نسخهٔ منتشرشدهٔ فعلی (قابل حذف نیست)</span>}
        </div>
      </article>)}
    {stage === "history" && notice && <p role="status">{notice}</p>}
    {stage === "exit" && <div className="clinic-admin-actions">
      <button type="button" onClick={back}>ادامه ویرایش</button>
      <button type="button" onClick={close}>خروج بدون ذخیره</button>
      <button type="button" disabled={form.pending} onClick={async () => { if (await save("draft")) close(); }}>ذخیره پیش‌نویس</button>
    </div>}
    {form.error && <p className="doctor-error" role="alert">{form.error}</p>}
  </PanelDialog>;
}
