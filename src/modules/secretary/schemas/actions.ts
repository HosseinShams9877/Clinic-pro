import { z } from "zod";
import { id } from "@/core/api/fields";
export const archiveVoiceAction = z.object({ action: z.literal("archiveVoice"), id, archive: z.boolean() });
