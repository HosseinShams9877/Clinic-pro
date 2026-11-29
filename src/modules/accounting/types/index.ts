import type { readAccounting } from "../services/read";
import type { z } from "zod";
import type {
  shareAction,
  paymentsAction,
  loanDecideAction,
} from "../schemas/actions";

export type AccountingPanelData = Awaited<ReturnType<typeof readAccounting>>;
export type AccountingAction =
  z.infer<
    typeof shareAction
    | typeof paymentsAction
    | typeof loanDecideAction
  >;
export type AccountingActionFor<T extends AccountingAction["action"]> = Extract<AccountingAction, { action: T }>;
