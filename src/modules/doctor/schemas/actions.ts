import { z } from "zod";
import { id, optText } from "@/core/api/fields";
export const voiceAction = z.object({ action: z.literal("voice"), description: optText(250) });
export const deleteVoiceAction = z.object({ action: z.literal("deleteVoice"), id });
