import { typeOf, parseUpload, uploadPath } from "@/modules/admin/services/cms-files";
import { serveFile } from "@/modules/admin/services/serve-file";

// /uploads/cms/* (rewritten here by next.config.ts) is the PUBLIC face of admin uploads:
// only the published file in a slot's `current/` folder is ever served. Drafts and old
// versions in `history/` are reachable only through the authenticated admin route.
export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const upload = parseUpload("/uploads/cms/" + (await params).path.join("/"));
  if (!upload) return new Response(null, { status: 404 });
  return serveFile(request, uploadPath(upload, "current"), typeOf(upload.fileName),
    { "Cache-Control": "public, max-age=3600, immutable" });
}
