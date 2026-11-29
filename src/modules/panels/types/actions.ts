import type { z } from "zod";
import type { bookAction, readMessageAction } from "../schemas/actions";
import type { panelAction } from "../schemas/request";

export type BookAction = z.infer<typeof bookAction>;
export type ReadMessageAction = z.infer<typeof readMessageAction>;
export type PanelAction = z.infer<typeof panelAction>;
export type ActionFor<T extends PanelAction["action"]> = Extract<PanelAction, { action: T }>;
