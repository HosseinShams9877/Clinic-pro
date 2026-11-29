import { getSurgeries, getDoctors, getReferrals } from "@/modules/panels/services/clinical-records";

export async function readReception() {
  const [surgeries, doctors, referrals] = await Promise.all([
    getSurgeries({}),
    getDoctors(),
    getReferrals(),
  ]);
  return { surgeries, voices: [], shares: [], doctors, referrals, loans: [] };
}
