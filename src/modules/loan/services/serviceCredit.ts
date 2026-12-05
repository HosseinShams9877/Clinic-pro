import type { ServiceCreditPayment } from "@prisma/client";
import { shiftDays, tehranDay } from "@/core/i18n/civil-date";
import { panelDb as db } from "@/modules/panels/services/db";
import { PanelError } from "@/modules/panels/services/shared-workflow";
import { BANK_STATUS, BANK_STEP, OTP_RESEND_COOLDOWN_MS } from "../constants";
import { confirmRequestSchema, nationalCodeSchema } from "../schemas/loanSchemas";
import { creditOfferSchema, serviceCreditStatus as status, type ServiceCreditAction } from "../schemas/serviceCredit";
import { getJetPayClient, JetPayError, type JetPayClient } from "./jetpay";

type Payment = ServiceCreditPayment;
type SendOtp = Extract<ServiceCreditAction, { action: "sendOtp" }>;
const ambiguousWrite = { retryNetwork: false };
const busy = "این پرداخت قبلاً تغییر کرده است. وضعیت فعلی را بررسی کنید.";

// JetPay v1.2.0 §1-8 and §1-9: these rejections give a definite outcome.
const otpErrors = new Set([500001, 500003, 500006, 500007, 500011]);
const rejectedPurchase = new Set([11000003, 11000007, 55500048, 55500054]);
const confirmNotReady = 14000010;
const alreadyConfirmed = 55500056;
const purchaseFailed = 14000084;
const orderExpired = 700007;

async function nationalCode(patientId: string) {
  const patient = await db.patientProfile.findUniqueOrThrow({
    where: { id: patientId }, select: { nationalCode: true },
  });
  const code = nationalCodeSchema.safeParse(patient.nationalCode);
  if (!code.success) throw new PanelError("کد ملی ثبت‌شده در پرونده معتبر نیست.", 400);
  return code.data;
}

async function balance(patientId: string, bank: JetPayClient) {
  if (await db.serviceCreditPayment.findUnique({ where: { activePatientId: patientId }, select: { id: true } })) return;
  const result = await bank.accountBalance(await nationalCode(patientId));
  const credits = creditOfferSchema.array().parse(result.credits.map((credit) => ({
    id: credit.credit_info.credit_id,
    name: credit.credit_info.credit_name,
    balance: credit.credit_balance,
  })));
  if (!credits.length) return;
  try {
    await db.serviceCreditPayment.create({
      data: { patientId, activePatientId: patientId, bankRequestId: result.requestId, status: status.inquiry, credits },
    });
  } catch (error) {
    if (!(error && typeof error === "object" && "code" in error && error.code === "P2002") ||
      !(await db.serviceCreditPayment.findUnique({ where: { activePatientId: patientId }, select: { id: true } }))) throw error;
  }
}

async function storedTerms(payment: Payment) {
  if (payment.creditId === null || payment.amount === null) throw new PanelError(busy, 409);
  return {
    nationalCode: await nationalCode(payment.patientId),
    requestId: payment.bankRequestId,
    creditId: payment.creditId,
    amount: Number(payment.amount),
  };
}

