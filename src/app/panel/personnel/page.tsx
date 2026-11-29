import type { Metadata } from "next";
import { PersonnelPanel } from "@/modules/personnel/components/PersonnelPanel";
import { panelTitles } from "@/modules/panels/roles";

export const metadata: Metadata = { title: { absolute: panelTitles.personnel + " | کلینیک خیرخواه" } };

export default function PersonnelPage() {
  return <PersonnelPanel />;
}
