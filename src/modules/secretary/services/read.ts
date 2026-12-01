import type { PanelActor } from "@/modules/panels/services/session";
import { getSurgeries, getVoices, getDoctors } from "@/modules/panels/services/clinical-records";
import { secretaryDoctorScope, secretaryVoiceScope } from "@/modules/panels/services/booking-access";

export async function readSecretary(actor: PanelActor) {
  const [surgeries, voices, doctors] = await Promise.all([
    getSurgeries({ createdBy: actor.id }),
    getVoices(secretaryVoiceScope(actor.id)),
    getDoctors(secretaryDoctorScope(actor.id)),
  ]);
  return { surgeries, voices, shares: [], doctors, referrals: [], loans: [] };
}
