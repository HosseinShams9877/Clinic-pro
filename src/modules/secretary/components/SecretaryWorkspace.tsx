"use client";

// The URL fragment selects the calendar, pending voices, or archive.
import { PanelNav, usePanelSection } from "@/components/panel/PanelNav";
import { PanelContent } from "@/components/panel/PanelContent";
import { SurgeryCalendar } from "@/components/panel/SurgeryCalendar";
import { secretaryLinks } from "../content/navigation";
import { useSecretaryMutation, useSecretaryPanel } from "../queries/panel";
import type { SecretaryAction } from "../types";
import { VoiceQueue } from "./VoiceQueue";

const sections = [...secretaryLinks.map((link) => link[2]), "#office/voices/archive"];

export function SecretaryWorkspace() {
  const section = usePanelSection("#office", sections);
  const { data, error } = useSecretaryPanel();
  const mutation = useSecretaryMutation();
  const submit = (payload: SecretaryAction, file?: File) => mutation.mutateAsync({ payload, file });
  const calendar = section === "#office/appointments";
  const archive = section === "#office/voices/archive";
  const active = archive ? "#office/voices" : section;
  return <div className="office-layout">
    <PanelNav links={secretaryLinks} active={active} role="منشی مطب" />
    <PanelContent className="office-main" section={section}>
      <header className="office-title"><div><h1 tabIndex={-1}>{calendar ? "نوبت‌ها" : section === "#office" ? "داشبورد منشی مطب" : "ویس‌های پزشکان"}</h1>
        <p>مرکز جراحی خیرخواه</p></div></header>
      {error && <p className="doctor-error" role="alert">{error.message}</p>}
      {calendar ? <SurgeryCalendar mode="secretary" rows={data.surgeries} submitBook={submit} doctors={data.doctors} />
        : <VoiceQueue key={section} archive={archive} showTabs={section !== "#office"} rows={data.surgeries}
          voices={data.voices} submit={submit} />}
    </PanelContent>
  </div>;
}
