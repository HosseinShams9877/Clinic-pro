import { tehranDay } from "@/core/i18n/civil-date";
import { normalizedSearch } from "@/core/i18n/numbers";
import type { SurgeryRecord, VoiceRecord } from "@/modules/panels/types/records";

const atOrAfter = (value: string, from: string) => !from || value >= from;
const atOrBefore = (value: string, to: string) => !to || value <= to;

export function matchVoice(voice: VoiceRecord, linked: SurgeryRecord[], filters: {
  doctor: string; search: string; sentFrom: string; sentTo: string; archivedFrom: string; archivedTo: string;
}) {
  const sent = tehranDay(new Date(voice.at));
  const archived = voice.resolved ? tehranDay(new Date(voice.resolved)) : "";
  return (!filters.doctor || voice.doctor === filters.doctor) &&
    normalizedSearch([voice.id, voice.code, ...linked.flatMap((row) => [row.name, row.code])].join(" ")).includes(normalizedSearch(filters.search)) &&
    atOrAfter(sent, filters.sentFrom) && atOrBefore(sent, filters.sentTo) &&
    atOrAfter(archived, filters.archivedFrom) && atOrBefore(archived, filters.archivedTo);
}
