import type { Metadata } from "next";
import { ReceptionPanel } from "@/modules/reception/components/ReceptionPanel";
import { panelTitles } from "@/modules/panels/roles";

export const metadata: Metadata = { title: { absolute: panelTitles.reception + " | کلینیک خیرخواه" } };

export default function ReceptionPage() {
  return <ReceptionPanel />;
}
