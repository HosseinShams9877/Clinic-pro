import type { Prisma } from "@prisma/client";
import { panelDb as db } from "@/modules/panels/services/db";
import { creditOfferSchema, serviceCreditStatus as status, type ServiceCreditSummary } from "../schemas/serviceCredit";

const referral = { select: { trackingCode: true } };
const include = { patientRequest: referral } satisfies Prisma.ServiceCreditPaymentInclude;
type PaymentRow = Prisma.ServiceCreditPaymentGetPayload<{ include: typeof include }>;

function paymentSummary(row: PaymentRow): ServiceCreditSummary {
  return {
    id: row.id,
    serviceName: row.serviceName,
    creditName: row.creditName,
    amount: row.amount === null ? null : Number(row.amount),
    referenceNumber: row.referenceNumber,
    referralCode: row.patientRequest?.trackingCode ?? null,
    updatedAt: row.updatedAt.toISOString(),
    status: row.status as ServiceCreditSummary["status"],
  };
}

export async function readPatientServiceCredit(patientId: string) {
  const rows = await db.serviceCreditPayment.findMany({
    where: { patientId, OR: [{ activePatientId: patientId }, { status: { in: [status.confirmed, status.failed] } }] },
    include, orderBy: { updatedAt: "desc" },
  });
  const active = rows.find((row) => row.activePatientId !== null);
  return {
    active: active ? { ...paymentSummary(active), offers: creditOfferSchema.array().parse(active.credits ?? []) } : null,
    history: rows.filter((row) => row.activePatientId === null).map(paymentSummary),
  };
}

export async function getClinicServiceCreditPayments(accounting: boolean) {
  const statuses: string[] = [status.confirmed];
  if (accounting) statuses.push(status.purchaseRequested, status.purchased, status.confirmRequested, status.review);
  const rows = await db.serviceCreditPayment.findMany({
    where: { status: { in: statuses } },
    include: { ...include, patient: { select: { fileCode: true, user: { select: { displayName: true } } } } },
    orderBy: { updatedAt: "desc" },
  });
  return rows.map((row) => ({
    ...paymentSummary(row),
    patient: row.patient.user.displayName,
    fileCode: row.patient.fileCode,
    bankRequestId: accounting ? row.bankRequestId : undefined,
  }));
}
export type ClinicServiceCreditPayment = Awaited<ReturnType<typeof getClinicServiceCreditPayments>>[number];
