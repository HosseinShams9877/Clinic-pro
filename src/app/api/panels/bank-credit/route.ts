import { FixedWindowRateLimiter } from "@/core/rateLimit";
import { LOAN_RATE_LIMITS } from "@/modules/loan/constants";
import { serviceCreditAction } from "@/modules/loan/schemas/serviceCredit";
import { JetPayError } from "@/modules/loan/services/jetpay";
import { changeServiceCredit } from "@/modules/loan/services/serviceCredit";
import { readPatientServiceCredit } from "@/modules/loan/services/serviceCreditViews";
import { readBody } from "@/modules/panels/request-body";
import { privateHeaders, sameOrigin, sessionActor } from "@/modules/panels/services/session";
import { PanelError } from "@/modules/panels/services/shared-workflow";

const limits = {
  balance: new FixedWindowRateLimiter(LOAN_RATE_LIMITS.inquiry.limit, LOAN_RATE_LIMITS.inquiry.windowMs),
  otp: new FixedWindowRateLimiter(LOAN_RATE_LIMITS.sendOtp.limit, LOAN_RATE_LIMITS.sendOtp.windowMs),
  purchase: new FixedWindowRateLimiter(LOAN_RATE_LIMITS.verify.limit, LOAN_RATE_LIMITS.verify.windowMs),
  checkStatus: new FixedWindowRateLimiter(LOAN_RATE_LIMITS.status.limit, LOAN_RATE_LIMITS.status.windowMs),
};

const fail = (status: number, error: string) => Response.json({ error }, { status, headers: privateHeaders });
const invalidInput = "اطلاعات پرداخت معتبر نیست.";

async function patientSession(request: Request) {
  const actor = await sessionActor(request);
  if (!actor) throw new PanelError("لطفاً دوباره وارد شوید.", 401);
  if (actor.role !== "patient" || !actor.patientId) throw new PanelError("دسترسی مجاز نیست.", 403);
  return actor.patientId;
}

async function snapshot(patientId: string) {
  return Response.json(await readPatientServiceCredit(patientId), { headers: privateHeaders });
}

function failure(error: unknown) {
  if (error instanceof PanelError) return fail(error.status, error.message);
  if (error instanceof JetPayError) return fail(error.code === 0 ? 503 : 502, error.fa);
  if (error instanceof Error && error.name === "ZodError") return fail(502, "پاسخ بانک قابل خواندن نیست.");
  if (error && typeof error === "object" && "code" in error && ["P2002", "P2034"].includes(String(error.code))) {
    return fail(409, "وضعیت این پرداخت تغییر کرده است. دوباره بررسی کنید.");
  }
  return fail(500, "ارتباط با سرویس اعتبار بانکی برقرار نشد.");
}

export async function GET(request: Request) {
  try {
    return await snapshot(await patientSession(request));
  } catch (error) {
    return failure(error);
  }
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return fail(403, "دسترسی مجاز نیست.");
  try {
    const patientId = await patientSession(request);
    const body = await readBody(request, 4_096);
    const parsed = serviceCreditAction.safeParse(await body.json().catch(() => null));
    if (!parsed.success) return fail(400, invalidInput);
    const { action } = parsed.data;
    const limiter = action === "cancel" ? undefined : action === "sendOtp" || action === "resendOtp" ? limits.otp : limits[action];
    if (limiter && !limiter.allow(patientId)) return fail(429, "تعداد درخواست‌ها زیاد است. کمی بعد دوباره تلاش کنید.");
    await changeServiceCredit(patientId, parsed.data);
    return await snapshot(patientId);
  } catch (error) {
    return failure(error);
  }
}
