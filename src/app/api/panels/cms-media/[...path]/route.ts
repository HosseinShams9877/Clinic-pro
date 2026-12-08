import { typeOf, parseUpload, uploadPath } from "@/modules/admin/services/cms-files";
import { serveFile } from "@/modules/admin/services/serve-file";
import { hasPanelPermission } from "@/modules/admin/services/permissions";
import { privateHeaders, sessionActor } from "@/modules/panels/services/session";
import { stat } from "node:fs/promises";

// Admin-only preview of any stored upload: the live file (current/) and drafts or old versions (history/).
export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const actor = await sessionActor(request);
  if (actor?.role !== "admin") return new Response(null, { status: actor ? 403 : 401, headers: privateHeaders });
  const upload = parseUpload("/uploads/cms/" + (await params).path.join("/"));
  if (!upload || !await hasPanelPermission(actor, upload.kind === "videos" ? "cmsVideo" : "cmsImage")) {
    return new Response(null, { status: 404, headers: privateHeaders });
  }
  const type = typeOf(upload.fileName);
  for (const bucket of ["current", "history"] as const) {
    const file = uploadPath(upload, bucket);
    if (await stat(file).then((s) => s.isFile(), () => false)) return serveFile(request, file, type, privateHeaders);
  }
  return new Response(null, { status: 404, headers: privateHeaders });
}
