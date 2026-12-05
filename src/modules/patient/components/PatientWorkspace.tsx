"use client";

// Fragment navigation and the interactive cards share the patient query cache.
import { useEffect, useState, useRef } from "react";
import { PanelNav, usePanelSection } from "@/components/panel/PanelNav";
import { PanelContent } from "@/components/panel/PanelContent";
import { PanelIcon } from "@/components/panel/PanelIcon";
import { MessageBody, MessageInbox, UnreadDot } from "@/components/panel/MessageInbox";
import { ThreadBody } from "@/components/panel/ThreadBody";
import { dateShort } from "@/core/i18n/civil-date";
import { PatientBankCredit } from "@/modules/loan/components/PatientBankCredit";
import type { PanelMessage } from "@/modules/panels/types/records";
import { patientLinks } from "../content/navigation";
import { usePatientMutation, usePatientPanel } from "../queries/panel";
import type { PatientAction } from "../types";
import { PatientAppointments } from "./PatientAppointments";
import { PatientLabs } from "./PatientLabs";
import { PatientAccount } from "./PatientAccount";
import { PatientLoan } from "./PatientLoan";
import { PatientRewards } from "./PatientRewards";
import { PatientSurvey } from "./PatientSurvey";

const sections = [...patientLinks.map((item) => item[2]), "#patient-reward-offers"] as const;
const detailSections = ["#patient-messages", "#patient-tests"];
const messageLink = (row: PanelMessage) => <a className="patient-message-link" href={"#patient-messages/" + row.id}>مشاهده پیام</a>;

export function PatientWorkspace() {
  const { data, error } = usePatientPanel();
  const change = usePatientMutation();
  const { mutate } = change;
  const section = usePanelSection("#patient", sections, detailSections);
  const active = section === "#patient-reward-offers" ? "#patient-rewards" :
    patientLinks.map((item) => item[2]).find((item) => section === item || section.startsWith(item + "/")) ?? "#patient";
  const [surveyOpen, setSurveyOpen] = useState(false);
  const [surveyNotice, setSurveyNotice] = useState("");
  const [loanTitle, setLoanTitle] = useState("درخواست وام من");
  const mark = useRef("");
  const message = data.messages.find((row) => section === "#patient-messages/" + row.id);
  const latest = data.messages.find((row) => !row.read) ?? data.messages[0];
  useEffect(() => {
    if (!message || message.read) { mark.current = ""; return; }
    if (message && !message.read && mark.current !== message.id) {
      mark.current = message.id;
      mutate({ payload: { action: "readMessage", id: message.id } });
    }
  }, [message, mutate]);
  const submit = (payload: PatientAction, file?: File) => change.mutateAsync({ payload, file });
  const title = active === "#patient" ? "سلام " + data.profile.displayName + "، خوش آمدید" :
    active === "#patient-messages" ? (message ? "جزئیات پیام" : "پیام‌های من") :
    active === "#patient-loans" ? loanTitle : patientLinks.find((link) => link[2] === active)?.[1];
  return <>
    <PanelNav patient active={active} links={patientLinks} role="پنل بیمار" />
    <PanelContent className="patient-main" section={active}>
      <header className="patient-welcome"><h1 tabIndex={-1}>{title}</h1></header>
      {error && <p className="doctor-error" role="alert">{error.message}</p>}
      {active === "#patient" && <>
        {latest && <section className="patient-card"><h2><span className="patient-icon"><PanelIcon name="mail" /></span>
          {latest.read ? "پیام‌ها" : "پیام جدید"}</h2><div className="patient-message-row">
          <p>{!latest.read && <UnreadDot />}<strong>{latest.title}</strong> <time dateTime={latest.date}>{dateShort(latest.date)}</time></p>
          {messageLink(latest)}
        </div></section>}
        {!data.survey && <section className="patient-card patient-survey">
          <span className="patient-survey-icon"><PanelIcon name="chat" /></span>
          <div><h2>نظر شما به بهتر شدن خدمات کمک می‌کند</h2><p>تجربه‌تان از جراحی در مرکز خیرخواه را با ما در میان بگذارید.</p></div>
          <button type="button" onClick={() => setSurveyOpen(true)}>شرکت در نظرسنجی</button>
        </section>}
        {surveyNotice && <p className="patient-account-status" role="status">{surveyNotice}</p>}
        <PatientLabs labs={data.labs} dashboard />
      </>}
      {active === "#patient-appointments" && <PatientAppointments rows={data.referrals} patient={data.profile.displayName} submit={submit} />}
      {active === "#patient-tests" && <PatientLabs labs={data.labs} activeId={section.split("/")[1]} />}
      {active === "#patient-messages" && <div className="patient-inbox-view">
        {message ? <article className="patient-card patient-message-detail">
          <h2>{message.title}</h2>{message.thread ?
            <ThreadBody key={message.id} id={message.id} state={message.thread} recipient={data.profile.displayName} reply={submit}
              back={<a className="patient-lab-back" href="#patient-messages">بازگشت به پیام‌ها</a>} />
            : <MessageBody message={message} back={<a className="patient-lab-back" href="#patient-messages">بازگشت به پیام‌ها</a>} />}
          {change.error && <p className="doctor-error" role="alert">{change.error.message}</p>}
        </article> : <MessageInbox messages={data.messages} action={messageLink} />}
      </div>}
      {active === "#patient-loans" && <>
        <PatientBankCredit referrals={data.referrals} />
        <PatientLoan data={data} submit={submit} onTitle={setLoanTitle} />
      </>}
      {active === "#patient-account" && <PatientAccount data={data} submit={submit} />}
      {active === "#patient-rewards" && <PatientRewards points={data.profile.points} rows={data.points} submit={submit}
        rules={data.clubRules} campaigns={data.campaigns} />}
      {surveyOpen && <PatientSurvey submit={submit} close={() => setSurveyOpen(false)} saved={() => {
        setSurveyOpen(false);
        setSurveyNotice("نظر شما ثبت شد.");
      }} />}
    </PanelContent>
  </>;
}
