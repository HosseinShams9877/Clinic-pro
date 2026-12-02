import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { panelDb as db } from "@/modules/panels/services/db";
import { campaignFields, cmsValue, clubRules } from "../schemas/actions";

const version = z.object({ seq: z.number().int(), value: cmsValue, actor: z.string(), time: z.string() });
export const cmsRecord = z.object({ current: version, draft: version.nullable(), history: z.array(version) });
export const shiftGroup = z.object({ name: z.string(), members: z.array(z.string()), deletedAt: z.string().datetime().optional() });
export const clubAudience = z.object({ name: z.string(), patientIds: z.array(z.string()) });
export const campaignRecord = campaignFields.extend({ published: z.boolean(), recipientCount: z.number().int().optional(),
  publishedAt: z.string().datetime().optional() });
export const defaultClubRules = { survey: 80, visit: 50, discount: 200 };

export function storedRecords<T>(rows: { key: string; data: unknown }[], prefix: string, schema: z.ZodType<T>) {
  return rows.flatMap(({ key, data }) => {
    if (!key.startsWith(prefix)) return [];
    const parsed = schema.safeParse(data);
    return parsed.success ? [{ id: key.slice(prefix.length), value: parsed.data }] : [];
  });
}

export async function getClubRules() {
  const stored = await db.panelAdminRecord.findUnique({ where: { key: "club:rules" } });
  return clubRules.safeParse(stored?.data).data ?? defaultClubRules;
}

export async function getPatientCampaigns(patientId: string, today: string) {
  const rows = await db.panelAdminRecord.findMany({ where: { key: { startsWith: "campaign:" } } });
  return storedRecords(rows, "campaign:", campaignRecord)
    .filter(({ value }) => value.published && value.from <= today && value.to >= today &&
      (!value.targetIds.length || value.targetIds.includes(patientId)))
    .map(({ id, value }) => ({ id, title: value.title, summary: value.summary, from: value.from, to: value.to }));
}

export function saveRecord(tx: Prisma.TransactionClient, key: string, data: Prisma.InputJsonValue) {
  return tx.panelAdminRecord.upsert({ where: { key }, create: { key, data }, update: { data, version: { increment: 1 } } });
}
