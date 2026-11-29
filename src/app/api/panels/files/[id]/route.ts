import { panelFileId } from "@/modules/panels/schemas/file";
import { privateFile } from "@/modules/panels/services/read";
import { privateHeaders, sessionActor } from "@/modules/panels/services/session";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const actor = await sessionActor(request);
  if (!actor) return new Response(null, { status: 401, headers: privateHeaders });
  const parsed = panelFileId.safeParse((await params).id);
  const file = parsed.success && await privateFile(actor, parsed.data);
  if (!file) return new Response(null, { status: 404, headers: privateHeaders });
  const bytes = new Uint8Array(file.content);
  const headers = {
    ...privateHeaders,
    "Content-Type": file.contentType,
    "Content-Disposition": "inline; filename*=UTF-8''" + encodeURIComponent(file.name).replace(/['()*]/g, ""),
    "Accept-Ranges": "bytes",
  };
  const range = request.headers.get("range");
  if (!range) return new Response(bytes, { headers: { ...headers, "Content-Length": String(bytes.length) } });
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  const start = match?.[1] ? Number(match[1]) : Math.max(0, bytes.length - Number(match?.[2]));
  const end = match?.[1] && match[2] ? Math.min(bytes.length - 1, Number(match[2])) : bytes.length - 1;
  if (!match || !Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end || start >= bytes.length) {
    return new Response(null, { status: 416, headers: { ...headers, "Content-Range": "bytes */" + bytes.length } });
  }
  return new Response(bytes.slice(start, end + 1), { status: 206, headers: {
    ...headers, "Content-Range": `bytes ${start}-${end}/${bytes.length}`, "Content-Length": String(end - start + 1),
  } });
}
