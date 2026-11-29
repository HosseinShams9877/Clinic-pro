import { decodeSnapshot, usePanelAction, usePanelSnapshot } from "@/modules/panels/queries/panel-query";
import { panelKey } from "@/modules/panels/queries/key";
import type { DoctorAction, DoctorPanelData } from "../types";

const key = panelKey("doctor");
const decode = (value: unknown) => decodeSnapshot<DoctorPanelData>(value, ["surgeries","voices","shares"]);

export const useDoctorPanel = () => usePanelSnapshot(key, decode);
export const useDoctorMutation = () => usePanelAction<DoctorPanelData, DoctorAction>(key, decode);
