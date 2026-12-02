import { requirePanelAccess } from "@/modules/panels/services/access";
import { panelKey } from "@/modules/panels/queries/key";
import { PanelHydration } from "@/components/panel/PanelHydration";
import { readReception } from "../services/read";
import { ReceptionWorkspace } from "./ReceptionWorkspace";

export async function ReceptionPanel() {
  const actor = await requirePanelAccess("reception");
  const initialData = await readReception(actor);
  return <main id="main" className="doctor-main" data-role="reception">
    <section className="doctor-shell office-shell reception-shell">
      <PanelHydration queryKey={panelKey("reception")} snapshot={initialData}><ReceptionWorkspace /></PanelHydration>
    </section>
  </main>;
}
