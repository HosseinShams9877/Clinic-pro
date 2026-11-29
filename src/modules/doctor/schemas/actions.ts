import { z } from "zod";
import { optText } from "@/core/api/fields";
export const voiceAction = z.object({ action: z.literal("voice"), description: optText(250) });
