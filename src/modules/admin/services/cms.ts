import { randomUUID } from "node:crypto";
import { panelDb as db } from "@/modules/panels/services/db";
import { need } from "@/modules/panels/services/shared-workflow";
import type { PanelActor } from "@/modules/panels/services/session";
import type { AdminActionFor } from "../types";
import { hasPanelPermission, panelPermissions } from "./permissions";
import { cmsRecord, saveRecord } from "./records";
import type { CatalogSlot } from "../types/catalog";
import slots from "../content/site-catalog.json";

const catalog: Record<string, CatalogSlot> = slots as Record<string, CatalogSlot>;
const permissionFor = { image: "cmsImage", video: "cmsVideo", text: "cmsText" } as const;

export async function readCmsCatalog(actor: PanelActor) {
  const permissions = await panelPermissions(actor);
  return Object.values(catalog).filter((slot) => permissions[permissionFor[slot.kind]]);
}

export function cmsPermission(id: string) {
  const slot = Object.hasOwn(catalog, id) ? catalog[id] : undefined;
  return slot && permissionFor[slot.kind];
}

function mime(bytes: Buffer) {
  if (bytes.subarray(0, 3).toString("hex") === "ffd8ff") return "image/jpeg";
  if (bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a") return "image/png";
  if (bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";
  if (bytes.subarray(4, 8).toString("ascii") === "ftyp") return "video/mp4";
  if (bytes.subarray(0, 4).toString("hex") === "1a45dfa3") return "video/webm";
}

export async function changeCms(actor: PanelActor, action: AdminActionFor<"adminCms">, attachment?: File) {
  const slot = need(Object.hasOwn(catalog, action.slot) ? catalog[action.slot] : undefined, "جایگاه محتوا پیدا نشد.", 404);
  need(await hasPanelPermission(actor, permissionFor[slot.kind]), "دسترسی مجاز نیست.", 403);
  if (action.mode === "publish") need(await hasPanelPermission(actor, "cmsPublish"), "دسترسی انتشار مجاز نیست.", 403);
  let file: { id: string; name: string; content: Buffer<ArrayBuffer>; contentType: string } | undefined;
  if (attachment) {
    need(slot.kind !== "text" && action.restored === undefined && attachment.size > 0 && attachment.size <= 1_500_000,
      "حجم یا نوع فایل معتبر نیست.");
    const content = Buffer.from(await attachment.arrayBuffer());
    const contentType = need(mime(content), "نوع فایل معتبر نیست.");
    need(contentType.startsWith(slot.kind + "/"), "نوع فایل معتبر نیست.");
    file = { id: "cms-" + slot.kind + "-" + randomUUID(), name: attachment.name.slice(0, 160), content, contentType };
  }
  await db.$transaction(async (tx) => {
    const key = "cms:" + slot.id;
    const saved = await tx.panelAdminRecord.findUnique({ where: { key } });
    const original = { seq: 0, value: slot.initial, actor: "", time: "" };
    const record = cmsRecord.safeParse(saved?.data).data ?? { current: original, history: [], draft: null };
    need(action.base === record.current.seq, "نسخهٔ منتشرشده تغییر کرده است. دوباره بررسی کنید.", 409);
    let value = action.value;
    if (action.restored !== undefined) value = need(action.restored === 0 ? original :
      record.history.find((row) => row.seq === action.restored), "نسخه پیدا نشد.", 404).value;
    if (file) value = { src: "/api/panels/files/" + file.id, alt: typeof value === "object" && value ? value.alt ?? "" : "" };
    if (slot.kind === "text") need(typeof value === "string" && value.length <= (slot.style === "long" ? 8000 : 300) &&
      (action.mode === "draft" || value.trim() || action.restored === 0), "متن را کامل و در محدودهٔ مجاز وارد کنید.");
    else if (value === null) need(slot.optional || action.mode === "draft" || action.restored === 0, "یک فایل معتبر انتخاب کنید.");
    else {
      need(typeof value === "object", "یک فایل معتبر انتخاب کنید.");
      const source = (value as { src: string }).src;
      const storedId = source.startsWith("/api/panels/files/cms-" + slot.kind + "-") ? source.split("/").at(-1) : undefined;
      const originalSrc = typeof slot.initial === "object" && slot.initial?.src;
      need(file || source === originalSrc || (storedId && await tx.panelFile.count({ where: { id: storedId, contentType: { startsWith: slot.kind + "/" } } })),
        "فایل در دسترس نیست.");
      if (slot.kind === "image" && action.mode === "publish" && action.restored !== 0) {
        need(typeof value === "object" && value.alt?.trim(), "متن جایگزین تصویر را وارد کنید.");
      }
    }
    if (file) await tx.panelFile.create({ data: file });
    const next = { seq: action.mode === "publish" ? record.current.seq + 1 : record.current.seq,
      value: value && typeof value === "object" ? { src: value.src, alt: value.alt ?? "" } : value,
      actor: actor.displayName, time: new Date().toISOString() };
    await saveRecord(tx, key, action.mode === "draft"
      ? { ...record, draft: next }
      : { current: next, draft: null, history: [next, ...record.history] });
  }, { isolationLevel: "Serializable" });
}