async function sendOtp(payment: Payment, bank: JetPayClient, input?: SendOtp) {
  const otpRequestedAt = new Date();
  let terms;
  if (input) {
    if (payment.status !== status.inquiry) throw new PanelError(busy, 409);
    const offer = creditOfferSchema.array().parse(payment.credits).find((credit) => credit.id === input.creditId);
    if (!offer || offer.balance < input.amount) throw new PanelError("مبلغ از موجودی اعتبار انتخابی بیشتر است.", 400);
    if (input.referralId && !(await db.patientRequest.findFirst({
      where: { id: input.referralId, patientId: payment.patientId }, select: { id: true },
    }))) throw new PanelError("درخواست نوبت پیدا نشد.", 404);
    terms = {
      nationalCode: await nationalCode(payment.patientId),
      requestId: payment.bankRequestId, creditId: offer.id, amount: input.amount,
    };
    const claim = await db.serviceCreditPayment.updateMany({
      where: { id: payment.id, status: status.inquiry },
      data: {
        status: status.otpSending, otpRequestedAt, creditId: offer.id, creditName: offer.name,
        amount: BigInt(input.amount), serviceName: input.serviceName, patientRequestId: input.referralId,
      },
    });
    if (!claim.count) throw new PanelError(busy, 409);
  } else {
    terms = await storedTerms(payment);
    const claim = await db.serviceCreditPayment.updateMany({
      where: {
        id: payment.id, status: { in: [status.otpSending, status.otpRequested] },
        otpRequestedAt: { lte: new Date(+otpRequestedAt - OTP_RESEND_COOLDOWN_MS) },
      },
      data: { status: status.otpSending, otpRequestedAt },
    });
    if (!claim.count) throw new PanelError("برای ارسال دوبارهٔ کد، دو دقیقه صبر کنید.", 409);
  }
  try {
    await bank.sendOtp(terms);
  } finally {
    await db.serviceCreditPayment.updateMany({
      where: { id: payment.id, status: status.otpSending, otpRequestedAt },
      data: { status: status.otpRequested },
    });
  }
}

// An inconclusive response leaves the request claimed for reconciliation by bank request ID.
async function purchase(payment: Payment, otp: string, bank: JetPayClient) {
  const terms = await storedTerms(payment);
  if (payment.status !== status.otpRequested) throw new PanelError(busy, 409);
  await bank.token();
  const claim = await db.serviceCreditPayment.updateMany({
    where: { id: payment.id, status: status.otpRequested },
    data: { status: status.purchaseRequested },
  });
  if (!claim.count) throw new PanelError(busy, 409);

  const result = await bank.purchase({ ...terms, otp }, ambiguousWrite).catch(async (error: unknown) => {
    if (error instanceof JetPayError) {
      if (otpErrors.has(error.code)) await transition(payment.id, status.purchaseRequested, status.otpRequested);
      if (rejectedPurchase.has(error.code)) await transition(payment.id, status.purchaseRequested, status.failed);
    }
    throw error;
  });
  const referenceNumber = confirmRequestSchema.shape.referenceNumber.parse(result.referenceNumber);
  const matches = !result.creditInfo || (result.creditInfo.creditId === terms.creditId &&
    (result.creditInfo.usedAmount === undefined || result.creditInfo.usedAmount === terms.amount));
  await recordPurchase(payment.id, referenceNumber, result.status, matches);
}

async function transition(id: string, from: string, to: string) {
  const terminal = to === status.confirmed || to === status.failed || to === status.cancelled;
  return db.serviceCreditPayment.updateMany({
    where: { id, status: from },
    data: { status: to, ...(terminal ? { activePatientId: null } : {}) },
  });
}

async function recordPurchase(id: string, referenceNumber: string, bankStatus: string | undefined, matches: boolean) {
  const next = !matches ? status.review : bankStatus === BANK_STATUS.failed ? status.failed : status.purchased;
  await db.serviceCreditPayment.updateMany({
    where: { id, status: status.purchaseRequested },
    data: { referenceNumber, status: next, ...(next === status.failed ? { activePatientId: null } : {}) },
  });
}

async function recoverPurchase(payment: Payment, bank: JetPayClient) {
  const code = await nationalCode(payment.patientId);
  const day = tehranDay(payment.updatedAt);
  const tomorrow = shiftDays(day, 1);
  const today = tehranDay();
  const size = 50;
  for (let page = 1; page <= 100; page++) {
    const result = await bank.transactionList({
      nationalCode: code, fromDate: shiftDays(day, -1), toDate: tomorrow < today ? tomorrow : today, page, size,
    });
    const found = result.list.find((row) => row.requestId === payment.bankRequestId && row.referenceNumber);
    if (found) {
      const referenceNumber = confirmRequestSchema.shape.referenceNumber.parse(found.referenceNumber);
      const matches = (found.nationalCode === undefined || found.nationalCode === code) &&
        (found.totalAmount === undefined || found.totalAmount === Number(payment.amount)) &&
        (found.creditAmount === undefined || found.creditAmount === Number(payment.amount)) &&
        (found.cashAmount === undefined || found.cashAmount === 0);
      await recordPurchase(payment.id, referenceNumber, found.status, matches);
      break;
    }
    if (!result.list.length || page * size >= result.total) break;
  }
}

