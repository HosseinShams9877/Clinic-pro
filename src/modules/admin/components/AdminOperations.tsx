"use client";

import { useState } from "react";
import { PanelDialog } from "@/components/panel/PanelDialog";
import { PanelFacts } from "@/components/panel/PanelFacts";
import { PanelPassword } from "@/components/panel/PanelPassword";
import { PanelTable } from "@/components/panel/PanelTable";
import { PanelTabs } from "@/components/panel/PanelFilters";
import { PersianDateField } from "@/components/panel/PersianDateField";
import { usePanelForm, type SubmitAction } from "@/components/panel/use-panel-form";
import { dateShort, shiftDays, tehranDay, timestampDay, weekdays, weekStart } from "@/core/i18n/civil-date";
import { faNumber, field, normalizedSearch } from "@/core/i18n/numbers";
import { shiftAction, campaignAction, clubRulesAction } from "../schemas/actions";
import type { AdminActionFor, AdminPanelData, AdminPanelAction } from "../types";
import { ClubAudiences } from "./ClubAudiences";

type Props = { data: AdminPanelData; submit: SubmitAction<AdminPanelAction> };

export function AdminAccount({ data }: Pick<Props, "data">) {
  const user = data.users.find((row) => row.id === data.actor.id);
  return <section className="clinic-account-page">
    <section className="clinic-account-card"><h2>مشخصات حساب</h2>
      <dl><div><dt>نام و نام خانوادگی</dt><dd>{data.actor.name}</dd></div>
        <div><dt>نام کاربری</dt><dd><bdi>{user?.username}</bdi></dd></div><div><dt>نقش</dt><dd>ادمین</dd></div></dl>
      <PanelPassword />
    </section>
  </section>;
}

const shiftLabels = { morning: "صبح", evening: "عصر", night: "شب", rest: "استراحت" } as const;

