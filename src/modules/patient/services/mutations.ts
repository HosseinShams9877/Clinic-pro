import { panelDb as db } from "@/modules/panels/services/db";
import { getClubRules } from "@/modules/admin/services/records";
import type { PanelActor } from "@/modules/panels/services/session";
import type { PatientActionFor } from "../types";
import { allow, award, code, mobileTest, need, upload } from "@/modules/panels/services/shared-workflow";
import { randomInt } from "node:crypto";
import { digest } from "@/modules/panels/services/session";
import { rewards } from "../constants/rewards";

export { referralAction, loanCheckAction, loanApplyAction, surveyAction, rewardAction, mobileStartAction, mobileConfirmAction } from "../schemas/actions";

export async function referral(actor: PanelActor, action: PatientActionFor<"referral">, file?: File) {
  allow(actor, "patient");
  await db.patientRequest.create({ data: {
    patient: { connect: { id: actor.patientId } }, description: action.description, trackingCode: code("RQ-"),
    image: { create: await upload(file, false) },
  } });
  return;
}

export async function loanApply(actor: PanelActor, action: PatientActionFor<"loanCheck" | "loanApply">) {
  allow(actor, "patient");
  const profile = await db.patientProfile.findUnique({ where: { id: actor.patientId } });
  need(profile?.nationalCode === action.nationalId, "کد ملی باید با پرونده شما یکسان باشد.", 403);
  if (action.action === "loanCheck") return;
  const requestId = code("LN-");
  await db.loanRequest.create({ data: {
    nationalCode: "", amount: 0n, creditId: "", requestId, status: "review",
    panelCase: { create: { patientId: actor.patientId! } },
  } });
  return;
}

export async function survey(actor: PanelActor, action: PatientActionFor<"survey">) {
  allow(actor, "patient");
  const rules = await getClubRules();
  await db.$transaction(async (tx) => {
    await tx.survey.create({ data: {
      patientId: actor.patientId!, answers: { ...action.answers, comment: action.comment ?? "" },
    } });
    if (rules.survey) await award(tx, actor.patientId!, "survey", rules.survey, "تکمیل نظرسنجی تجربه بیمار");
  }, { isolationLevel: "Serializable" });
  return;
}

export async function reward(actor: PanelActor, action: PatientActionFor<"reward">) {
  allow(actor, "patient");
  const [standard, reason] = rewards[action.id];
  const delta = action.id === "visit" ? -(await getClubRules()).discount : standard;
  await db.$transaction((tx) => award(tx, actor.patientId!, action.id, delta, reason, delta < 0 ? code("KH-") : undefined),
    { isolationLevel: "Serializable" });
  return;
}

export async function mobileStart(actor: PanelActor, action: PatientActionFor<"mobileStart">) {
  allow(actor, "patient");
  need(mobileTest(), "ارسال کد تأیید در این محیط فعال نیست.", 503);
  const otp = String(randomInt(100000, 1000000));
  const existing = await db.patientMobileChallenge.findUnique({ where: { patientId: actor.patientId! } });
  need(!existing || existing.expiresAt.getTime() - Date.now() < 4.5 * 60_000, "برای ارسال دوباره کمی صبر کنید.", 429);
  const values = { mobile: action.mobile, codeHash: digest(actor.patientId! + ":" + otp),
    expiresAt: new Date(Date.now() + 5 * 60_000), attempts: 0 };
  await db.patientMobileChallenge.upsert({
    where: { patientId: actor.patientId! }, create: { patientId: actor.patientId!, ...values }, update: values,
  });
  return { code: otp };
}

export async function mobileConfirm(actor: PanelActor, action: PatientActionFor<"mobileConfirm">) {
  allow(actor, "patient");
  need(mobileTest(), "ارسال کد تأیید در این محیط فعال نیست.", 503);
  const valid = await db.$transaction(async (tx) => {
    const where = { patientId: actor.patientId!, expiresAt: { gt: new Date() }, attempts: { lt: 5 } };
    const counted = await tx.patientMobileChallenge.updateMany({ where, data: { attempts: { increment: 1 } } });
    if (!counted.count) return false;
    const pending = await tx.patientMobileChallenge.findUnique({ where: { patientId: actor.patientId! } });
    if (!pending || pending.codeHash !== digest(actor.patientId! + ":" + action.code)) return false;
    await tx.patientProfile.update({ where: { id: actor.patientId! }, data: { mobile: pending.mobile } });
    await tx.patientMobileChallenge.delete({ where: { patientId: actor.patientId! } });
    return true;
  }, { isolationLevel: "Serializable" });
  need(valid, "کد تأیید نامعتبر یا منقضی است.");
  return;
}
