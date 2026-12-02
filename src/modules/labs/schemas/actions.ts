import { z } from "zod";
import { date, id, text } from "@/core/api/fields";

export const publishLabAction = z.object({
  action: z.literal("publishLab"), patientId: id, name: text(100).min(1), date,
});
