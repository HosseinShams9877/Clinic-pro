import { privateHeaders, sessionActor } from "@/modules/panels/services/session";
import { readCmsCatalog } from "@/modules/admin/services/cms";

export async function GET(request: Request) {
  const actor = await sessionActor(request);
  if (actor?.role !== "admin") return new Response(null, { status: actor ? 403 : 401, headers: privateHeaders });
  return Response.json(await readCmsCatalog(actor), { headers: privateHeaders });
}
