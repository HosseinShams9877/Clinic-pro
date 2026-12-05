CREATE TABLE "ServiceCreditPayment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "patientId" TEXT NOT NULL,
    "activePatientId" TEXT,
    "patientRequestId" TEXT,
    "bankRequestId" TEXT NOT NULL,
    "referenceNumber" TEXT,
    "status" TEXT NOT NULL,
    "credits" JSONB,
    "creditId" TEXT,
    "creditName" TEXT,
    "serviceName" TEXT,
    "amount" BIGINT,
    "otpRequestedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ServiceCreditPayment_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "PatientProfile" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ServiceCreditPayment_patientRequestId_fkey" FOREIGN KEY ("patientRequestId") REFERENCES "PatientRequest" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "ServiceCreditPayment_activePatientId_key" ON "ServiceCreditPayment"("activePatientId");
CREATE UNIQUE INDEX "ServiceCreditPayment_bankRequestId_key" ON "ServiceCreditPayment"("bankRequestId");
CREATE UNIQUE INDEX "ServiceCreditPayment_referenceNumber_key" ON "ServiceCreditPayment"("referenceNumber");
CREATE INDEX "ServiceCreditPayment_patientId_status_idx" ON "ServiceCreditPayment"("patientId", "status");
CREATE INDEX "ServiceCreditPayment_status_updatedAt_idx" ON "ServiceCreditPayment"("status", "updatedAt");
