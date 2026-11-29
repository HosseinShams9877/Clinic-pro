"use client";

// Inbox tabs and message detail interactions are shared by the private role panels.
import { useState, type ReactNode } from "react";
import { dateShort } from "@/core/i18n/civil-date";
import { faNumber } from "@/core/i18n/numbers";
import type { PanelMessage } from "@/modules/panels/types/records";
import { PanelTabs } from "./PanelFilters";
import { PanelFacts } from "./PanelFacts";

export const UnreadDot = () => <span className="patient-unread" role="img" aria-label="خوانده‌نشده" />;

export function MessageInbox({ messages, action, staff = false }: {
  messages: PanelMessage[]; action: (message: PanelMessage) => ReactNode; staff?: boolean;
}) {
  const [tab, setTab] = useState<"unread" | "read">("unread");
  const unread = messages.filter((row) => !row.read).length;
  const rows = messages.filter((row) => row.read === (tab === "read"));
  const subject = (row: PanelMessage) => <>{!row.read && <UnreadDot />}{row.title}</>;
  return <>
    <PanelTabs tabs={[["unread", <>خوانده‌نشده <span>{faNumber(unread)}</span></>], ["read", "خوانده‌شده"]]}
      value={tab} setValue={setTab} className="office-voice-tabs patient-message-tabs" label="وضعیت پیام" />
    <section className={staff ? "office-board" : "patient-card patient-message-list"} aria-live="polite">
      {rows.length ? <>
        <div className="patient-lab-table"><table><thead><tr>
          {["موضوع پیام", "ارسال‌کننده", "تاریخ", "عملیات"].map((label) => <th key={label} scope="col">{label}</th>)}
        </tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td><strong>{subject(row)}</strong></td>
          <td>{row.sender}</td><td>{dateShort(row.date)}</td><td>{action(row)}</td></tr>)}</tbody></table></div>
        <div className="patient-lab-cards">{rows.map((row) => <article key={row.id}>
          {staff ? <strong>{subject(row)}</strong> : <h2>{subject(row)}</h2>}
          <p>{row.sender} · {dateShort(row.date)}</p>{action(row)}
        </article>)}</div>
      </> : <p className="office-empty">{tab === "read" ? "پیام خوانده‌شده‌ای وجود ندارد." : "پیام خوانده‌نشده‌ای وجود ندارد."}</p>}
    </section>
  </>;
}

export function MessageBody({ message, back }: { message: PanelMessage; back: ReactNode }) {
  return <>
    <PanelFacts items={[["فرستنده", message.sender], ["تاریخ", dateShort(message.date)]]} />
    <p className="staff-message-body">{message.text}</p>
    <div className="patient-lab-actions">
      {message.path && <a className="patient-lab-button" href={message.path}>{message.action}</a>}{back}
    </div>
  </>;
}
