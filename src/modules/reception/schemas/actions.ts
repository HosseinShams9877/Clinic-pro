import { z } from "zod";
import { id, date, optionalTime, optText } from "@/core/api/fields";
export const decideAction = z.object({ action: z.literal("decide"), id, status: z.enum(["confirmed", "rejected", "completed"]),
    date: date.optional(), time: optionalTime, reason: optText(400) });

export const scheduleReferralAction = z.object({ action: z.literal("scheduleReferral"), id, date, time: optionalTime });
