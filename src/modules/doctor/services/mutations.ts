import { panelDb as db } from "@/modules/panels/services/db";
import type { PanelActor } from "@/modules/panels/services/session";
import type { DoctorActionFor } from "../types";
import { allow, upload } from "@/modules/panels/services/shared-workflow";

export { voiceAction } from "../schemas/actions";

export async function voice(actor: PanelActor, action: DoctorActionFor<"voice">, file?: File) {
  allow(actor, "doctor");
  await db.voiceMessage.create({ data: {
    doctor: { connect: { id: actor.doctorId } }, description: action.description,
    file: { create: await upload(file, true) },
  } });
  return;
}
