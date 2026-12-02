import type { z } from "zod";
import type { composeThreadAction, replyThreadAction, closeThreadAction, threadState } from "../schemas/threads";

export type ThreadState = z.infer<typeof threadState>;
export type ComposeThreadAction = z.infer<typeof composeThreadAction>;
export type ReplyThreadAction = z.infer<typeof replyThreadAction>;
export type CloseThreadAction = z.infer<typeof closeThreadAction>;
