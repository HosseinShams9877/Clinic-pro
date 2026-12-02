import { panelDb as db } from "@/modules/panels/services/db";
import type { PanelActor } from "@/modules/panels/services/session";
import { fileUrl, dayOf, getMessages, loanInclude, loanView, referralInclude, referralView } from "@/modules/panels/services/views";
import { mobileTest } from "@/modules/panels/services/shared-workflow";
import { hasPanelPermission } from "@/modules/admin/services/permissions";
import { getClubRules, getPatientCampaigns } from "@/modules/admin/services/records";
import { tehranDay } from "@/core/i18n/civil-date";

export async function readPatient(actor: PanelActor) {
  const patientId = actor.patientId!;
  const showLabs = await hasPanelPermission(actor, "viewLabs");
  const [profile, referrals, labs, messages, survey, points, loan, clubRules, campaigns] = await Promise.all([
    db.patientProfile.findUniqueOrThrow({ where: { id: patientId }, select: {
      nationalCode: true, mobile: true, fileCode: true, points: true,
    } }),
    db.patientRequest.findMany({ where: { patientId }, include: referralInclude, orderBy: { createdAt: "desc" } }),
    showLabs ? db.labResult.findMany({ where: { patientId }, orderBy: { date: "desc" } }) : [],
    getMessages(actor.id),
    db.survey.findUnique({ where: { patientId }, select: { submittedAt: true } }),
    db.pointTransaction.findMany({ where: { patientId }, orderBy: { createdAt: "desc" } }),
    db.panelLoanCase.findUnique({ where: { patientId }, include: loanInclude }),
    getClubRules(), getPatientCampaigns(patientId, tehranDay()),
  ]);
  return {
    profile: { code: profile.fileCode, phone: profile.mobile,
      nationalId: profile.nationalCode.slice(0, 3) + "•••••" + profile.nationalCode.slice(-2),
      testNationalId: mobileTest() ? profile.nationalCode : undefined,
      displayName: actor.displayName, points: profile.points },
    referrals: referrals.map(referralView),
    labs: labs.map((r) => ({
      id: r.id, name: r.testName, date: r.date, ready: r.status === "ready" && r.filePath ? r.readyDate ?? r.date : null,
      pdf: r.filePath ? fileUrl(r.filePath) : "",
    })),
    messages: showLabs ? messages : messages.filter((row) => !row.path?.startsWith("#patient-tests/")),
    survey: Boolean(survey), clubRules, campaigns, points: points.map((p) => ({
      event: p.eventKey, title: p.reason, points: p.amount, code: p.rewardCode, date: dayOf(p.createdAt),
    })),
    loans: loan ? [{ ...loanView(loan), nationalId: undefined }] : [], mobileTest: mobileTest(),
  };
}
