import type { PanelActor } from "./session";
import type { PanelAction } from "../types/actions";
import { book, readMessage } from "@/modules/panels/services/mutations";
import { deleteVoice, voice } from "@/modules/doctor/services/mutations";
import { archiveVoice } from "@/modules/secretary/services/mutations";
import { decide, scheduleReferral } from "@/modules/reception/services/mutations";
import { share, payments, loanDecide } from "@/modules/accounting/services/mutations";
import { referral, loanApply, survey, reward, mobileStart, mobileConfirm } from "@/modules/patient/services/mutations";
import { staffRequest, lunch } from "@/modules/personnel/services/mutations";
import { publishLab } from "@/modules/labs/services/publisher";
import { hasActionPermission } from "@/modules/admin/services/permissions";
import { mutateAdmin } from "@/modules/admin/services/mutations";
import { need } from "./shared-workflow";
import { updateThread } from "./threads";

export async function mutatePanel(actor: PanelActor, action: PanelAction, file?: File) {
  need(await hasActionPermission(actor, action.action), "دسترسی مجاز نیست.", 403);
  switch (action.action) {
    case "book": return book(actor, action);
    case "readMessage": return readMessage(actor, action);
    case "replyThread":
    case "closeThread": return updateThread(actor, action);
    case "voice": return voice(actor, action, file);
    case "deleteVoice": return deleteVoice(actor, action);
    case "archiveVoice": return archiveVoice(actor, action);
    case "decide": return decide(actor, action);
    case "scheduleReferral": return scheduleReferral(actor, action);
    case "share": return share(actor, action);
    case "payments": return payments(actor, action);
    case "loanDecide": return loanDecide(actor, action);
    case "referral": return referral(actor, action, file);
    case "loanCheck":
    case "loanApply": return loanApply(actor, action);
    case "survey": return survey(actor, action);
    case "reward": return reward(actor, action);
    case "mobileStart": return mobileStart(actor, action);
    case "mobileConfirm": return mobileConfirm(actor, action);
    case "staffRequest": return staffRequest(actor, action);
    case "lunch": return lunch(actor, action);
    case "publishLab": return publishLab(actor, action, file);
    default: return mutateAdmin(actor, action, file);
  }
}
