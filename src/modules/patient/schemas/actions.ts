import { z } from "zod";
import { optText, nationalId, mobile } from "@/core/api/fields";
import { toAsciiDigits } from "@/core/i18n/digits";

const surveyAnswer = z.enum(["1", "2", "3", "4", "5", "unused"]);
export const referralAction = z.object({ action: z.literal("referral"), description: optText(400) });

export const loanCheckAction = z.object({ action: z.literal("loanCheck"), nationalId });

export const loanApplyAction = z.object({ action: z.literal("loanApply"), nationalId });

export const surveyAction = z.object({ action: z.literal("survey"), answers: z.object({
    booking: surveyAnswer, reception: surveyAnswer, doctor: surveyAnswer, nursing: surveyAnswer,
    cleanliness: surveyAnswer, lab: surveyAnswer, payment: surveyAnswer, discharge: surveyAnswer,
  }), comment: optText(400) });

export const rewardAction = z.object({ action: z.literal("reward"), id: z.enum(["join", "visit", "lab", "dressing", "checkup", "consult"]) });

export const mobileStartAction = z.object({ action: z.literal("mobileStart"), mobile });

export const mobileConfirmAction = z.object({ action: z.literal("mobileConfirm"), code: z.string().transform(toAsciiDigits).pipe(z.string().regex(/^\d{6}$/)) });
