import type { Prisma } from "@prisma/client";

export function secretaryDoctorScope(secretaryId: string): Prisma.DoctorWhereInput {
  return { user: { enabled: true }, secretaries: { some: { secretaryId } } };
}

export function secretaryVoiceScope(secretaryId: string): Prisma.VoiceMessageWhereInput {
  return {
    deletedAt: null,
    doctor: secretaryDoctorScope(secretaryId),
    OR: [{ secretaryId }, { secretaryId: null }],
  };
}
