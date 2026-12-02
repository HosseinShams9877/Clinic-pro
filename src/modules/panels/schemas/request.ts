import { z } from "zod";
import { bookAction, readMessageAction } from "@/modules/panels/schemas/actions";
import { deleteVoiceAction, voiceAction } from "@/modules/doctor/services/mutations";
import { archiveVoiceAction } from "@/modules/secretary/services/mutations";
import { decideAction, scheduleReferralAction } from "@/modules/reception/services/mutations";
import { shareAction, paymentsAction, loanDecideAction } from "@/modules/accounting/services/mutations";
import { referralAction, loanCheckAction, loanApplyAction, surveyAction, rewardAction, mobileStartAction, mobileConfirmAction } from "@/modules/patient/services/mutations";
import { staffRequestAction, lunchAction } from "@/modules/personnel/services/mutations";
import { publishLabAction } from "@/modules/labs/services/publisher";
import { adminActions } from "@/modules/admin/services/mutations";
import { closeThreadAction, replyThreadAction } from "./threads";

export const panelAction = z.discriminatedUnion("action", [
  bookAction, readMessageAction,
  voiceAction, deleteVoiceAction,
  archiveVoiceAction,
  decideAction, scheduleReferralAction,
  shareAction, paymentsAction, loanDecideAction,
  referralAction, loanCheckAction, loanApplyAction, surveyAction, rewardAction, mobileStartAction, mobileConfirmAction,
  staffRequestAction, lunchAction,
  publishLabAction, closeThreadAction, replyThreadAction, ...adminActions,
]);
