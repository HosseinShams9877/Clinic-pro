import { decodeSnapshot, usePanelAction, usePanelSnapshot } from "@/modules/panels/queries/panel-query";
import { panelKey } from "@/modules/panels/queries/key";
import type { ReceptionAction, ReceptionPanelData } from "../types";

const key = panelKey("reception");
const decode = (value: unknown) => decodeSnapshot<ReceptionPanelData>(value, ["surgeries","doctors","referrals","creditPayments"]);

export const useReceptionPanel = () => usePanelSnapshot(key, decode);
export const useReceptionMutation = () => usePanelAction<ReceptionPanelData, ReceptionAction>(key, decode);
