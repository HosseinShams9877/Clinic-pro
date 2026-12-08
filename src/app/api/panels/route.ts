import { privateHeaders, sameOrigin, sessionActor } from "@/modules/panels/services/session";
import { readBody } from "@/modules/panels/request-body";
import { readPanel } from "@/modules/panels/services/read";
import { mutatePanel } from "@/modules/panels/services/workflows";
import { panelAction } from "@/modules/panels/schemas/request";
import { PanelError } from "@/modules/panels/services/shared-workflow";

const fail = (status: number, error: string) => Response.json({ error }, { status, headers: privateHeaders });
const success = (data: unknown) => Response.json(data, { headers: privateHeaders });

export async function GET(request: Request) {
  const actor = await sessionActor(request);
  return actor ? success(await readPanel(actor)) : fail(401, "لطفاً دوباره وارد شوید.");
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return fail(403, "دسترسی مجاز نیست.");
  const actor = await sessionActor(request);
  if (!actor) return fail(401, "لطفاً دوباره وارد شوید.");
  const json = request.headers.get("content-type")?.startsWith("application/json");
  let payload: unknown;
  let file: File | undefined;
  try {
    const body = await readBody(request, json ? 100_000 : actor.role === "admin" ? 52_000_000 : 1_600_000);
    if (json) payload = await body.json();
    else {
      const form = await body.formData();
      payload = JSON.parse(String(form.get("payload")));
      const attachment = form.get("file");
      if (attachment instanceof File) file = attachment;
    }
  } catch (error) {
    return error instanceof PanelError ? fail(error.status, error.message) : fail(400, "اطلاعات ارسالی معتبر نیست.");
  }
  const parsed = panelAction.safeParse(payload);
  if (!parsed.success) return fail(400, "اطلاعات ارسالی معتبر نیست.");
  try {
    const result = await mutatePanel(actor, parsed.data, file);
    return success({ result, data: await readPanel(actor) });
  } catch (error) {
    if (error instanceof PanelError) return fail(error.status, error.message);
    if (typeof error === "object" && error && "code" in error && ["P2002", "P2034"].includes(String(error.code))) {
      return fail(409, "این تغییر قبلاً ثبت شده یا هم‌زمان در حال ثبت است.");
    }
    console.error("Panel operation failed", parsed.data.action);
    return fail(500, "ثبت تغییر انجام نشد. دوباره تلاش کنید.");
  }
}
