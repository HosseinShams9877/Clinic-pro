"use client";

// The calendar/list and referral queue follow the active private panel fragment.
import { useState } from "react";
import { PanelNav, usePanelSection } from "@/components/panel/PanelNav";
import { PanelContent } from "@/components/panel/PanelContent";
import { LabPublisher } from "@/components/panel/LabPublisher";
import { SurgeryCalendar } from "@/components/panel/SurgeryCalendar";
import { tehranDay } from "@/core/i18n/civil-date";
import { ClinicCreditPayments } from "@/modules/loan/components/ServiceCreditPayments";
import { receptionLinks } from "../content/navigation";
import { useReceptionMutation, useReceptionPanel } from "../queries/panel";
import type { ReceptionAction } from "../types";
import { ReferralQueue } from "./ReferralQueue";

export function ReceptionWorkspace() {
  const { data, error } = useReceptionPanel();
  const mutation = useReceptionMutation();
  const active = usePanelSection("#reception", receptionLinks.map((link) => link[2]));
  const [quick, setQuick] = useState(false);
  const queues = active === "#reception/patient-requests";
  const appointments = active === "#reception/appointments";
  const labs = active === "#reception/labs";
  const submit = (payload: ReceptionAction, file?: File) => mutation.mutateAsync({ payload, file });
  return <div className="office-layout">
    <PanelNav links={receptionLinks.filter((link) => link[2] !== "#reception/labs" || data.labs.allowed)} active={active} role="پذیرش" />
    <PanelContent className="office-main" section={active}>
      <header className="office-title reception-title">
        <h1 tabIndex={-1}>{labs ? "جواب آزمایش‌ها" : queues ? "درخواست‌های نوبت بیماران" : appointments ? "نوبت‌ها" : "داشبورد پذیرش"}</h1>
        {appointments && <button type="button" data-reception="add" onClick={() => setQuick(true)}>＋ ثبت نوبت جدید</button>}
      </header>
      {error && <p className="doctor-error" role="alert">{error.message}</p>}
      {labs ? <LabPublisher data={data.labs} submit={submit} />
        : queues ? <ReferralQueue rows={data.referrals} submit={submit} /> : <SurgeryCalendar key={active}
        mode="reception" rows={data.surgeries} doctors={data.doctors} appointments={appointments}
        submitBook={submit} submitDecision={submit} quick={quick ? { date: tehranDay(), onClose: () => setQuick(false) } : undefined} />}
      {queues && <ClinicCreditPayments rows={data.creditPayments} />}
    </PanelContent>
  </div>;
}
