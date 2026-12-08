import { readFile } from "node:fs/promises";
import path from "node:path";
import { panelDb as db } from "@/modules/panels/services/db";
import { parseUpload, typeOf, uploadPath } from "@/modules/admin/services/cms-files";
import { getPublishedContent } from "@/modules/admin/services/public-content";
import { serveFile } from "@/modules/admin/services/serve-file";

// /img/* is rewritten here (next.config.ts) so an image published from the admin
// panel replaces the bundled one everywhere on the public site; unchanged
// images are served from public/img exactly as before.
export const dynamic = "force-dynamic";
const types: Record<string, string> = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".avif": "image/avif", ".svg": "image/svg+xml" };
const headers = { "Cache-Control": "public, max-age=60, must-revalidate", "X-Content-Type-Options": "nosniff" };

export async function GET(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const segments = (await params).path;
  if (segments.some((s) => !s || s === ".." || s === "." || /[\\/:]/.test(s))) return new Response(null, { status: 404 });
  const publicUrl = "/img/" + segments.join("/");
  const override = (await getPublishedContent()).images.get(publicUrl);
  if (override && "disk" in override) {
    const upload = parseUpload(override.disk);
    if (upload) {
      const res = await serveFile(request, uploadPath(upload, "current"), typeOf(upload.fileName), headers);
      if (res.status !== 404) return res;
    }
  } else if (override) {
    const file = await db.panelFile.findUnique({ where: { id: override.legacyId } });
    if (file) return new Response(new Uint8Array(file.content), { headers: { ...headers, "Content-Type": file.contentType } });
  }
  const root = path.join(process.cwd(), "public", "img");
  const full = path.join(root, ...segments);
  const type = types[path.extname(full).toLowerCase()];
  if (!type || !full.startsWith(root + path.sep)) return new Response(null, { status: 404 });
  try {
    return new Response(new Uint8Array(await readFile(full)), { headers: { ...headers, "Content-Type": type } });
  } catch { return new Response(null, { status: 404 }); }
}
