import type { readPersonnel } from "../services/read";
import type { z } from "zod";
import type {
  staffRequestAction,
  lunchAction,
} from "../schemas/actions";
import type { ReadMessageAction } from "@/modules/panels/types/actions";
import type { ReplyThreadAction } from "@/modules/panels/types/threads";

export type PersonnelPanelData = Awaited<ReturnType<typeof readPersonnel>>;
export type PersonnelAction = z.infer<typeof staffRequestAction | typeof lunchAction> | ReadMessageAction | ReplyThreadAction;
export type PersonnelActionFor<T extends PersonnelAction["action"]> = Extract<PersonnelAction, { action: T }>;
