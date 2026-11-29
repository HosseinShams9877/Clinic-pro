import { describe, expect, it } from "vitest";
import type { ShareRecord } from "@/modules/panels/types/records";
import { paidHistory } from "./ledger";

const share: ShareRecord = {
  id: "share", doctor: "fixture", total: 100, paid: 60, mode: "total", date: "2026-11-01",
  cases: [],
  payments: [
    { id: "first", date: "2026-11-02", amount: 20, status: "paid", method: "نقد", reference: "" },
    { id: "planned", date: "2026-11-06", amount: 40, status: "planned", method: "چک", reference: "1" },
    { id: "last", date: "2026-11-04", amount: 40, status: "paid", method: "حواله", reference: "2" },
  ],
};

describe("paidHistory", () => {
  it("sorts actual payments newest first and excludes planned checks", () => {
    expect(paidHistory([share], { from: "", to: "" }).map(({ payment }) => payment.id)).toEqual(["last", "first"]);
  });

  it("filters actual payments by inclusive payment date, independent of the surgery period", () => {
    expect(paidHistory([share], { from: "2026-11-04", to: "2026-11-04" }).map(({ payment }) => payment.id))
      .toEqual(["last"]);
    expect(paidHistory([share], { from: "2026-11-05", to: "" })).toEqual([]);
  });
});
