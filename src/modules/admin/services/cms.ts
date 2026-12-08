import { panelDb as db } from "@/modules/panels/services/db";
import { need } from "@/modules/panels/services/shared-workflow";
import type { PanelActor } from "@/modules/panels/services/session";
import type { AdminActionFor } from "../types";
import { hasPanelPermission, panelPermissions } from "./permissions";
import { cmsRecord, saveRecord } from "./records";
import type { CatalogSlot } from "../types/catalog";
import { invalidatePublishedMedia } from "./published-media";
import { belongsTo, parseUpload, syncSlotFiles, uploadExists, writeUpload } from "./cms-files";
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

const LIMITS = { image: 5_000_000, video: 50_000_000 } as const;
const LEGACY = "/api/panels/files/";
const srcOf = (value: unknown) => value && typeof value === "object" && "src" in value ? String((value as { src: unknown }).src) : "";

/** Old uploads kept their bytes in the database; they are still served and can be deleted. */
async function dropUnreferencedLegacy(removed: string[], record: { current: { value: unknown }; draft: { value: unknown } | null; history: { value: unknown }[] }) {
  const still = new Set([record.current.value, record.draft?.value, ...record.history.map((row) => row.value)].map(srcOf));
  const ids = removed.filter((src) => src.startsWith(LEGACY + "cms-") && !still.has(src)).map((src) => src.slice(LEGACY.length));
  if (ids.length) await db.panelFile.deleteMany({ where: { id: { in: ids } } });
}

export async function changeCms(actor: PanelActor, action: AdminActionFor<"adminCms">, attachment?: File) {
  const slot = need(Object.hasOwn(catalog, action.slot) ? catalog[action.slot] : undefined, "جایگاه محتوا پیدا نشد.", 404);
  need(await hasPanelPermission(actor, permissionFor[slot.kind]), "دسترسی مجاز نیست.", 403);
  if (action.mode === "publish") need(await hasPanelPermission(actor, "cmsPublish"), "دسترسی انتشار مجاز نیست.", 403);
  let file: { src: string; upload: NonNullable<ReturnType<typeof parseUpload>> } | undefined;
  if (attachment) {
    need(slot.kind !== "text" && action.restored === undefined && attachment.size > 0 && attachment.size <= LIMITS[slot.kind],
      "حجم یا نوع فایل معتبر نیست.");
    const content = Buffer.from(await attachment.arrayBuffer());
    const contentType = need(mime(content), "نوع فایل معتبر نیست.");
    need(contentType.startsWith(slot.kind + "/"), "نوع فایل معتبر نیست.");
    file = await writeUpload(slot, content, contentType);
  }
  let saved: Awaited<ReturnType<typeof commit>>;
  try { saved = await commit(); } catch (error) {
    if (file) await syncAfterFailure(slot);
    throw error;
  }
  await syncSlotFiles(slot, saved).catch((error) => console.error("CMS file sync failed", slot.id, error));
  invalidatePublishedMedia();

  async function commit() {
    return db.$transaction(async (tx) => {
      const key = "cms:" + slot.id;
      const stored = await tx.panelAdminRecord.findUnique({ where: { key } });
      const original = { seq: 0, value: slot.initial, actor: "", time: "" };
      const record = cmsRecord.safeParse(stored?.data).data ?? { current: original, history: [], draft: null };
      need(action.base === record.current.seq, "نسخهٔ منتشرشده تغییر کرده است. دوباره بررسی کنید.", 409);
      let value = action.value;
      if (action.restored !== undefined) value = need(action.restored === 0 ? original :
        record.history.find((row) => row.seq === action.restored), "نسخه پیدا نشد.", 404).value;
      if (file) value = { src: file.src, alt: typeof value === "object" && value ? value.alt ?? "" : "" };
      if (slot.kind === "text") need(typeof value === "string" && value.length <= (slot.style === "long" ? 8000 : 300) &&
        (action.mode === "draft" || value.trim() || action.restored === 0), "متن را کامل و در محدودهٔ مجاز وارد کنید.");
      else if (value === null) need(slot.optional || action.mode === "draft" || action.restored === 0, "یک فایل معتبر انتخاب کنید.");
      else {
        need(typeof value === "object", "یک فایل معتبر انتخاب کنید.");
        const source = (value as { src: string }).src;
        const upload = parseUpload(source);
        const originalSrc = typeof slot.initial === "object" && slot.initial?.src;
        const legacyId = source.startsWith(LEGACY + "cms-" + slot.kind + "-") ? source.slice(LEGACY.length) : undefined;
        need(file || source === originalSrc || (upload && belongsTo(upload, slot) && await uploadExists(upload)) ||
          (legacyId && await tx.panelFile.count({ where: { id: legacyId, contentType: { startsWith: slot.kind + "/" } } })),
          "فایل در دسترس نیست.");
        if (slot.kind === "image" && action.mode === "publish" && action.restored !== 0) {
          need(typeof value === "object" && value.alt?.trim(), "متن جایگزین تصویر را وارد کنید.");
        }
      }
      const next = { seq: action.mode === "publish" ? record.current.seq + 1 : record.current.seq,
        value: value && typeof value === "object" ? { src: value.src, alt: value.alt ?? "" } : value,
        actor: actor.displayName, time: new Date().toISOString() };
      const result = action.mode === "draft"
        ? { ...record, draft: next }
        : { current: next, draft: null, history: [next, ...record.history] };
      await saveRecord(tx, key, result);
      return result;
    }, { isolationLevel: "Serializable" });
  }
}

