import { panelDb as db } from "@/modules/panels/services/db";
import type { PanelActor } from "@/modules/panels/services/session";
import { fileUrl, dayOf, getMessages } from "@/modules/panels/services/views";
import { tehranDay } from "@/core/i18n/civil-date";
import { storedRequestSchema } from "../schemas/stored-request";
import { persianMonths as months } from "../constants/calendar";

export async function readPersonnelRequestsForAdmin() {
  const requests = await db.personnelRequest.findMany({ orderBy: { createdAt: "desc" }, take: 200,
    select: { id: true, trackingCode: true, type: true, status: true, adminResponse: true, dataJson: true, createdAt: true,
      personnel: { select: { user: { select: { displayName: true } } } } } });
  return requests.map(({ personnel, createdAt, dataJson, ...row }) =>
    ({ ...row, name: personnel.user.displayName, date: dayOf(createdAt), details: storedRequestSchema.parse(dataJson) }));
}

export async function readPersonnel(actor: PanelActor) {
  const personnelId = actor.personnelId!;
  const [profile, shifts, payslips, requests, messages, documents, circulars, lunch] = await Promise.all([
    db.personnelProfile.findUniqueOrThrow({ where: { id: personnelId } }),
    db.shift.findMany({ where: { personnelId } }),
    db.payslip.findMany({ where: { personnelId }, orderBy: [{ year: "desc" }, { month: "desc" }] }),
    db.personnelRequest.findMany({ where: { personnelId }, orderBy: { createdAt: "desc" } }),
    getMessages(actor.id),
    db.personnelDocument.findMany({ where: { personnelId } }),
    db.personnelCircular.findMany({ orderBy: { date: "desc" } }),
    db.lunchChoice.findUnique({ where: { personnelId_date: { personnelId, date: tehranDay() } } }),
  ]);
  return {
    profile: { name: actor.displayName, code: profile.staffCode,
      nationalId: profile.nationalCode.slice(0, 2) + "••••••" + profile.nationalCode.slice(-2),
      phone: profile.mobile.slice(0, 2) + "•••••••" + profile.mobile.slice(-2),
      position: profile.position, unit: profile.unit, employment: profile.employment, start: profile.startDate },
    shifts: shifts.map((s) => ({ date: s.date, type: s.type, start: s.startTime, end: s.endTime })),
    payslips: payslips.map((p) => ({
      id: p.id, year: p.year, month: months[p.month - 1], date: p.paymentDate,
      income: [Number(p.baseSalary), Number(p.overtime), Number(p.shiftBonus)], deductions: [Number(p.deductions)],
      net: Number(p.netPay), file: p.downloadUrl ? fileUrl(p.downloadUrl) : null,
    })),
    requests: requests.map((r) => ({ id: r.trackingCode, type: r.type, status: r.status === "pending" ? "waiting" : r.status,
      date: dayOf(r.createdAt), response: r.adminResponse, ...storedRequestSchema.parse(r.dataJson),
    })),
    messages,
    documents: documents.map((d) => ({ name: d.title, date: d.date, file: fileUrl(d.fileId) })),
    circulars: circulars.map((d) => ({ id: d.number, name: d.title, date: d.date, kind: d.kind,
      unit: d.unit, text: d.body, file: d.fileId ? fileUrl(d.fileId) : null,
    })),
    lunch: lunch ? { day: lunch.date, attendance: lunch.attendance, meal: lunch.mealId } : null,
  };
}
