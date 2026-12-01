import { createHash } from "node:crypto";
import { faText } from "@/core/i18n/numbers";

const shortNumber = (id: string) => (createHash("sha256").update(id).digest().readBigUInt64BE() % 10_000_000_000n)
  .toString().padStart(10, "0");

export const surgeryCode = (id: string) => "ج-" + faText(shortNumber(id));
export const voiceCode = (id: string) => "و-" + faText(/^\d{1,10}$/.test(id) ? id : shortNumber(id));
