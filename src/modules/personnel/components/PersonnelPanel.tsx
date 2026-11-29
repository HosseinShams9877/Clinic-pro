import { requirePanelAccess } from "@/modules/panels/services/access";
import { panelKey } from "@/modules/panels/queries/key";
import { PanelHydration } from "@/components/panel/PanelHydration";
import { readPersonnel } from "../services/read";
import { PersonnelWorkspace } from "./PersonnelWorkspace";

export async function PersonnelPanel() {
  const actor = await requirePanelAccess("personnel");
  const initialData = await readPersonnel(actor);
  return <main id="main" className="doctor-main" data-role="personnel">
    <section className="doctor-shell office-shell staff-shell">
      <PanelHydration queryKey={panelKey("personnel")} snapshot={initialData}><PersonnelWorkspace /></PanelHydration>
    </section>
  </main>;
}
