CREATE TABLE "SecretaryDoctor" (
    "secretaryId" TEXT NOT NULL REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "doctorId" TEXT NOT NULL REFERENCES "Doctor" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    PRIMARY KEY ("secretaryId", "doctorId")
);
CREATE INDEX "SecretaryDoctor_doctorId_idx" ON "SecretaryDoctor" ("doctorId");

CREATE TABLE "DoctorSurgeryType" (
    "doctorId" TEXT NOT NULL REFERENCES "Doctor" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "name" TEXT NOT NULL,
    PRIMARY KEY ("doctorId", "name")
);
ALTER TABLE "VoiceMessage" ADD COLUMN "deletedAt" TIMESTAMP(3);

INSERT INTO "SecretaryDoctor" ("secretaryId", "doctorId")
SELECT "VoiceMessage"."secretaryId", "VoiceMessage"."doctorId"
FROM "VoiceMessage" JOIN "User" ON "User"."id" = "VoiceMessage"."secretaryId"
WHERE "User"."role" = 'secretary'
UNION
SELECT "Surgery"."createdBy", "Surgery"."doctorId"
FROM "Surgery" JOIN "User" ON "User"."id" = "Surgery"."createdBy"
WHERE "User"."role" = 'secretary';

INSERT INTO "SecretaryDoctor" ("secretaryId", "doctorId")
SELECT secretary."id", doctor."id"
FROM "User" secretary CROSS JOIN "Doctor" doctor
JOIN "User" doctor_user ON doctor_user."id" = doctor."userId" AND doctor_user."enabled" = TRUE
WHERE secretary."role" = 'secretary' AND secretary."enabled" = TRUE
AND (SELECT COUNT(*) FROM "Doctor" d JOIN "User" u ON u."id" = d."userId" WHERE u."enabled" = TRUE) = 1
AND NOT EXISTS (SELECT 1 FROM "SecretaryDoctor" assignment WHERE assignment."secretaryId" = secretary."id");

INSERT INTO "DoctorSurgeryType" ("doctorId", "name")
SELECT DISTINCT "doctorId", TRIM("surgeryType") FROM "Surgery"
WHERE "status" = 'completed' AND TRIM("surgeryType") <> '';
