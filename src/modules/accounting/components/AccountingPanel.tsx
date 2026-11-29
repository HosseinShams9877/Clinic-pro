import { requirePanelAccess } from "@/modules/panels/services/access";
import { panelKey } from "@/modules/panels/queries/key";
import { PanelHydration } from "@/components/panel/PanelHydration";
import { readAccounting } from "../services/read";
import { AccountingWorkspace } from "./AccountingWorkspace";

export async function AccountingPanel() {
  await requirePanelAccess("accounting");
  const initialData = await readAccounting();
  return <main id="main" className="doctor-main" data-role="accounting">
    <section className="doctor-shell office-shell accounting-shell">
      <PanelHydration queryKey={panelKey("accounting")} snapshot={initialData}><AccountingWorkspace /></PanelHydration>
    </section>
  </main>;
}
