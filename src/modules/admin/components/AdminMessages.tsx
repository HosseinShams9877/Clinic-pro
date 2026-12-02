"use client";

import { useRef, useState } from "react";
import { PanelDialog } from "@/components/panel/PanelDialog";
import { DateFilters, inRange, PanelTabs, useDateRange } from "@/components/panel/PanelFilters";
import { PanelTable } from "@/components/panel/PanelTable";
import { ThreadBody, threadStatuses, threadTime } from "@/components/panel/ThreadBody";
import { usePanelForm, type SubmitAction } from "@/components/panel/use-panel-form";
import { dateShort, tehranDay } from "@/core/i18n/civil-date";
import { faNumber, faText, field, money, normalizedSearch } from "@/core/i18n/numbers";
import type { ThreadState } from "@/modules/panels/types/threads";
import type { AdminPanelAction, AdminPanelData } from "../types";

type Props = { data: AdminPanelData; submit: SubmitAction<AdminPanelAction> };
type Tab = ThreadState["status"] | "staff-requests";
type Recipient = AdminPanelData["recipients"][number];
type StaffRequest = AdminPanelData["requests"][number];
const recipients = { patient: "بیمار", personnel: "پرسنل" } as const;
const recipientLabel = (role: string) => role === "patient" ? recipients.patient : recipients.personnel;
const statuses = ["sent", "answered", "closed"] as const;

