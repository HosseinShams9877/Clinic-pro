import { decodeSnapshot, usePanelAction, usePanelSnapshot } from "@/modules/panels/queries/panel-query";
import { panelKey } from "@/modules/panels/queries/key";
import type { PersonnelAction, PersonnelPanelData } from "../types";

const key = panelKey("personnel");
const decode = (value: unknown) => decodeSnapshot<PersonnelPanelData>(value, ["shifts","payslips","requests","messages","documents","circulars"], "profile");

export const usePersonnelPanel = () => usePanelSnapshot(key, decode);
export const usePersonnelMutation = () => usePanelAction<PersonnelPanelData, PersonnelAction>(key, decode);