function amountMatches(expected: bigint | null, amount: string | undefined) {
  return amount === undefined || (/^\d+(?:\.0+)?$/.test(amount) && BigInt(amount.split(".")[0]!) === expected);
}

async function checkStatus(payment: Payment, bank: JetPayClient) {
  if (payment.status === status.purchaseRequested) {
    await recoverPurchase(payment, bank);
    payment = await db.serviceCreditPayment.findUniqueOrThrow({ where: { id: payment.id } });
  }
  const { id, referenceNumber, amount } = payment;
  if (!referenceNumber || (payment.status !== status.purchased && payment.status !== status.confirmRequested)) return;

  const steps = await bank.inquiry(referenceNumber).then((groups) => groups.flat()).catch(async (error: unknown) => {
    if (!(error instanceof JetPayError) || error.code !== orderExpired) throw error;
    await transition(id, payment.status, status.failed);
    return [];
  });
  if (steps.some((step) => step.step === "REFUND" && step.status === BANK_STATUS.refunded)) {
    await transition(id, payment.status, status.review);
    return;
  }
  const confirmed = steps.find((step) => step.step === BANK_STEP.confirm && step.status === BANK_STATUS.confirmed);
  if (confirmed) {
    await transition(id, payment.status, amountMatches(amount, confirmed.amount) ? status.confirmed : status.review);
    return;
  }
  const completed = steps.find((step) => step.step === BANK_STEP.purchase && step.status === BANK_STATUS.completed);
  if (!completed) {
    if (steps.some((step) => step.step === BANK_STEP.purchase && step.status === BANK_STATUS.failed)) {
      await transition(id, payment.status, status.failed);
    }
    return;
  }
  if (!amountMatches(amount, completed.amount)) {
    await transition(id, payment.status, status.review);
    return;
  }
  if (payment.status !== status.purchased) return;

  const claim = await transition(id, status.purchased, status.confirmRequested);
  if (!claim.count) return;
  const result = await bank.confirm(referenceNumber, ambiguousWrite).catch(async (error: unknown) => {
    if (!(error instanceof JetPayError)) throw error;
    if (error.code === confirmNotReady) await transition(id, status.confirmRequested, status.purchased);
    else if (error.code === purchaseFailed) await transition(id, status.confirmRequested, status.failed);
    else if (error.code !== alreadyConfirmed) throw error;
    return null;
  });
  if (!result) return;
  const matches = result.referenceNumber === referenceNumber &&
    (!result.creditInfo?.creditId || result.creditInfo.creditId === payment.creditId) &&
    amountMatches(amount, result.creditInfo?.confirmedAmount);
  if (!matches || result.status === BANK_STATUS.confirmed) {
    await transition(id, status.confirmRequested, matches ? status.confirmed : status.review);
  }
}

export async function changeServiceCredit(patientId: string, action: ServiceCreditAction) {
  if (action.action === "balance") return balance(patientId, getJetPayClient());
  const payment = await db.serviceCreditPayment.findFirst({ where: { id: action.id, patientId } });
  if (!payment) throw new PanelError("پرداخت پیدا نشد.", 404);
  if (action.action === "cancel") {
    const cancelled = await db.serviceCreditPayment.updateMany({
      where: { id: payment.id, status: { in: [status.inquiry, status.otpSending, status.otpRequested] } },
      data: { status: status.cancelled, activePatientId: null },
    });
    if (!cancelled.count && payment.status !== status.cancelled) throw new PanelError(busy, 409);
    return;
  }
  const bank = getJetPayClient();
  switch (action.action) {
    case "sendOtp": return sendOtp(payment, bank, action);
    case "resendOtp": return sendOtp(payment, bank);
    case "purchase": return purchase(payment, action.otp, bank);
    case "checkStatus": return checkStatus(payment, bank);
  }
}
