import { panelDb as db } from "@/modules/panels/services/db";
import type { PanelActor } from "@/modules/panels/services/session";
import type { DoctorActionFor } from "../types";
import { allow, need, upload } from "@/modules/panels/services/shared-workflow";

export { deleteVoiceAction, voiceAction } from "../schemas/actions";

export async function voice(actor: PanelActor, action: DoctorActionFor<"voice">, file?: File) {
  allow(actor, "doctor");
  await db.voiceMessage.create({ data: {
    doctor: { connect: { id: actor.doctorId } }, description: action.description,
    file: { create: await upload(file, true) },
  } });
  return;
}

export async function deleteVoice(actor: PanelActor, action: DoctorActionFor<"deleteVoice">) {
  allow(actor, "doctor");
  const doctorId = need(actor.doctorId, "پزشک در دسترس نیست.", 403);
  const scope = { id: action.id, doctorId, deletedAt: null };
  const changed = await db.voiceMessage.updateMany({
    where: { ...scope, OR: [{ status: "archived" }, { status: "pending", secretaryId: null, surgeries: { none: {} } }] },
    data: { deletedAt: new Date() },
  });
  if (!changed.count) {
    need(await db.voiceMessage.findFirst({ where: scope, select: { id: true } }), "ویس در دسترس نیست.", 404);
    need(false, "ابتدا رسیدگی به نوبت‌های متصل را به پایان برسانید.", 409);
  }
}
