import { getSurgeries, getShares, getLoans } from "@/modules/panels/services/clinical-records";
import { getClinicServiceCreditPayments } from "@/modules/loan/services/serviceCreditViews";

export async function readAccounting() {
  const [surgeries, shares, loans, creditPayments] = await Promise.all([
    getSurgeries({ status: "completed" }),
    getShares({}),
    getLoans(),
    getClinicServiceCreditPayments(true),
  ]);
  return { surgeries, voices: [], shares, doctors: [], referrals: [], loans, creditPayments };
}
