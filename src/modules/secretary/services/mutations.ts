import { panelDb as db } from "@/modules/panels/services/db";
import type { PanelActor } from "@/modules/panels/services/session";
import type { SecretaryActionFor } from "../types";
import { allow, need } from "@/modules/panels/services/shared-workflow";
import { secretaryVoiceScope } from "@/modules/panels/services/booking-access";

export { archiveVoiceAction } from "../schemas/actions";

export async function archiveVoice(actor: PanelActor, action: SecretaryActionFor<"archiveVoice">) {
  allow(actor, "secretary");
  const changed = await db.voiceMessage.updateMany({
    where: { id: action.id, status: action.archive ? "pending" : "archived",
      ...secretaryVoiceScope(actor.id),
      ...(action.archive ? { surgeries: { some: {} } } : {}),
    },
    data: { status: action.archive ? "archived" : "pending", archivedAt: action.archive ? new Date() : null, secretaryId: actor.id },
  });
  need(changed.count, "ابتدا نوبت جراحی متصل را ثبت کنید.", 409);
  return;
}
