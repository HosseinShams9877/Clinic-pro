import { z } from "zod";
import { toAsciiDigits } from "@/core/i18n/digits";

export const text = (max: number) => z.string().trim().max(max);
export const id = text(80).min(1);
export const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((day) => {
  const parsed = new Date(day + "T12:00:00Z");
  return Number.isFinite(+parsed) && parsed.toISOString().slice(0, 10) === day && day >= "1900-01-01" && day <= "2200-01-01";
});
export const time = z.string().transform(toAsciiDigits).pipe(z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/));
export const optionalTime = z.union([time, z.literal(""), z.null()]).optional();
export const mobile = z.string().trim().transform(toAsciiDigits).pipe(z.string().regex(/^09\d{9}$/));
export const nationalId = z.string().trim().transform(toAsciiDigits).pipe(z.string().regex(/^\d{10}$/));
export const amount = z.number().int().positive().max(1_000_000_000_000);
export const optText = (max: number) => text(max).optional();
