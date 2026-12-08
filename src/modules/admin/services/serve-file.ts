import { open, stat } from "node:fs/promises";
import { Readable } from "node:stream";

/** Streams a file from disk with byte-range support (needed for video seeking). */
export async function serveFile(request: Request, file: string, contentType: string, headers: Record<string, string>) {
  const info = await stat(file).catch(() => undefined);
  if (!info?.isFile()) return new Response(null, { status: 404, headers });
  const size = info.size;
  const base = { ...headers, "Content-Type": contentType, "Accept-Ranges": "bytes", "X-Content-Type-Options": "nosniff" };
  const range = request.headers.get("range");
  let start = 0, end = size - 1, status = 200;
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (match) {
      start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
      end = match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
    }
    if (!match || !Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end || start >= size) {
      return new Response(null, { status: 416, headers: { ...base, "Content-Range": "bytes */" + size } });
    }
    status = 206;
  }
  const handle = await open(file, "r");
  const stream = handle.createReadStream({ start, end, autoClose: true });
  return new Response(Readable.toWeb(stream) as ReadableStream, { status, headers: {
    ...base, "Content-Length": String(end - start + 1),
    ...(status === 206 ? { "Content-Range": `bytes ${start}-${end}/${size}` } : {}),
  } });
}
