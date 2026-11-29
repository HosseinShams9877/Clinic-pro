import type { PanelActor } from "@/modules/panels/services/session";
import { getSurgeries, getVoices, getDoctors } from "@/modules/panels/services/clinical-records";

export async function readSecretary(actor: PanelActor) {
  const [surgeries, voices, doctors] = await Promise.all([
    getSurgeries({ createdBy: actor.id }),
    getVoices({ OR: [{ secretaryId: null }, { secretaryId: actor.id }] }),
    getDoctors(),
  ]);
  return { surgeries, voices, shares: [], doctors, referrals: [], loans: [] };
}
