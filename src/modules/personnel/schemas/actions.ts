import { z } from "zod";
import { date, amount, optText } from "@/core/api/fields";

const personnel = z.object({
  type: z.enum(["مرخصی", "جابه‌جایی شیفت", "مساعده", "مساعدت و کمک", "اصلاح اطلاعات"]),
  from: date.optional(), to: date.optional(), amount: amount.optional(), field: optText(80), note: optText(400),
});

export const staffRequestAction = personnel.extend({ action: z.literal("staffRequest") });

export const lunchAction = z.object({ action: z.literal("lunch"), attendance: z.enum(["yes", "no"]),
    meal: z.string().max(40).nullable().optional() });
