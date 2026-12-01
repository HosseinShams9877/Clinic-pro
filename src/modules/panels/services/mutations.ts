import { panelDb as db } from "@/modules/panels/services/db";
import type { PanelActor } from "@/modules/panels/services/session";
import type { ActionFor } from "@/modules/panels/types/actions";
import { allow, need } from "@/modules/panels/services/shared-workflow";
import { secretaryDoctorScope, secretaryVoiceScope } from "./booking-access";

export async function book(actor: PanelActor, action: ActionFor<"book">) {
  allow(actor, "doctor", "secretary", "reception");
  if (action.voiceId) allow(actor, "secretary");
  const direct = actor.role === "reception";
  await db.$transaction(async (tx) => {
    const voice = action.voiceId ? need(await tx.voiceMessage.findFirst({
      where: { id: action.voiceId, status: "pending", ...secretaryVoiceScope(actor.id) },
      select: { id: true, doctorId: true },
    }), "ویس در دسترس نیست.", 404) : null;
    const doctorId = need(actor.role === "doctor" ? actor.doctorId : voice?.doctorId ?? action.doctorId, "پزشک را انتخاب کنید.");
    const doctor = need(await tx.doctor.findFirst({
      where: { id: doctorId, ...(actor.role === "secretary" ? secretaryDoctorScope(actor.id) : { user: { enabled: true } }) },
      select: { surgeryTypes: { where: { name: action.type }, select: { name: true } } },
    }), "پزشک در دسترس نیست.", 404);
    if (direct) need(doctor.surgeryTypes.length, "نوع جراحی را از فهرست این پزشک انتخاب کنید.");
    if (voice) {
      const acquired = await tx.voiceMessage.updateMany({
        where: { id: voice.id, status: "pending", ...secretaryVoiceScope(actor.id) },
        data: { secretaryId: actor.id },
      });
      need(acquired.count, "ویس در دسترس نیست.", 409);
      const duplicate = await tx.surgery.count({ where: { voiceId: voice.id,
        patientPhone: action.phone, proposedDate: action.date, surgeryType: action.type } });
      need(!duplicate, "این نوبت قبلاً برای همین ویس ثبت شده است.", 409);
    }
    await tx.surgery.create({ data: {
      doctorId, createdBy: actor.id, voiceId: voice?.id, patientName: action.name, patientPhone: action.phone,
      surgeryType: action.type, proposedDate: action.date, status: direct ? "confirmed" : "waiting",
      confirmedDate: direct ? action.date : null, confirmedTime: direct ? action.time || null : null,
    } });
  });
  return;
}

export async function readMessage(actor: PanelActor, action: ActionFor<"readMessage">) {
  allow(actor, "patient", "personnel");
  await db.message.updateMany({ where: { id: action.id, userId: actor.id, readAt: null }, data: { readAt: new Date() } });
  return;
}
