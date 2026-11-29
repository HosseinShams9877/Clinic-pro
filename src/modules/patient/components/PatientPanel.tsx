import { requirePanelAccess } from "@/modules/panels/services/access";
import { panelKey } from "@/modules/panels/queries/key";
import { PanelHydration } from "@/components/panel/PanelHydration";
import { readPatient } from "../services/read";
import { PatientWorkspace } from "./PatientWorkspace";

export async function PatientPanel() {
  const actor = await requirePanelAccess("patient");
  const initialData = await readPatient(actor);
  return <main id="main" className="doctor-main" data-role="patient">
    <section className="doctor-shell patient-portal">
      <PanelHydration queryKey={panelKey("patient")} snapshot={initialData}><PatientWorkspace /></PanelHydration>
    </section>
  </main>;
}
