import type { readReception } from "../services/read";
import type { z } from "zod";
import type {
  decideAction,
  scheduleReferralAction,
} from "../schemas/actions";
import type { BookAction } from "@/modules/panels/types/actions";

export type ReceptionPanelData = Awaited<ReturnType<typeof readReception>>;
export type ReceptionAction = z.infer<typeof decideAction | typeof scheduleReferralAction> | BookAction;
export type ReceptionActionFor<T extends ReceptionAction["action"]> = Extract<ReceptionAction, { action: T }>;
