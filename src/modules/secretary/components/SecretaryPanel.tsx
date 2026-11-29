import { requirePanelAccess } from "@/modules/panels/services/access";
import { panelKey } from "@/modules/panels/queries/key";
import { PanelHydration } from "@/components/panel/PanelHydration";
import { readSecretary } from "../services/read";
import { SecretaryWorkspace } from "./SecretaryWorkspace";

export async function SecretaryPanel() {
  const actor = await requirePanelAccess("secretary");
  const initialData = await readSecretary(actor);
  return <main id="main" className="doctor-main" data-role="secretary">
    <section className="doctor-shell office-shell">
      <PanelHydration queryKey={panelKey("secretary")} snapshot={initialData}><SecretaryWorkspace /></PanelHydration>
    </section>
  </main>;
}
