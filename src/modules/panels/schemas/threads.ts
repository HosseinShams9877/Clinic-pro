import { z } from "zod";
import { id, text } from "@/core/api/fields";

const messageText = text(4000).min(1);
const nonce = z.string().uuid();
export const composeThreadAction = z.object({
  action: z.literal("adminMessages"), recipientId: id.optional(), position: text(80).min(1).optional(),
  subject: text(120).min(1), body: messageText, canReply: z.boolean().default(false), nonce: nonce.optional(),
});
export const replyThreadAction = z.object({ action: z.literal("replyThread"), id, body: messageText, nonce });
export const closeThreadAction = z.object({ action: z.literal("closeThread"), id });

export const threadState = z.object({
  canReply: z.boolean(),
  status: z.enum(["sent", "answered", "closed"]),
  activity: z.string().datetime(),
  events: z.array(z.object({
    side: z.enum(["admin", "recipient"]), text: messageText, date: z.string().datetime(), nonce: nonce.optional(),
  })).min(1),
});
