import { decodeSnapshot, usePanelAction, usePanelSnapshot } from "@/modules/panels/queries/panel-query";
import { panelKey } from "@/modules/panels/queries/key";
import type { AccountingAction, AccountingPanelData } from "../types";

const key = panelKey("accounting");
const decode = (value: unknown) => decodeSnapshot<AccountingPanelData>(value, ["surgeries","shares","loans","creditPayments"]);

export const useAccountingPanel = () => usePanelSnapshot(key, decode);
export const useAccountingMutation = () => usePanelAction<AccountingPanelData, AccountingAction>(key, decode);