export function AdminMessages({ data, submit }: Props) {
  const [tab, setTab] = useState<Tab>("sent");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [selected, setSelected] = useState("");
  const [composing, setComposing] = useState(false);
  const [notice, setNotice] = useState("");
  const dates = useDateRange();
  const thread = data.threads.find((entry) => entry.id === selected);
  const query = normalizedSearch(search);
  const rows = dates.invalid ? [] : data.threads.filter((entry) => entry.status === tab &&
    (!role || role === entry.role) && (!query || [entry.subject, entry.name].some((value) => normalizedSearch(value).includes(query))) &&
    inRange(tehranDay(new Date(entry.date)), dates.range)).toSorted((a, b) => b.activity.localeCompare(a.activity));
  const staffCount = data.requests.filter((row) => requestStatus(row.status) === "pending").length;
  const tabRows: readonly [Tab, React.ReactNode][] = [
    ...statuses.map((status): [Tab, React.ReactNode] => [status,
      <>{threadStatuses[status]} <small>{faNumber(data.threads.filter((row) => row.status === status).length)}</small></>]),
    ["staff-requests", <>درخواست‌های پرسنل <small>{faNumber(staffCount)}</small></>],
  ];
  return <section className="clinic-account-page clinic-users">
    <div className="clinic-admin-actions">
      <button className="solid" type="button" onClick={() => setComposing(true)}>＋ پیام جدید</button>
    </div>
    <PanelTabs<Tab> tabs={tabRows} value={tab} setValue={setTab} className="clinic-user-tabs" label="درخواست‌ها و پیام‌ها" solid={false} />
    {tab === "staff-requests" ? <StaffRequestReview data={data.requests} submit={submit} /> : <>
      <div className="clinic-user-filters clinic-account-form clinic-thread-filters">
        <label>جست‌وجو<input type="search" placeholder="موضوع یا نام گیرنده" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        <label>نوع گیرنده<select value={role} onChange={(event) => setRole(event.target.value)}><option value="">همه</option>
          {Object.entries(recipients).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
        <DateFilters range={dates.range} setRange={dates.setRange} fromLabel="از تاریخ ارسال" toLabel="تا تاریخ ارسال" />
      </div>
      {dates.invalid ? <p role="alert" className="doctor-error">تاریخ پایان باید برابر یا بعد از تاریخ شروع باشد.</p> :
        rows.length ? <PanelTable mobileLabels headings={["موضوع", "گیرنده", "تاریخ ارسال", "آخرین فعالیت", "عملیات"]}
          rows={rows.map((row) => [row.subject, row.name + " · " + recipientLabel(row.role), threadTime(row.date), threadTime(row.activity),
            <button key="open" type="button" onClick={() => setSelected(row.id)}>مشاهده</button>])} />
          : <p className="office-empty">پیامی برای نمایش وجود ندارد.</p>}
    </>}
    {notice && <p role="status">{notice}</p>}
    {composing && <MessageComposer recipients={data.recipients} submit={submit} close={() => setComposing(false)}
      saved={(status, count) => {
        setComposing(false);
        setTab(status);
        setNotice("پیام به " + faNumber(count) + " گیرنده ارسال شد.");
      }} />}
    {thread && <PanelDialog title={thread.subject} className="clinic-thread-dialog" onClose={() => setSelected("")}>
      <ThreadBody id={thread.id} recipient={thread.name} state={thread}
        reply={async (action) => {
          const result = await submit(action);
          setTab("sent");
          return result;
        }} close={async (action) => {
          const result = await submit(action);
          setTab("closed");
          return result;
        }} back={<button type="button" onClick={() => setSelected("")}>بازگشت به پیام‌ها</button>} />
    </PanelDialog>}
  </section>;
}

function MessageComposer({ recipients: people, submit, close, saved }: {
  recipients: Recipient[]; submit: Props["submit"]; close: () => void;
  saved: (status: "sent" | "closed", count: number) => void;
}) {
  const [role, setRole] = useState("");
  const [search, setSearch] = useState("");
  const [selection, setSelection] = useState<{ recipientId?: string; position?: string; label: string }>();
  const lookup = useRef<HTMLInputElement>(null);
  const batch = useRef<{ identity: string; nonce: string }>(undefined);
  const form = usePanelForm(submit);
  const query = normalizedSearch(search);
  const eligible = people.filter((row) => row.role === role);
  const rows = eligible.filter((row) => normalizedSearch([row.name, row.phone, row.username].join(" ")).includes(query));
  const groups = role === "personnel" ? [...new Set(eligible.map((row) => row.position).filter(Boolean))].filter((position) =>
    normalizedSearch(position).includes(query)) : [];
  return <PanelDialog title="پیام جدید" className="clinic-thread-dialog" onClose={close}>
    <form className="clinic-account-form clinic-thread-form" onSubmit={async (event) => {
      event.preventDefault();
      const values = new FormData(event.currentTarget);
      if (!selection) { form.setError("گیرنده، موضوع، متن و امکان پاسخ را مشخص کنید."); return; }
      const canReply = field(values, "mode") === "reply";
      const payload = { action: "adminMessages" as const, recipientId: selection.recipientId, position: selection.position,
        subject: field(values, "subject"), body: field(values, "text"), canReply };
      const identity = JSON.stringify(payload);
      if (batch.current?.identity !== identity) batch.current = { identity, nonce: crypto.randomUUID() };
      const result = await form.run({ ...payload, nonce: batch.current.nonce });
      if (result) saved(canReply ? "sent" : "closed", Number(result.code) || 1);
    }}>
      <label>نوع گیرنده<select required value={role} onChange={(event) => {
        setRole(event.target.value); setSearch(""); setSelection(undefined);
      }}><option value="">انتخاب نوع گیرنده</option>
        {Object.entries(recipients).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
      {role && <div className="clinic-recipient-picker">
        <label>جست‌وجوی گیرنده<input ref={lookup} type="search" placeholder="نام یا شماره همراه" value={search}
          onChange={(event) => { setSearch(event.target.value); setSelection(undefined); }} /></label>
        {selection ? <p aria-live="polite">گیرنده: {selection.label}</p> :
          <div className="clinic-recipient-results">
            {groups.map((position) => <button key={position} type="button" onClick={() => {
              setSelection({ position, label: "همهٔ " + position }); lookup.current?.focus();
            }}>همهٔ {position} · {faNumber(eligible.filter((row) => row.position === position).length)} نفر</button>)}
            {rows.map((row) => <button key={row.id} type="button" onClick={() => {
              setSelection({ recipientId: row.id, label: row.name }); lookup.current?.focus();
            }}>{row.name}{row.position && " · " + row.position}{row.phone && " · " + faText(row.phone.slice(-4))}</button>)}
            {!groups.length && !rows.length && <p>گیرنده‌ای یافت نشد.</p>}
          </div>}
      </div>}
      <label>موضوع<input name="subject" required maxLength={120} /></label>
      <label>متن پیام<textarea name="text" required maxLength={4000} rows={4} /></label>
      <fieldset><legend>امکان پاسخ</legend>
        <label className="clinic-admin-check"><input name="mode" type="radio" value="reply" required />گیرنده می‌تواند پاسخ دهد</label>
        <label className="clinic-admin-check"><input name="mode" type="radio" value="notice" />فقط برای اطلاع‌رسانی</label>
        <small>پس از ارسال، پیام اطلاع‌رسانی خودکار بسته می‌شود.</small>
      </fieldset>
      <p className="doctor-error" role="alert">{form.error}</p>
      <footer><button type="button" onClick={close}>انصراف</button><button className="solid" disabled={form.pending}>ارسال پیام</button></footer>
    </form>
  </PanelDialog>;
}

const requestLabels = { pending: "در انتظار بررسی", approved: "تأییدشده", rejected: "ردشده" } as const;
type RequestStatus = keyof typeof requestLabels;
function requestStatus(status: string): RequestStatus {
  if (status === "approved" || status === "confirmed") return "approved";
  return status === "rejected" ? "rejected" : "pending";
}

function StaffRequestReview({ data, submit }: { data: StaffRequest[]; submit: Props["submit"] }) {
  const [tab, setTab] = useState<RequestStatus>("pending");
  const [selected, setSelected] = useState("");
  const form = usePanelForm(submit);
  const request = data.find((row) => row.id === selected);
  const rows = data.filter((row) => requestStatus(row.status) === tab);
  const close = () => { setSelected(""); form.setError(""); };
  return <div className="clinic-account-form">
    <PanelTabs<RequestStatus> tabs={(Object.keys(requestLabels) as RequestStatus[]).map((key) => [key,
      <>{key === "pending" ? "در حال بررسی" : requestLabels[key]} <small>{faNumber(data.filter((row) =>
        requestStatus(row.status) === key).length)}</small></>])} value={tab} setValue={setTab}
      className="clinic-user-tabs" label="وضعیت درخواست" solid={false} />
    {rows.length ? <PanelTable mobileLabels headings={["پرسنل", "نوع درخواست", "تاریخ ثبت", "وضعیت", "عملیات"]}
      rows={rows.map((row) => [row.name, row.type, dateShort(row.date), requestLabels[requestStatus(row.status)],
        <button key="details" type="button" onClick={() => setSelected(row.id)}>{tab === "pending" ? "بررسی" : "جزئیات"}</button>])} />
      : <p className="office-empty">درخواستی در این وضعیت نیست.</p>}
    {request && <PanelDialog title="بررسی درخواست پرسنل" onClose={close} className="clinic-thread-dialog">
      <p><strong>{request.name}</strong> · {request.type} · {requestLabels[requestStatus(request.status)]}</p>
      <p>{request.details.amount ? money(request.details.amount) : request.details.from
        ? [dateShort(request.details.from), request.details.to && dateShort(request.details.to)].filter(Boolean).join(" تا ")
        : request.details.field || "—"}</p>
      {request.details.note && <p>{request.details.note}</p>}
      {request.adminResponse && <p>{request.adminResponse}</p>}
      {requestStatus(request.status) === "pending" && <form className="clinic-account-form clinic-thread-form" onSubmit={async (event) => {
        event.preventDefault();
        const trigger = (event.nativeEvent as SubmitEvent).submitter;
        if (!(trigger instanceof HTMLButtonElement)) return;
        const status = trigger.value === "rejected" ? "rejected" : "approved";
        const response = field(new FormData(event.currentTarget), "response");
        if (status === "rejected" && !response) { form.setError("علت رد درخواست را بنویسید."); return; }
        if (await form.run({ action: "adminRequest", id: request.id, status, response })) close();
      }}>
        <label>توضیح برای پرسنل<textarea name="response" maxLength={500} rows={3} /></label>
        <p className="doctor-error" role="alert">{form.error}</p>
        <footer><button className="solid" disabled={form.pending} value="approved">تأیید درخواست</button>
          <button disabled={form.pending} value="rejected">رد درخواست</button></footer>
      </form>}
    </PanelDialog>}
  </div>;
}
