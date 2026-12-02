import type { z } from "zod";
import type { adminActions } from "../schemas/actions";
import type { readAdmin } from "../services/read";
import type { PublishLabAction } from "@/modules/labs/types";
import type { CloseThreadAction, ReplyThreadAction } from "@/modules/panels/types/threads";

export type AdminAction = z.infer<(typeof adminActions)[number]>;
export type AdminActionFor<K extends AdminAction["action"]> = Extract<AdminAction, { action: K }>;
export type AdminPanelAction = AdminAction | PublishLabAction | ReplyThreadAction | CloseThreadAction;
export type AdminPanelData = Awaited<ReturnType<typeof readAdmin>>;