/** A failed write must not leave the just-uploaded file behind. */
async function syncAfterFailure(slot: CatalogSlot) {
  const stored = await db.panelAdminRecord.findUnique({ where: { key: "cms:" + slot.id } });
  const record = cmsRecord.safeParse(stored?.data).data ??
    { current: { seq: 0, value: slot.initial, actor: "", time: "" }, history: [], draft: null };
  await syncSlotFiles(slot, record).catch(() => undefined);
}

/** Deletes one saved version (or the draft) together with its file on disk. The live version cannot be deleted. */
export async function deleteCmsVersion(actor: PanelActor, action: AdminActionFor<"adminCmsDelete">) {
  const slot = need(Object.hasOwn(catalog, action.slot) ? catalog[action.slot] : undefined, "جایگاه محتوا پیدا نشد.", 404);
  need(await hasPanelPermission(actor, permissionFor[slot.kind]), "دسترسی مجاز نیست.", 403);
  const record = await db.$transaction(async (tx) => {
    const key = "cms:" + slot.id;
    const stored = await tx.panelAdminRecord.findUnique({ where: { key } });
    const record = need(cmsRecord.safeParse(stored?.data).data, "سابقه‌ای برای حذف وجود ندارد.", 404);
    const removed: unknown[] = [];
    let next;
    if (action.seq === undefined) {
      need(record.draft, "پیش‌نویسی وجود ندارد.", 404);
      removed.push(record.draft?.value);
      next = { ...record, draft: null };
    } else {
      need(action.seq !== record.current.seq, "نسخهٔ منتشرشدهٔ فعلی را نمی‌توان حذف کرد؛ ابتدا نسخهٔ دیگری را منتشر کنید.");
      const target = need(record.history.find((row) => row.seq === action.seq), "نسخه پیدا نشد.", 404);
      removed.push(target.value);
      next = { ...record, history: record.history.filter((row) => row.seq !== action.seq) };
    }
    await saveRecord(tx, key, next);
    return { next, removed };
  }, { isolationLevel: "Serializable" });
  await dropUnreferencedLegacy(record.removed.map(srcOf), record.next);
  await syncSlotFiles(slot, record.next).catch((error) => console.error("CMS file sync failed", slot.id, error));
  invalidatePublishedMedia();
}
