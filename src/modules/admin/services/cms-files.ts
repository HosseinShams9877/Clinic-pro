import { randomBytes } from "node:crypto";
import { mkdir, readdir, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import type { CatalogSlot } from "../types/catalog";

/**
 * Disk layout for files uploaded from the admin "site settings" screen:
 *
 *   public/uploads/cms/<images|videos>/<group>/<slotId>/current/<file>   ← the published file (served publicly)
 *   public/uploads/cms/<images|videos>/<group>/<slotId>/history/<file>   ← drafts and older versions (admin only)
 *
 * A record stores a *logical* URL (`/uploads/cms/<kind>/<group>/<slotId>/<file>`) that never
 * changes when a file moves between `current` and `history`; `syncSlotFiles` keeps the
 * physical placement correct and deletes files no record references any more.
 */
export const CMS_ROOT = () => path.join(process.cwd(), "public", "uploads", "cms");
export const LOGICAL_PREFIX = "/uploads/cms/";
const logical = /^\/uploads\/cms\/(images|videos)\/([a-z0-9-]+)\/([a-z0-9._-]+)\/(\d{8}-\d{6}-[a-f0-9]{8}\.(?:jpg|png|webp|mp4|webm))$/;
const extensions: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "video/mp4": "mp4", "video/webm": "webm" };
export const contentTypes: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", mp4: "video/mp4", webm: "video/webm" };

export const typeOf = (fileName: string) => contentTypes[fileName.split(".").pop() ?? ""] ?? "application/octet-stream";

export type Upload = { kind: "images" | "videos"; group: string; slotId: string; fileName: string };

export function parseUpload(src: string): Upload | undefined {
  const match = logical.exec(src);
  return match ? { kind: match[1] as Upload["kind"], group: match[2]!, slotId: match[3]!, fileName: match[4]! } : undefined;
}
export const slotGroup = (slotId: string) => (slotId.split(".")[0] || "misc").toLowerCase().replace(/[^a-z0-9-]/g, "-");
export const slotFolder = (slot: Pick<CatalogSlot, "id" | "kind">) =>
  path.join(CMS_ROOT(), slot.kind === "video" ? "videos" : "images", slotGroup(slot.id), slot.id);
export const uploadUrl = (slot: Pick<CatalogSlot, "id" | "kind">, fileName: string) =>
  `${LOGICAL_PREFIX}${slot.kind === "video" ? "videos" : "images"}/${slotGroup(slot.id)}/${slot.id}/${fileName}`;
export const uploadPath = (upload: Upload, bucket: "current" | "history") =>
  path.join(CMS_ROOT(), upload.kind, upload.group, upload.slotId, bucket, upload.fileName);
export const belongsTo = (upload: Upload, slot: Pick<CatalogSlot, "id" | "kind">) =>
  upload.slotId === slot.id && upload.group === slotGroup(slot.id) && upload.kind === (slot.kind === "video" ? "videos" : "images");

/** Writes a new upload into the slot's history folder (it becomes `current` when published). */
export async function writeUpload(slot: CatalogSlot, content: Buffer, contentType: string) {
  const d = new Date();
  const p = (n: number, w = 2) => String(n).padStart(w, "0");
  const stamp = `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}-${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}`;
  const fileName = `${stamp}-${randomBytes(4).toString("hex")}.${extensions[contentType]}`;
  const src = uploadUrl(slot, fileName);
  const upload = parseUpload(src)!;
  const target = uploadPath(upload, "history");
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, content);
  return { src, upload };
}

export async function uploadExists(upload: Upload) {
  for (const bucket of ["current", "history"] as const) {
    if (await stat(uploadPath(upload, bucket)).then((s) => s.isFile(), () => false)) return true;
  }
  return false;
}

type Referencing = { current: { value: unknown }; draft: { value: unknown } | null; history: { value: unknown }[] };
const srcOf = (value: unknown) => value && typeof value === "object" && "src" in value ? String((value as { src: unknown }).src) : "";

/**
 * Makes the folders match the record: the published file lives in `current/`, every other
 * referenced file in `history/`, and files nobody references are deleted.
 */
export async function syncSlotFiles(slot: CatalogSlot, record: Referencing) {
  if (slot.kind === "text") return;
  const parse = (src: string) => { const u = parseUpload(src); return u && belongsTo(u, slot) ? u : undefined; };
  const live = parse(srcOf(record.current.value));
  const keep = new Set([live?.fileName, parse(srcOf(record.draft?.value))?.fileName,
    ...record.history.map((row) => parse(srcOf(row.value))?.fileName)].filter((name): name is string => Boolean(name)));
  const base: Upload = { kind: slot.kind === "video" ? "videos" : "images", group: slotGroup(slot.id), slotId: slot.id, fileName: "x" };
  const dir = (bucket: "current" | "history") => path.dirname(uploadPath(base, bucket));
  const names = async (bucket: "current" | "history") => readdir(dir(bucket)).catch(() => [] as string[]);
  for (const bucket of ["current", "history"] as const) {
    for (const name of await names(bucket)) {
      const file = path.join(dir(bucket), name);
      if (!keep.has(name)) { await rm(file, { force: true }); continue; }
      const wanted = name === live?.fileName ? "current" : "history";
      if (wanted !== bucket) {
        await mkdir(dir(wanted), { recursive: true });
        await rename(file, path.join(dir(wanted), name));
      }
    }
  }
}
