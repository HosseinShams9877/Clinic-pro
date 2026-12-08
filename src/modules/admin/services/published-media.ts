import { panelDb as db } from "@/modules/panels/services/db";
import { cmsRecord, storedRecords } from "./records";
import slots from "../content/site-catalog.json";
import type { CatalogSlot } from "../types/catalog";

const catalog = slots as Record<string, CatalogSlot>;
const LEGACY = "/api/panels/files/";
const UPLOAD = "/uploads/cms/";
const TTL_MS = 15_000;

export type PublishedContent = {
  /** public static image path ("/img/x.jpg") → published replacement */
  images: Map<string, { disk: string } | { legacyId: string }>;
  /** video slot id → public URL of the published video */
  videos: Map<string, string>;
  /** original catalog text → published replacement */
  texts: Map<string, string>;
};
let cache: { at: number; value: PublishedContent } | undefined;

/** Reference slot src ("assets/img/x.jpg") → public path ("/img/x.jpg"). */
const publicPath = (src: string) => src.startsWith("assets/img/") ? "/img/" + src.slice("assets/img/".length) : undefined;

/**
 * Everything the admin has PUBLISHED, shaped for the public site. Drafts never appear here.
 * When several slots share one original (image path or text) the most recently published wins.
 */
export async function publishedContent(): Promise<PublishedContent> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.value;
  const rows = await db.panelAdminRecord.findMany({ where: { key: { startsWith: "cms:" } } });
  const value: PublishedContent = { images: new Map(), videos: new Map(), texts: new Map() };
  const stamp = new Map<string, string>();
  const newer = (key: string, time: string) => { if ((stamp.get(key) ?? "") >= time) return false; stamp.set(key, time); return true; };
  for (const { id, value: record } of storedRecords(rows, "cms:", cmsRecord)) {
    const slot = catalog[id];
    const { current } = record;
    if (!slot || current.seq < 1) continue;
    const v = current.value;
    if (slot.kind === "text") {
      const original = typeof slot.initial === "string" ? slot.initial : "";
      if (original.trim().length > 1 && typeof v === "string" && v.trim() && v !== original && newer("t:" + original, current.time)) {
        value.texts.set(original, v);
      }
    } else if (v && typeof v === "object") {
      if (slot.kind === "video") {
        if (v.src.startsWith(UPLOAD + "videos/")) value.videos.set(slot.id, v.src);
      } else {
        const original = typeof slot.initial === "object" && slot.initial ? publicPath(slot.initial.src) : undefined;
        if (!original || !newer("i:" + original, current.time)) continue;
        if (v.src.startsWith(UPLOAD + "images/")) value.images.set(original, { disk: v.src });
        else if (v.src.startsWith(LEGACY + "cms-image-")) value.images.set(original, { legacyId: v.src.slice(LEGACY.length) });
      }
    }
  }
  cache = { at: Date.now(), value };
  return value;
}

export function invalidatePublishedMedia() { cache = undefined; }
