import { z } from "zod";
import { id, text, mobile, date, optionalTime } from "@/core/api/fields";
export const bookAction = z.object({ action: z.literal("book"), name: text(90).min(1), phone: mobile,
    type: text(80), date, time: optionalTime, doctorId: id.optional(), voiceId: id.optional() });

export const readMessageAction = z.object({ action: z.literal("readMessage"), id });
