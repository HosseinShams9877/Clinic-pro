"use client";

// The workspace coordinates the selected fragment and the personnel-request dialog.
import { useState } from "react";
import { PanelNav, usePanelSection } from "@/components/panel/PanelNav";
import { PanelContent } from "@/components/panel/PanelContent";
import { PanelDialog } from "@/components/panel/PanelDialog";
import { MessageBody, MessageInbox, UnreadDot } from "@/components/panel/MessageInbox";
import { ThreadBody } from "@/components/panel/ThreadBody";
import type { PanelMessage } from "@/modules/panels/types/records";
import type { PersonnelActionFor } from "../types";
import { usePersonnelMutation, usePersonnelPanel } from "../queries/panel";
import { personnelLinks } from "../content/navigation";
import type { PersonnelAction } from "../types";
import { ShiftSchedule } from "./ShiftSchedule";
import { StaffRequestDialog, StaffRequests } from "./StaffRequests";
import { StaffPayroll } from "./StaffPayroll";
import { StaffProfile } from "./StaffProfile";
import { StaffFiles } from "./StaffFiles";
import { StaffLunch } from "./StaffLunch";

export function PersonnelWorkspace() {
  const { data, error } = usePersonnelPanel();
  const mutation = usePersonnelMutation();
  const active = usePanelSection("#staff", personnelLinks.map((item) => item[2]));
  const [request, setRequest] = useState<PersonnelActionFor<"staffRequest">["type"]>();
  const [messageId, setMessageId] = useState<string>();
  const message = data.messages.find((row) => row.id === messageId);
  const latest = data.messages.find((row) => !row.read);
  const title = active === "#staff" ? "داشبورد پرسنل" : personnelLinks.find((item) => item[2] === active)?.[1];
  const submit = (payload: PersonnelAction, file?: File) => mutation.mutateAsync({ payload, file });
  const showMessage = (row: PanelMessage) => {
    setMessageId(row.id);
    if (!row.read) mutation.mutate({ payload: { action: "readMessage", id: row.id } });
  };
  return <div className="office-layout">
    <PanelNav role="پرسنل" links={personnelLinks} active={active} />
    <PanelContent className="office-main" section={active}>
      <header className="office-title staff-title"><h1 tabIndex={-1}>{title}</h1>
        {(active === "#staff" || active === "#staff/requests") && <button type="button" className="solid"
          onClick={() => setRequest("مرخصی")}>＋ درخواست جدید</button>}
      </header>
      {error && <p className="doctor-error" role="alert">{error.message}</p>}
      <div className="staff-content">
        {(active === "#staff" || active === "#staff/shifts") && <ShiftSchedule key={active} shifts={data.shifts}
          swap={active === "#staff/shifts" ? () => setRequest("جابه‌جایی شیفت") : undefined} />}
        {active === "#staff" && latest && <section className="office-board staff-message"><h2>پیام جدید</h2>
          <div className="staff-message-row"><div><strong><UnreadDot />{latest.title}</strong><p>{latest.text}</p></div>
            <button type="button" onClick={() => showMessage(latest)}>مشاهده پیام</button>
          </div></section>}
        {active === "#staff/messages" && <MessageInbox staff messages={data.messages} action={(row) =>
          <button type="button" onClick={() => showMessage(row)}>مشاهده پیام</button>} />}
        {active === "#staff/requests" && <StaffRequests rows={data.requests} />}
        {active === "#staff/payroll" && <StaffPayroll data={data} advance={() => setRequest("مساعده")} />}
        {active === "#staff/profile" && <StaffProfile profile={data.profile} documents={data.documents} correct={() => setRequest("اصلاح اطلاعات")} />}
        {active === "#staff/files" && <StaffFiles rows={data.circulars} />}
        {active === "#staff/lunch" && <StaffLunch selection={data.lunch} submit={submit} />}
      </div>
    </PanelContent>
    {message && <PanelDialog title={message.title} className="staff-dialog" onClose={() => setMessageId(undefined)}>
      {message.thread ? <ThreadBody key={message.id} id={message.id} state={message.thread} recipient={data.profile.name} reply={submit}
        back={<button type="button" onClick={() => setMessageId(undefined)}>بازگشت به پیام‌ها</button>} />
        : <MessageBody message={message} back={<button type="button" onClick={() => setMessageId(undefined)}>بازگشت به پیام‌ها</button>} />}
      {mutation.error && <p className="doctor-error" role="alert">{mutation.error.message}</p>}
    </PanelDialog>}
    {request && <StaffRequestDialog key={request} initialType={request} fixed={active === "#staff/payroll" || active === "#staff/profile"}
      submit={submit} close={() => setRequest(undefined)} saved={() => {
        setRequest(undefined);
        window.location.hash = "#staff/requests";
      }} />}
  </div>;
}
