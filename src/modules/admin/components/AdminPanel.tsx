import { PanelHydration } from "@/components/panel/PanelHydration";
import { panelKey } from "@/modules/panels/queries/key";
import { requirePanelAccess } from "@/modules/panels/services/access";
import { readAdmin } from "../services/read";
import { AdminWorkspace } from "./AdminWorkspace";

export async function AdminPanel() {
  const actor = await requirePanelAccess("admin");
  return <main id="main" className="doctor-main" data-role="admin">
    <section className="doctor-shell clinic-admin-shell">
      <PanelHydration queryKey={panelKey("admin")} snapshot={await readAdmin(actor)}><AdminWorkspace /></PanelHydration>
    </section>
  </main>;
}
