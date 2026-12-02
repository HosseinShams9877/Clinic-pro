import { getSurgeries, getDoctors, getReferrals } from "@/modules/panels/services/clinical-records";
import { readLabPublisher } from "@/modules/labs/services/publisher";
import type { PanelActor } from "@/modules/panels/services/session";

export async function readReception(actor: PanelActor) {
  const [surgeries, doctors, referrals, labs] = await Promise.all([
    getSurgeries({}),
    getDoctors(),
    getReferrals(),
    readLabPublisher(actor),
  ]);
  return { surgeries, voices: [], shares: [], doctors, referrals, loans: [], labs };
}
