import { PanelError } from "./services/shared-workflow";

export async function readBody(request: Request, limit: number) {
  const type = request.headers.get("content-type") ?? "";
  if (Number(request.headers.get("content-length")) > limit) {
    throw new PanelError("حجم درخواست بیش از حد مجاز است.", 413);
  }
  const reader = request.body?.getReader();
  const parts: Uint8Array<ArrayBuffer>[] = [];
  let length = 0;
  if (reader) {
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        length += value.byteLength;
        if (length > limit) {
          void reader.cancel();
          throw new PanelError("حجم درخواست بیش از حد مجاز است.", 413);
        }
        parts.push(new Uint8Array(value));
      }
    } finally { reader.releaseLock(); }
  }
  return new Response(new Blob(parts), { headers: { "Content-Type": type } });
}
