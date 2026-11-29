import type { Prisma } from "@prisma/client";
import { panelDb as db } from "./db";
import { fileUrl, loanInclude, loanView, referralInclude, referralView, shareInclude, shareView, surgeryInclude, surgeryView } from "./views";

export async function getSurgeries(where: Prisma.SurgeryWhereInput) {
  const rows = await db.surgery.findMany({ where, include: surgeryInclude, orderBy: { proposedDate: "desc" } });
  return rows.map(surgeryView);
}

export async function getShares(where: Prisma.SurgeryShareWhereInput) {
  const rows = await db.surgeryShare.findMany({ where, include: shareInclude, orderBy: { createdAt: "desc" } });
  return rows.map(shareView);
}

export async function getDoctors() {
  const rows = await db.doctor.findMany({ where: { user: { enabled: true } }, select: {
    id: true, user: { select: { displayName: true } },
  } });
  return rows.map((row) => ({ id: row.id, name: row.user.displayName }));
}

export async function getReferrals() {
  const rows = await db.patientRequest.findMany({ include: referralInclude, orderBy: { createdAt: "desc" } });
  return rows.map(referralView);
}

export async function getLoans() {
  const rows = await db.panelLoanCase.findMany({ include: loanInclude });
  return rows.map(loanView);
}

export async function getVoices(where: Prisma.VoiceMessageWhereInput) {
  const voices = await db.voiceMessage.findMany({
    where,
    select: { id: true, filePath: true, description: true, createdAt: true, archivedAt: true,
      doctor: { select: { user: { select: { displayName: true } } } },
      secretary: { select: { displayName: true } }, surgeries: { select: { id: true } },
    }, orderBy: { createdAt: "desc" },
  });
  return voices.map((v) => ({
    id: v.id, audio: fileUrl(v.filePath), note: v.description ?? "", at: v.createdAt.toISOString(),
    resolved: v.archivedAt?.toISOString(), doctor: v.doctor.user.displayName, secretary: v.secretary?.displayName,
    links: v.surgeries.map((s) => s.id),
  }));
}
