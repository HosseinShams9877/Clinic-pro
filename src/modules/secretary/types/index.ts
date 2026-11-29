import type { readSecretary } from "../services/read";
import type { z } from "zod";
import type {
  archiveVoiceAction,
} from "../schemas/actions";
import type { BookAction } from "@/modules/panels/types/actions";

export type SecretaryPanelData = Awaited<ReturnType<typeof readSecretary>>;
export type SecretaryAction = z.infer<typeof archiveVoiceAction> | BookAction;
export type SecretaryActionFor<T extends SecretaryAction["action"]> = Extract<SecretaryAction, { action: T }>;
