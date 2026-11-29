import { panelRedirect } from "@/modules/panels/document";
import { expiredCookie, privateHeaders, sameOrigin, signOut } from "@/modules/panels/services/session";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return new Response(null, { status: 403, headers: privateHeaders });
  await signOut(request);
  return panelRedirect("/login", expiredCookie);
}
