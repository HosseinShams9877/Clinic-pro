import type { PanelRole } from "../roles";

export const panelKey = (role: PanelRole) => ["panels", role, "workspace"] as const;
