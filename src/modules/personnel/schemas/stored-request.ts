import { z } from "zod";

// Keep the existing view's tolerance for historical records with missing fields.
const optionalText = z.string().optional().catch(undefined);
export const storedRequestSchema = z.object({
  from: optionalText, to: optionalText, amount: z.number().optional().catch(undefined),
  field: optionalText, note: optionalText,
}).catch({});
