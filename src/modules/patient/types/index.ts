import type { readPatient } from "../services/read";
import type { z } from "zod";
import type {
  referralAction,
  loanCheckAction,
  loanApplyAction,
  surveyAction,
  rewardAction,
  mobileStartAction,
  mobileConfirmAction,
} from "../schemas/actions";
import type { ReadMessageAction } from "@/modules/panels/types/actions";
import type { ReplyThreadAction } from "@/modules/panels/types/threads";

export type PatientPanelData = Awaited<ReturnType<typeof readPatient>>;
export type PatientAction =
  z.infer<
    typeof referralAction
    | typeof loanCheckAction
    | typeof loanApplyAction
    | typeof surveyAction
    | typeof rewardAction
    | typeof mobileStartAction
    | typeof mobileConfirmAction
  > | ReadMessageAction | ReplyThreadAction;
export type PatientActionFor<T extends PatientAction["action"]> = Extract<PatientAction, { action: T }>;
