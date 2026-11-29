import type { Metadata } from "next";
import { SecretaryPanel } from "@/modules/secretary/components/SecretaryPanel";
import { panelTitles } from "@/modules/panels/roles";

export const metadata: Metadata = { title: { absolute: panelTitles.secretary + " | کلینیک خیرخواه" } };

export default function SecretaryPage() {
  return <SecretaryPanel />;
}
