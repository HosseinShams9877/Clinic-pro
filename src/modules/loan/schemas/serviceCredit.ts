import { z } from "zod";
import { amountSchema, creditIdSchema, otpSchema } from "./loanSchemas";

export const serviceCreditStatus = {
  inquiry: "INQUIRY",
  otpSending: "OTP_SENDING",
  otpRequested: "OTP_REQUESTED",
  purchaseRequested: "PURCHASE_REQUESTED",
  purchased: "PURCHASED",
  confirmRequested: "CONFIRM_REQUESTED",
  confirmed: "CONFIRMED",
  review: "REVIEW",
  failed: "FAILED",
  cancelled: "CANCELLED",
} as const;

const id = z.string().min(1).max(80);
const payment = { id };

export const serviceCreditAction = z.discriminatedUnion("action", [
  z.object({ action: z.literal("balance") }).strict(),
  z.object({
    action: z.literal("sendOtp"), ...payment,
    serviceName: z.string().trim().min(1).max(120),
    referralId: id.optional(),
    creditId: creditIdSchema,
    amount: amountSchema,
  }).strict(),
  z.object({ action: z.literal("resendOtp"), ...payment }).strict(),
  z.object({ action: z.literal("purchase"), ...payment, otp: otpSchema }).strict(),
  z.object({ action: z.literal("checkStatus"), ...payment }).strict(),
  z.object({ action: z.literal("cancel"), ...payment }).strict(),
]);
export type ServiceCreditAction = z.infer<typeof serviceCreditAction>;

export const creditOfferSchema = z.object({
  id: creditIdSchema,
  name: z.string(),
  balance: z.number().int().nonnegative().safe(),
});

const paymentSummarySchema = z.object({
  id,
  serviceName: z.string().nullable(),
  creditName: z.string().nullable(),
  amount: amountSchema.nullable(),
  referenceNumber: z.string().nullable(),
  referralCode: z.string().nullable(),
  updatedAt: z.string().datetime(),
  status: z.nativeEnum(serviceCreditStatus),
});
export type ServiceCreditSummary = z.infer<typeof paymentSummarySchema>;

export const patientServiceCreditSchema = z.object({
  active: paymentSummarySchema.extend({ offers: z.array(creditOfferSchema) }).nullable(),
  history: z.array(paymentSummarySchema),
});
