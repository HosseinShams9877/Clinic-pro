"use client";

import { useRef, useState, type ReactNode } from "react";
import { field } from "@/core/i18n/numbers";
import type { CloseThreadAction, ReplyThreadAction, ThreadState } from "@/modules/panels/types/threads";
import { usePanelForm, type SubmitAction } from "./use-panel-form";

export const threadStatuses = { sent: "ارسال‌شده", answered: "پاسخ داده‌شده", closed: "بسته‌شده" } as const;
const timeFormat = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Tehran" });
export const threadTime = (value: string) => timeFormat.format(new Date(value));

export function ThreadBody({ id, state, recipient, reply, close, back }: {
  id: string; state: ThreadState; recipient: string; reply: SubmitAction<ReplyThreadAction>;
  close?: SubmitAction<CloseThreadAction>; back: ReactNode;
}) {
  const form = usePanelForm<ReplyThreadAction | CloseThreadAction>((payload) =>
    payload.action === "replyThread" ? reply(payload) : (close?.(payload) ?? Promise.resolve({})));
  const [confirm, setConfirm] = useState(false);
  const lastReply = useRef<{ body: string; nonce: string }>(undefined);
  const open = state.canReply && state.status !== "closed";
  return <div className="clinic-thread">
    <div className="clinic-thread-meta">
      <span>{close ? "گیرنده · " + recipient : "فرستنده · مرکز جراحی خیرخواه"}</span>
      <span className="clinic-thread-status">{state.canReply ? threadStatuses[state.status] : "فقط برای اطلاع‌رسانی"}</span>
    </div>
    <div className="clinic-thread-events">
      {state.events.map((event, index) => <article key={event.nonce ?? index} data-side={event.side}>
        <header><strong>{event.side === "admin" ? "مدیریت مرکز خیرخواه" : recipient}</strong>
          <time dateTime={event.date}>{threadTime(event.date)}</time></header>
        <p>{event.text}</p>
      </article>)}
    </div>
    {open ? <form className="clinic-account-form clinic-thread-form" onSubmit={async (event) => {
      event.preventDefault();
      const element = event.currentTarget;
      const body = field(new FormData(element), "text");
      if (!body) { form.setError("متن پاسخ را وارد کنید."); return; }
      const nonce = lastReply.current?.body === body ? lastReply.current.nonce : crypto.randomUUID();
      lastReply.current = { body, nonce };
      if (await form.run({ action: "replyThread", id, body, nonce })) {
        element.reset();
        lastReply.current = undefined;
        setConfirm(false);
      }
    }}>
      <label>پاسخ<textarea name="text" rows={3} maxLength={4000} required /></label>
      <p role="alert" className="doctor-error">{form.error}</p>
      <footer>
        <button className="solid" disabled={form.pending}>ارسال پاسخ</button>
        {close && <button type="button" disabled={form.pending} onClick={() => {
          if (!confirm) { setConfirm(true); return; }
          void form.run({ action: "closeThread", id });
        }}>{confirm ? "تأیید بستن گفت‌وگو" : "بستن گفت‌وگو"}</button>}
      </footer>
    </form> : <footer>{back}</footer>}
  </div>;
}
