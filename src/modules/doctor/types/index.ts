import type { readDoctor } from "../services/read";
import type { z } from "zod";
import type {
  voiceAction,
} from "../schemas/actions";
import type { BookAction } from "@/modules/panels/types/actions";

export type DoctorPanelData = Awaited<ReturnType<typeof readDoctor>>;
export type DoctorAction = z.infer<typeof voiceAction> | BookAction;
export type DoctorActionFor<T extends DoctorAction["action"]> = Extract<DoctorAction, { action: T }>;
