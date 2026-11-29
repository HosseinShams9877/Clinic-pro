import type { Metadata } from "next";
import { DoctorPanel } from "@/modules/doctor/components/DoctorPanel";
import { panelTitles } from "@/modules/panels/roles";

export const metadata: Metadata = { title: { absolute: panelTitles.doctor + " | کلینیک خیرخواه" } };

export default function DoctorPage() {
  return <DoctorPanel />;
}
