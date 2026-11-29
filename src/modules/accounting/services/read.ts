import { getSurgeries, getShares, getLoans } from "@/modules/panels/services/clinical-records";

export async function readAccounting() {
  const [surgeries, shares, loans] = await Promise.all([
    getSurgeries({ status: "completed" }),
    getShares({}),
    getLoans(),
  ]);
  return { surgeries, voices: [], shares, doctors: [], referrals: [], loans };
}
