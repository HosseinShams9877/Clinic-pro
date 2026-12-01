"use client";

// The workspace switches fragment views and owns the quick-action dialogs.
import { useState } from "react";
import { PanelNav, usePanelSection } from "@/components/panel/PanelNav";
import { PanelContent } from "@/components/panel/PanelContent";
import { PanelIcon, type PanelIconName } from "@/components/panel/PanelIcon";
import { PanelToast, usePanelToast } from "@/components/panel/PanelToast";
import { SurgeryCalendar } from "@/components/panel/SurgeryCalendar";
import type { SubmitAction } from "@/components/panel/use-panel-form";
import { tehranDay } from "@/core/i18n/civil-date";
import type { DoctorAction } from "../types";
import { doctorLinks } from "../content/navigation";
import { useDoctorMutation, useDoctorPanel } from "../queries/panel";
import { SurgeryList } from "./SurgeryList";
import { DoctorVoices } from "./DoctorVoices";
import { VoiceRecorder } from "./VoiceRecorder";
import { DoctorFinance } from "./DoctorFinance";

const sections = doctorLinks.map((link) => link[2]);
const financeSections = ["#doctor/finance/pending", "#doctor/finance/balance", "#doctor/finance/settled"];

export function DoctorWorkspace() {
  const { data, error } = useDoctorPanel();
  const mutation = useDoctorMutation();
  const section = usePanelSection("#doctor", [...sections, ...financeSections]);
  const active = sections.slice(1).find((item) => section === item || section.startsWith(item + "/")) ?? "#doctor";
  const [quick, setQuick] = useState(false);
  const submit = (payload: DoctorAction, file?: File) => mutation.mutateAsync({ payload, file });
  const heading = active === "#doctor/finance" ? ["مالی", "wallet"] as const
    : active === "#doctor/voices" ? ["ویس‌ها", "mic"] as const
    : active === "#doctor/surgeries" ? ["جراحی‌های انجام‌شده", "scissors"] as const
    : ["داشبورد پزشک", "doctor"] as const;
  return (
    <div className="office-layout">
      <PanelNav role="پزشک" links={doctorLinks} active={active} />
      <PanelContent className="doctor-content" section={section}>
        <DoctorHeader key={section} heading={heading} submit={submit} voiceEnabled={active === "#doctor" || active === "#doctor/voices"}
          onQuick={active === "#doctor" ? () => setQuick(true) : undefined} />
        {error && <p className="doctor-error" role="alert">{error.message}</p>}
        {active === "#doctor" && <>
          <SurgeryCalendar rows={data.surgeries} submitBook={submit} types={data.doctors[0]?.types.length ? data.doctors[0].types : undefined}
            quick={quick ? { date: tehranDay(), onClose: () => setQuick(false) } : undefined} />
          <DoctorFinance data={data} dashboard section={section} />
        </>}
        {active === "#doctor/surgeries" && <SurgeryList rows={data.surgeries} />}
        {active === "#doctor/voices" && <DoctorVoices voices={data.voices} surgeries={data.surgeries} submit={submit} />}
        {active === "#doctor/finance" && <DoctorFinance key={section} data={data} section={section} />}
      </PanelContent>
    </div>
  );
}

function DoctorHeader({ heading, submit, voiceEnabled, onQuick }: {
  heading: readonly [string, PanelIconName]; submit: SubmitAction<DoctorAction>; voiceEnabled: boolean; onQuick?: () => void;
}) {
  const [recording, setRecording] = useState(false);
  const toast = usePanelToast();

  return <>
    <header className="doctor-top">
      <h1 tabIndex={-1}><span><PanelIcon name={heading[1]} stroke={1.8} /></span>{heading[0]}</h1>
      {voiceEnabled && <div>
        <button type="button" onClick={() => setRecording(true)}><PanelIcon name="mic" stroke={1.8} /> ارسال ویس</button>
        {onQuick && <button type="button" className="solid" onClick={onQuick}>＋ ثبت سریع جراحی</button>}
      </div>}
    </header>
    {recording && <VoiceRecorder submit={submit} close={() => setRecording(false)} saved={() => {
      setRecording(false);
      toast.show("ویس ثبت شد.");
    }} />}
    <PanelToast message={toast.notice} />
  </>;
}
