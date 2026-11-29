import type { Metadata } from "next";
import { PatientPanel } from "@/modules/patient/components/PatientPanel";
import { panelTitles } from "@/modules/panels/roles";

export const metadata: Metadata = { title: { absolute: panelTitles.patient + " | کلینیک خیرخواه" } };

export default function PatientPage() {
  return <PatientPanel />;
}
