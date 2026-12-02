import type { Prisma } from "@prisma/client";
import { panelDb as db } from "./db";
import { tehranDay } from "@/core/i18n/civil-date";
import { surgeryCode } from "./record-code";
import { getThreadStates } from "./threads";

export const fileUrl = (id: string) => "/api/panels/files/" + encodeURIComponent(id);
export const dayOf = (date: Date) => tehranDay(date);
export const surgeryInclude = { doctor: { select: { user: { select: { displayName: true } } } },
  author: { select: { role: true } }, shareLink: { select: { share: { select: { status: true } } } },
} satisfies Prisma.SurgeryInclude;
type SurgeryRow = Prisma.SurgeryGetPayload<{ include: typeof surgeryInclude }>;
export const surgeryView = (r: SurgeryRow) => ({
  id: r.id, code: surgeryCode(r.id), doctorId: r.doctorId, doctor: r.doctor.user.displayName, name: r.patientName,
  phone: r.patientPhone, type: r.surgeryType, source: r.author.role === "secretary" ? "office" : r.author.role,
  date: r.confirmedDate ?? r.proposedDate, d: r.confirmedDate ?? r.proposedDate, proposed: r.proposedDate,
  time: r.confirmedTime ?? "", status: r.status, reason: r.rejectionReason, voiceId: r.voiceId,
  completed: r.completedDate, share: r.shareLink?.share.status ?? "pending",
});
export const shareInclude = {
  doctor: { select: { user: { select: { displayName: true } } } },
  items: { include: { surgery: true } }, payments: { orderBy: { date: "asc" } },
} satisfies Prisma.SurgeryShareInclude;
export const shareView = (share: Prisma.SurgeryShareGetPayload<{ include: typeof shareInclude }>) => ({
  id: share.id, doctor: share.doctor.user.displayName, date: dayOf(share.createdAt),
  mode: share.items.some((item) => item.amount != null) ? "each" : "total",
  total: Number(share.amount), paid: Number(share.paidAmount),
  ...(share.dueDate ? { dueDate: share.dueDate } : {}),
  cases: share.items.map(({ surgery, amount }) => ({
    id: surgery.id, code: surgeryCode(surgery.id), doctor: share.doctor.user.displayName, patient: surgery.patientName,
    type: surgery.surgeryType, date: surgery.completedDate!, amount: amount == null ? undefined : Number(amount),
  })).sort((a, b) => a.date.localeCompare(b.date)),
  payments: share.payments.map((p) => ({
    id: p.id, amount: Number(p.amount), method: p.method, date: p.date, status: p.status, reference: p.referenceNumber ?? "",
    ...(p.scheduledFor ? { scheduledFor: p.scheduledFor } : {}),
  })),
});
export const referralInclude = {
  patient: { select: { fileCode: true, user: { select: { displayName: true } } } },
  image: { select: { name: true } },
} satisfies Prisma.PatientRequestInclude;
export const referralView = (r: Prisma.PatientRequestGetPayload<{ include: typeof referralInclude }>) => ({
  id: r.trackingCode, dbId: r.id, patientCode: r.patient.fileCode, patient: r.patient.user.displayName,
  createdAt: r.createdAt.toISOString(), note: r.description ?? "", attachment: fileUrl(r.imagePath),
  filename: r.image.name, appointment: r.appointmentDate ? {
    date: r.appointmentDate, time: r.appointmentTime ?? "",
    sms: "تاریخ مراجعه " + new Intl.DateTimeFormat("fa-IR-u-ca-persian", { dateStyle: "long", timeZone: "UTC" })
      .format(new Date(r.appointmentDate + "T12:00:00Z")) + (r.appointmentTime ? "، ساعت " + r.appointmentTime : ""),
  } : null,
});
export const loanInclude = { loan: true, patient: { select: {
  nationalCode: true, user: { select: { displayName: true } },
} } } satisfies Prisma.PanelLoanCaseInclude;
export const loanView = (r: Prisma.PanelLoanCaseGetPayload<{ include: typeof loanInclude }>) => ({
  id: r.loan.requestId, dbId: r.loan.id, patient: r.patient.user.displayName, nationalId: r.patient.nationalCode,
  date: dayOf(r.loan.createdAt), amount: Number(r.loan.amount), status: r.loan.status,
  approved: r.approvedAmount ? Number(r.approvedAmount) : undefined,
  deposited: r.depositedAt ? Number(r.depositedAmount ?? r.approvedAmount) : undefined,
  depositDate: r.depositedAt, reference: r.depositReference, record: r.depositRecord ?? r.loan.requestId,
});

export async function getMessages(userId: string) {
  const rows = await db.message.findMany({ where: { userId }, orderBy: { createdAt: "desc" },
    select: { id: true, subject: true, sender: true, body: true, createdAt: true, readAt: true, action: true, actionId: true },
  });
  const actions: Record<string, [string, string]> = {
    appointment: ["#patient-appointments", "مشاهده نوبت"], lab: ["#patient-tests", "مشاهده نتیجه"],
    reward: ["#patient-rewards", "مشاهده امتیازها"], shifts: ["#staff/shifts", "مشاهده برنامه شیفت"],
    payroll: ["#staff/payroll", "مشاهده فیش‌های حقوقی"], requests: ["#staff/requests", "مشاهده درخواست‌ها"],
    lunch: ["#staff/lunch", "مشاهده ناهار"],
  };
  const threads = await getThreadStates(rows.filter((row) => row.action === "thread").map((row) => row.id));
  return rows.map((r) => {
    const [base, label] = actions[r.action ?? ""] ?? [];
    const path = r.action === "lab" && r.actionId ? base + "/" + r.actionId : base;
    const thread = threads.get(r.id);
    return { id: r.id, title: r.subject, sender: r.sender, text: r.body,
      date: dayOf(thread ? new Date(thread.activity) : r.createdAt), read: Boolean(r.readAt), ...(thread ? { thread } : {}),
      path, action: label,
    };
  });
}
