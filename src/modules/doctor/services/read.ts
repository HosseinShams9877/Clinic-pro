import type { PanelActor } from "@/modules/panels/services/session";
import { getSurgeries, getVoices, getShares } from "@/modules/panels/services/clinical-records";

export async function readDoctor(actor: PanelActor) {
  const [surgeries, voices, shares] = await Promise.all([
    getSurgeries({ doctorId: actor.doctorId! }),
    getVoices({ doctorId: actor.doctorId! }),
    getShares({ doctorId: actor.doctorId! }),
  ]);
  return { surgeries, voices, shares, doctors: [], referrals: [], loans: [] };
}
