import { requirePanelAccess } from "@/modules/panels/services/access";
import { panelKey } from "@/modules/panels/queries/key";
import { PanelHydration } from "@/components/panel/PanelHydration";
import { readDoctor } from "../services/read";
import { DoctorWorkspace } from "./DoctorWorkspace";

export async function DoctorPanel() {
  const actor = await requirePanelAccess("doctor");
  const initialData = await readDoctor(actor);
  return <main id="main" className="doctor-main" data-role="doctor">
    <section className="doctor-shell">
      <PanelHydration queryKey={panelKey("doctor")} snapshot={initialData}><DoctorWorkspace /></PanelHydration>
    </section>
  </main>;
}
