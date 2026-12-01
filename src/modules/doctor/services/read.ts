import type { PanelActor } from "@/modules/panels/services/session";
import { getDoctors, getSurgeries, getVoices, getShares } from "@/modules/panels/services/clinical-records";

export async function readDoctor(actor: PanelActor) {
  const [surgeries, voices, shares, doctors] = await Promise.all([
    getSurgeries({ doctorId: actor.doctorId! }),
    getVoices({ doctorId: actor.doctorId! }),
    getShares({ doctorId: actor.doctorId! }),
    getDoctors({ id: actor.doctorId! }),
  ]);
  return { surgeries, voices, shares, doctors, referrals: [], loans: [] };
}
