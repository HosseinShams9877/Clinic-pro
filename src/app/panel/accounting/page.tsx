import type { Metadata } from "next";
import { AccountingPanel } from "@/modules/accounting/components/AccountingPanel";
import { panelTitles } from "@/modules/panels/roles";

export const metadata: Metadata = { title: { absolute: panelTitles.accounting + " | کلینیک خیرخواه" } };

export default function AccountingPage() {
  return <AccountingPanel />;
}
