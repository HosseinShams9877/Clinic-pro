import { dateShort } from "@/core/i18n/civil-date";
import type { ShareRecord } from "@/modules/panels/types/records";

export function sharePeriod(share: ShareRecord) {
  const first = share.cases[0]?.date ?? share.date;
  const last = share.cases.at(-1)?.date ?? first;
  return {
    label: first === last ? "جمع یک روز" : "جمع چند روز",
    dates: first === last ? dateShort(first) : dateShort(first) + " تا " + dateShort(last),
  };
}

export function lastPaidDate(payments: ShareRecord["payments"]) {
  return payments.reduce((latest, row) => row.status === "paid" && row.date > latest ? row.date : latest, "");
}

export const voiceCode = (id: string) => id.length > 12 ? "V-" + id.slice(0, 8) : id;
