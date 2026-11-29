import { loginDocument, panelRedirect } from "@/modules/panels/document";
import { privateHeaders, sameOrigin, sessionActor, signIn } from "@/modules/panels/services/session";
import { readBody } from "@/modules/panels/request-body";

export async function GET(request: Request) {
  const actor = await sessionActor(request);
  return actor ? panelRedirect("/panel/" + actor.role) : loginDocument(new URL(request.url).searchParams.has("invalid"));
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return new Response(null, { status: 403, headers: privateHeaders });
  const form = await readBody(request, 8_000).then((body) => body.formData()).catch(() => null);
  const session = form && await signIn(request, form);
  return session ? panelRedirect("/panel/" + session.role, session.cookie) : panelRedirect("/login?invalid=1");
}
