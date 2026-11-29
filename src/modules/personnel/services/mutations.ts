import { panelDb as db } from "@/modules/panels/services/db";
import type { PanelActor } from "@/modules/panels/services/session";
import type { PersonnelActionFor } from "../types";
import { allow, code, need } from "@/modules/panels/services/shared-workflow";
import { tehranDay, tehranHour } from "@/core/i18n/civil-date";

export { staffRequestAction, lunchAction } from "../schemas/actions";

export async function staffRequest(actor: PanelActor, action: PersonnelActionFor<"staffRequest">) {
  allow(actor, "personnel");
  const { type, from, to, amount: requested, note, field } = action;
  if (type === "مرخصی") need(from && to && from <= to, "بازهٔ تاریخ معتبر انتخاب کنید.");
  if (type === "جابه‌جایی شیفت") need(from && (!to || from <= to), "تاریخ شیفت را انتخاب کنید.");
  if (type === "مساعده" || type === "مساعدت و کمک") need(requested, "مبلغ درخواستی معتبر وارد کنید.");
  if (type === "اصلاح اطلاعات") need(field && note, "اطلاعات و توضیح اصلاح را وارد کنید.");
  await db.personnelRequest.create({ data: {
    personnelId: actor.personnelId!, type, trackingCode: code("ST-"),
    dataJson: { ...(from && { from }), ...(to && { to }), ...(requested && { amount: requested }),
      ...(field && { field }), note: note ?? "" },
  } });
  return;
}

export async function lunch(actor: PanelActor, action: PersonnelActionFor<"lunch">) {
  allow(actor, "personnel");
  const now = new Date();
  const hour = tehranHour(now);
  need(hour >= 10 && hour < 14, "مهلت ثبت ناهار به پایان رسیده است.", 409);
  const mealId = action.attendance === "yes" ? action.meal : null;
  if (action.attendance === "yes") need(mealId && ["chicken", "stew", "vegetable"].includes(mealId), "غذا را انتخاب کنید.");
  const date = tehranDay(now);
  await db.lunchChoice.upsert({
    where: { personnelId_date: { personnelId: actor.personnelId!, date } },
    create: { personnelId: actor.personnelId!, date, attendance: action.attendance, mealId },
    update: { attendance: action.attendance, mealId },
  });
}
