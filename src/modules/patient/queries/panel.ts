import { decodeSnapshot, usePanelAction, usePanelSnapshot } from "@/modules/panels/queries/panel-query";
import { panelKey } from "@/modules/panels/queries/key";
import type { PatientAction, PatientPanelData } from "../types";

const key = panelKey("patient");
const decode = (value: unknown) => decodeSnapshot<PatientPanelData>(value, ["referrals","messages","labs","loans","points"], "profile");

export const usePatientPanel = () => usePanelSnapshot(key, decode);
export const usePatientMutation = () => usePanelAction<PatientPanelData, PatientAction>(key, decode);
