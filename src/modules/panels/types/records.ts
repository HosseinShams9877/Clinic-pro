import type { getDoctors, getLoans, getReferrals, getShares, getSurgeries, getVoices } from "../services/clinical-records";
import type { getMessages } from "../services/views";

export type SurgeryRecord = Awaited<ReturnType<typeof getSurgeries>>[number];
export type DoctorOption = Awaited<ReturnType<typeof getDoctors>>[number];
export type VoiceRecord = Awaited<ReturnType<typeof getVoices>>[number];
export type ShareRecord = Awaited<ReturnType<typeof getShares>>[number];
export type ReferralRecord = Awaited<ReturnType<typeof getReferrals>>[number];
export type LoanRecord = Omit<Awaited<ReturnType<typeof getLoans>>[number], "nationalId"> & { nationalId?: string };
export type PanelMessage = Awaited<ReturnType<typeof getMessages>>[number];
