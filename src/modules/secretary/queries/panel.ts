import { decodeSnapshot, usePanelAction, usePanelSnapshot } from "@/modules/panels/queries/panel-query";
import { panelKey } from "@/modules/panels/queries/key";
import type { SecretaryAction, SecretaryPanelData } from "../types";

const key = panelKey("secretary");
const decode = (value: unknown) => decodeSnapshot<SecretaryPanelData>(value, ["surgeries","voices","doctors"]);

export const useSecretaryPanel = () => usePanelSnapshot(key, decode);
export const useSecretaryMutation = () => usePanelAction<SecretaryPanelData, SecretaryAction>(key, decode);
