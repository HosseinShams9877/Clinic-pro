import { randomBytes } from "node:crypto";
import type { Prisma } from "@prisma/client";
import type { PanelActor } from "./session";

export const mobileTest = () => process.env.PANELS_TEST_MOBILE === "1" &&
  process.env.DATABASE_URL?.startsWith("file:") === true && process.env.PANELS_ORIGIN === undefined;
export const code = (prefix: string) => prefix + randomBytes(6).toString("hex").toUpperCase();

export class PanelError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}
export function need<T>(value: T, message: string, status?: number): NonNullable<T> {
  if (!value) throw new PanelError(message, status);
  return value as NonNullable<T>;
}
export function allow(actor: PanelActor, ...roles: PanelActor["role"][]) {
  need(roles.includes(actor.role), "دسترسی مجاز نیست.", 403);
}

function fileType(bytes: Buffer, audio: boolean) {
  if (audio) {
    if (bytes.subarray(0, 3).toString() === "ID3" || (bytes[0] === 0xff && ((bytes[1] ?? 0) & 0xe0) === 0xe0)) return "audio/mpeg";
    if (bytes.subarray(0, 4).toString() === "OggS") return "audio/ogg";
    if (bytes.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))) return "audio/webm";
    if (bytes.subarray(4, 8).toString() === "ftyp") return "audio/mp4";
    if (bytes.subarray(0, 4).toString() === "RIFF" && bytes.subarray(8, 12).toString() === "WAVE") return "audio/wav";
  } else {
    if (bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "image/jpeg";
    if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "image/png";
    if (bytes.subarray(0, 4).toString() === "RIFF" && bytes.subarray(8, 12).toString() === "WEBP") return "image/webp";
  }
}

export async function upload(file: File | undefined, audio: boolean) {
  need(file && file.size > 0 && file.size <= (audio ? 1_500_000 : 1_048_576), "حجم فایل معتبر نیست.");
  const bytes = Buffer.from(await file!.arrayBuffer());
  const contentType = need(fileType(bytes, audio), "فرمت فایل قابل پذیرش نیست.");
  return { name: file!.name.slice(0, 160), contentType, content: bytes };
}

export async function award(tx: Prisma.TransactionClient, patientId: string, eventKey: string, delta: number, reason: string, rewardCode?: string) {
  const changed = await tx.patientProfile.updateMany({
    where: { id: patientId, ...(delta < 0 ? { points: { gte: -delta } } : {}) },
    data: { points: { increment: delta } },
  });
  need(changed.count, "امتیاز کافی نیست.");
  await tx.pointTransaction.create({ data: { patientId, eventKey, amount: delta, reason, rewardCode } });
}