export function AdminShifts({ data, submit }: Props) {
  const [tab, setTab] = useState<"schedule" | "groups">("schedule");
  const [selected, setSelected] = useState("");
  const [week, setWeek] = useState(() => weekStart(tehranDay()));
  const [day, setDay] = useState(tehranDay);
  const [notice, setNotice] = useState("");
  const [type, setType] = useState("morning");
  const [group, setGroup] = useState<AdminPanelData["groups"][number] | "new">();
  const [remove, setRemove] = useState<AdminPanelData["groups"][number]>();
  const [preview, setPreview] = useState<AdminActionFor<"adminShifts">>();
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const form = usePanelForm(submit);
  const dates = weekdays.map((_, index) => shiftDays(week, index));
  const shifts = new Map(data.shifts.map((shift) => [shift.personnelId + "/" + shift.date, shift]));
  return <section className="clinic-account-page clinic-users">
    <PanelTabs tabs={[["schedule", "برنامه شیفت"], ["groups", "گروه‌های شیفت"]]} value={tab}
      setValue={(value) => { setTab(value); form.setError(""); }} label="شیفت‌بندی" className="clinic-user-tabs" />
    {tab === "schedule" ? <section className="clinic-account-card clinic-account-form">
      <form className="clinic-account-form" onSubmit={(event) => {
        event.preventDefault();
        const values = new FormData(event.currentTarget);
        const selection = data.groups.find((row) => row.id === selected);
        const checked = shiftAction.safeParse({ action: "adminShifts", type, personnelIds: selection?.value.members ?? [selected],
          date: field(values, "date"), start: field(values, "start") || undefined, end: field(values, "end") || undefined });
        if (!checked.success) { form.setError("پرسنل، تاریخ و ساعت شیفت را بررسی کنید."); return; }
        form.setError("");
        setPreview(checked.data);
      }}>
        <label>پرسنل یا گروه<select required value={selected} onChange={(event) => setSelected(event.target.value)}>
          <option value="">انتخاب پرسنل یا گروه</option>
          <optgroup label="پرسنل">{data.staff.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</optgroup>
          <optgroup label="گروه‌ها">{data.groups.map((row) => <option key={row.id} value={row.id}>{row.value.name}</option>)}</optgroup>
        </select></label>
        <PersianDateField name="date" label="تاریخ شیفت" value={day} onChange={setDay} optional={false} />
        <label>نوع شیفت<select value={type} onChange={(event) => setType(event.target.value)}>
          {Object.entries(shiftLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
        {type !== "rest" && <div className="clinic-admin-actions">
          <label>ساعت ورود<input name="start" type="time" required value={start} onChange={(event) => setStart(event.target.value)} /></label>
          <label>ساعت خروج<input name="end" type="time" required value={end} onChange={(event) => setEnd(event.target.value)} /></label>
        </div>}
        <p role="alert" className="doctor-error">{form.error}</p>
        <footer><button className="solid" disabled={form.pending}>مرور و انتشار</button></footer>
      </form>
      <p role="status">{notice}</p>
      <div className="clinic-admin-actions">
        <h2>برنامه هفته</h2>
        <button type="button" onClick={() => setWeek(shiftDays(week, -7))}>هفته قبل</button>
        <button type="button" onClick={() => setWeek(weekStart(tehranDay()))}>هفته جاری</button>
        <button type="button" onClick={() => setWeek(shiftDays(week, 7))}>هفته بعد</button>
      </div>
      {data.staff.length ? <PanelTable className="clinic-shift-matrix" headings={["پرسنل", ...dates.map((date, index) =>
        weekdays[index] + " · " + dateShort(date))]} rows={data.staff.map((row) => [row.name, ...dates.map((date) => {
          const shift = shifts.get(row.id + "/" + date);
          return <button key={date} type="button" aria-label={row.name + "، " + dateShort(date)}
            onClick={() => {
              setSelected(row.id); setDay(date); setType(shift?.type ?? "morning");
              setStart(shift?.startTime ?? ""); setEnd(shift?.endTime ?? "");
            }}>
            {shift ? (shiftLabels[shift.type as keyof typeof shiftLabels] ?? shift.type) : "—"}
            {shift?.startTime && shift.endTime && <small><bdi>{shift.startTime} – {shift.endTime}</bdi></small>}
          </button>;
        })])} /> : <p className="office-empty">پرسنلی برای شیفت‌بندی ثبت نشده است.</p>}
    </section> : <section className="clinic-account-card">
      <button className="solid" type="button" onClick={() => setGroup("new")}>＋ گروه جدید</button>
      {data.groups.map((row) => <details key={row.id}>
        <summary>{row.value.name} · {faNumber(row.value.members.length)} نفر</summary>
        <p>{data.staff.filter(({ id }) => row.value.members.includes(id)).map(({ name }) => name).join("، ") || "بدون عضو"}</p>
        <div className="clinic-admin-actions"><button type="button" onClick={() => setGroup(row)}>ویرایش اعضا</button>
          <button type="button" onClick={() => { form.setError(""); setRemove(row); }}>حذف گروه</button></div>
      </details>)}
    </section>}
    {group && <PanelDialog title={group === "new" ? "گروه جدید" : "ویرایش اعضا"} onClose={() => { setGroup(undefined); form.setError(""); }}>
      <form onSubmit={async (event) => {
        event.preventDefault();
        const values = new FormData(event.currentTarget);
        const members = values.getAll("member").map(String);
        if (await form.run({ action: "adminShiftGroup", id: group === "new" ? undefined : group.id, name: field(values, "name"), members })) {
          setGroup(undefined);
        }
      }}>
        <label>نام گروه<input name="name" required maxLength={80} defaultValue={group === "new" ? "" : group.value.name} /></label>
        {data.staff.map((row) => <label key={row.id} className="clinic-admin-check">
          <input type="checkbox" name="member" value={row.id} defaultChecked={group !== "new" && group.value.members.includes(row.id)} />{row.name}
        </label>)}
        <p className="doctor-error" role="alert">{form.error}</p>
        <button className="solid" disabled={form.pending}>ذخیره گروه</button>
      </form>
    </PanelDialog>}
    {remove && <PanelDialog title="حذف گروه شیفت" onClose={() => { setRemove(undefined); form.setError(""); }}>
      <p>گروه «{remove.value.name}» از امروز حذف می‌شود. برنامه‌های منتشرشده حفظ می‌شوند.</p>
      <p role="alert" className="doctor-error">{form.error}</p>
      <footer className="clinic-admin-actions"><button type="button" onClick={() => setRemove(undefined)}>انصراف</button>
        <button type="button" className="solid" disabled={form.pending} onClick={async () => {
          if (await form.run({ action: "adminShiftGroupDelete", id: remove.id })) {
            if (selected === remove.id) setSelected("");
            setRemove(undefined); setNotice("گروه حذف شد.");
          }
        }}>حذف گروه</button></footer>
    </PanelDialog>}
    {preview && <PanelDialog title="مرور و انتشار برنامه" onClose={() => { setPreview(undefined); form.setError(""); }}>
      <PanelFacts items={[["تاریخ شیفت", dateShort(preview.date)], ["نوع شیفت", shiftLabels[preview.type]],
        ["ساعت", preview.start && preview.end ? preview.start + " – " + preview.end : "—"]]} />
      <PanelTable headings={["پرسنل", "شیفت قبلی", "شیفت جدید"]} mobileLabels rows={data.staff
        .filter((row) => preview.personnelIds.includes(row.id)).map((row) => {
          const old = shifts.get(row.id + "/" + preview.date)?.type;
          return [row.name, old ? shiftLabels[old as keyof typeof shiftLabels] ?? old : "—", shiftLabels[preview.type]];
        })} />
      <p role="alert" className="doctor-error">{form.error}</p>
      <footer className="clinic-admin-actions"><button type="button" onClick={() => setPreview(undefined)}>بازگشت</button>
        <button type="button" className="solid" disabled={form.pending} onClick={async () => {
          if (await form.run(preview)) { setNotice("برنامه شیفت منتشر شد."); setPreview(undefined); }
        }}>انتشار برنامه</button></footer>
    </PanelDialog>}
  </section>;
}

const campaignTypes = { survey: "دعوت به نظرسنجی", notice: "اطلاع‌رسانی", visit: "دعوت به رویداد", occasion: "تبریک و مناسبت",
  discount: "معرفی مزیت", custom: "پیام دلخواه" } as const;

export function AdminClub({ data, submit }: Props) {
  const [tab, setTab] = useState<"campaigns" | "audiences" | "rules">("campaigns");
  const [selected, setSelected] = useState<AdminPanelData["campaigns"][number] | "new">();
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState("");
  const [status, setStatus] = useState("");
  const [notice, setNotice] = useState("");
  const form = usePanelForm(submit);
  const current = selected && selected !== "new" ? selected.value : undefined;
  const visible = data.campaigns.filter(({ value }) => normalizedSearch(value.title).includes(normalizedSearch(search)) &&
    (!kind || value.kind === kind) && (!status || value.published === (status === "sent")));
  return <section className="clinic-account-page clinic-users">
    <PanelTabs tabs={[["campaigns", "کمپین‌ها"], ["audiences", "مخاطبان"], ["rules", "قوانین امتیاز"]]} value={tab}
      setValue={(value) => { setTab(value); form.setError(""); }} label="باشگاه مشتریان" className="clinic-user-tabs" />
    <p role="status">{notice}</p>
    {tab === "campaigns" ? <section className="clinic-account-card clinic-account-form">
      {data.access.adminCampaign && <footer><button type="button" className="solid" onClick={() => setSelected("new")}>کمپین جدید</button></footer>}
      <div className="clinic-user-filters">
        <label>جست‌وجو<input type="search" placeholder="عنوان کمپین" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        <label>نوع<select value={kind} onChange={(event) => setKind(event.target.value)}><option value="">همه</option>
          {Object.entries(campaignTypes).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
        <label>وضعیت<select value={status} onChange={(event) => setStatus(event.target.value)}><option value="">همه</option>
          <option value="draft">پیش‌نویس</option><option value="sent">ارسال‌شده</option></select></label>
      </div>
      {visible.length ? <PanelTable mobileLabels headings={["عنوان", "نوع", "کانال", "مخاطبان", "زمان ارسال", "وضعیت", "اقدام"]}
        rows={visible.map((row) => [row.value.title, campaignTypes[row.value.kind], "داخل پنل",
          row.value.recipientCount !== undefined ? faNumber(row.value.recipientCount) :
            row.value.targetIds.length ? faNumber(row.value.targetIds.length) : "همه بیماران",
          row.value.publishedAt ? timestampDay(row.value.publishedAt) : dateShort(row.value.from),
          row.value.published ? "ارسال‌شده" : "پیش‌نویس", <button key="edit" type="button" onClick={() => setSelected(row)}>
            {row.value.published || !data.access.adminCampaign ? "مشاهده" : "ادامه ویرایش"}</button>])} />
        : <p className="office-empty">کمپینی پیدا نشد.</p>}
    </section> : tab === "audiences" ? <ClubAudiences data={data} submit={submit} /> : <form className="clinic-account-card clinic-account-form" onSubmit={async (event) => {
      event.preventDefault();
      const fields = new FormData(event.currentTarget);
      const parsed = clubRulesAction.safeParse({ action: "adminClubRules", survey: Number(fields.get("survey")),
        visit: Number(fields.get("visit")), discount: Number(fields.get("discount")) });
      if (!parsed.success) { form.setError("مقادیر امتیاز را بررسی کنید."); return; }
      if (await form.run(parsed.data)) setNotice("قوانین امتیاز ذخیره شد.");
    }}>
      <label>امتیاز نظرسنجی<input type="number" name="survey" min={0} required defaultValue={data.rules.survey} /></label>
      <label>امتیاز مراجعه<input type="number" name="visit" min={0} required defaultValue={data.rules.visit} /></label>
      <label>امتیاز مورد نیاز برای کد تخفیف<input type="number" name="discount" min={1} required defaultValue={data.rules.discount} /></label>
      <p className="doctor-error" role="alert">{form.error}</p>
      <footer><button className="solid" disabled={form.pending}>ذخیره قوانین</button></footer>
    </form>}
    {selected && <PanelDialog title={selected === "new" ? "کمپین جدید" : selected.value.title} onClose={() => { setSelected(undefined); form.setError(""); }}>
      {current && (current.published || !data.access.adminCampaign) ? <PanelFacts items={[
        ["نوع", campaignTypes[current.kind]], ["متن پیام", current.summary], ["شروع کمپین", dateShort(current.from)],
        ["پایان کمپین", dateShort(current.to)], ["امتیاز", faNumber(current.points)], ["درصد تخفیف", faNumber(current.discount)],
      ]} /> : <form onSubmit={async (event) => {
        event.preventDefault();
        const values = new FormData(event.currentTarget);
        const trigger = (event.nativeEvent as SubmitEvent).submitter;
        const publish = trigger instanceof HTMLButtonElement && trigger.value === "publish";
        const audience = field(values, "audience");
        const group = data.audiences.find((row) => row.id === audience);
        const targetIds = audience === "existing" ? current?.targetIds ?? [] : group?.value.patientIds ?? [];
        const parsed = campaignAction.safeParse({ action: "adminCampaign", id: selected === "new" ? undefined : selected.id,
          title: field(values, "title"), summary: field(values, "summary"), from: field(values, "from"), to: field(values, "to"),
          kind: field(values, "kind"), points: Number(values.get("points")), discount: Number(values.get("discount")), targetIds, publish });
        if (!parsed.success) { form.setError("مشخصات و تاریخ کمپین را بررسی کنید."); return; }
        if (await form.run(parsed.data)) { setSelected(undefined); setNotice(publish ? "کمپین ارسال شد." : "پیش‌نویس ذخیره شد."); }
      }}>
        <label>عنوان کمپین<input name="title" maxLength={100} required defaultValue={current?.title} /></label>
        <label>نوع کمپین<select name="kind" defaultValue={current?.kind ?? "notice"}>
          {Object.entries(campaignTypes).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
        <label>مخاطبان<select name="audience" defaultValue={current?.targetIds.length ? "existing" : ""}>
          <option value="">همه بیماران</option>
          {current?.targetIds.length ? <option value="existing">مخاطبان ذخیره‌شده</option> : null}
          {data.audiences.map((row) => <option key={row.id} value={row.id}>{row.value.name}</option>)}
        </select></label>
        <label>متن پیام<textarea name="summary" maxLength={2000} required defaultValue={current?.summary} /></label>
        <PersianDateField name="from" label="شروع کمپین" defaultValue={current?.from} optional={false} />
        <PersianDateField name="to" label="پایان کمپین" defaultValue={current?.to} optional={false} />
        <label>امتیاز<input type="number" name="points" min={0} max={10000} defaultValue={current?.points ?? 0} /></label>
        <label>درصد تخفیف<input type="number" name="discount" min={0} max={100} defaultValue={current?.discount ?? 0} /></label>
        <p className="doctor-error" role="alert">{form.error}</p>
        <footer><button disabled={form.pending}>ذخیره پیش‌نویس</button>
          {data.access.adminCampaignPublish && <button className="solid" value="publish" disabled={form.pending}>تأیید ارسال کمپین</button>}</footer>
      </form>}
    </PanelDialog>}
  </section>;
}
