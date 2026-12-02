import { panelDb as db } from "@/modules/panels/services/db";
import { getClubRules } from "@/modules/admin/services/records";
import type { PanelActor } from "@/modules/panels/services/session";
import type { ReceptionActionFor } from "../types";
import { allow, award, need } from "@/modules/panels/services/shared-workflow";
import { tehranDay } from "@/core/i18n/civil-date";

export { decideAction, scheduleReferralAction } from "../schemas/actions";

export async function decide(actor: PanelActor, action: ReceptionActionFor<"decide">) {
  allow(actor, "reception");
  if (action.status === "confirmed") need(action.date, "تاریخ را انتخاب کنید.");
  if (action.status === "rejected") need(action.reason, "دلیل رد را وارد کنید.");
  if (action.status === "completed") need(action.date && action.date <= tehranDay(), "تاریخ انجام معتبر نیست.");
  const changed = await db.surgery.updateMany({
    where: { id: action.id, status: action.status === "completed" ? "confirmed" : "waiting" },
    data: { status: action.status,
      ...(action.status === "completed" ? { completedDate: action.date } : {
        confirmedDate: action.status === "confirmed" ? action.date : null,
        confirmedTime: action.status === "confirmed" ? action.time || null : null,
        rejectionReason: action.reason || null,
      }),
    },
  });
  need(changed.count, "وضعیت نوبت تغییر کرده است.", 409);
  return;
}

export async function scheduleReferral(actor: PanelActor, action: ReceptionActionFor<"scheduleReferral">) {
  allow(actor, "reception");
  need(action.date >= tehranDay(), "روز مراجعه را از امروز به بعد انتخاب کنید.");
  const rules = await getClubRules();
  await db.$transaction(async (tx) => {
    const row = need(await tx.patientRequest.findFirst({ where: { id: action.id, status: "pending" },
      include: { patient: { select: { userId: true } } },
    }), "درخواست در دسترس نیست.", 404);
    const changed = await tx.patientRequest.updateMany({
      where: { id: row.id, status: "pending" },
      data: { status: "scheduled", appointmentDate: action.date, appointmentTime: action.time || null },
    });
    need(changed.count, "درخواست قبلاً بررسی شده است.", 409);
    const localDate = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { dateStyle: "long", timeZone: "UTC" })
      .format(new Date(action.date + "T12:00:00Z"));
    const when = localDate + (action.time ? "، ساعت " + action.time : "");
    await tx.message.create({ data: {
      userId: row.patient.userId, subject: "تاریخ نوبت شما مشخص شد", sender: "پذیرش",
      body: `تاریخ مراجعه شما ${when} است. کد پیگیری: ${row.trackingCode}`,
      action: "appointment", actionId: row.id,
    } });
    if (!await tx.pointTransaction.findUnique({ where: { patientId_eventKey: { patientId: row.patientId, eventKey: "appointment" } } })) {
      if (rules.visit) await award(tx, row.patientId, "appointment", rules.visit, "نوبت تأییدشده از پنل بیمار");
    }
  }, { isolationLevel: "Serializable" });
  return;
}
