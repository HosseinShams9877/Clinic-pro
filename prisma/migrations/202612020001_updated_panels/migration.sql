ALTER TABLE "SurgeryShare" ADD COLUMN "dueDate" TEXT;
ALTER TABLE "Payment" ADD COLUMN "scheduledFor" TEXT;
ALTER TABLE "PanelLoanCase" ADD COLUMN "depositedAmount" BIGINT;
ALTER TABLE "PanelLoanCase" ADD COLUMN "depositRecord" TEXT;
ALTER TABLE "LabResult" ADD COLUMN "publishedById" TEXT;
CREATE INDEX "LabResult_publishedById_readyDate_idx" ON "LabResult" ("publishedById", "readyDate");
CREATE TABLE "PanelAdminRecord" (
  "key" TEXT NOT NULL PRIMARY KEY,
  "data" JSONB NOT NULL,
  "version" INTEGER NOT NULL DEFAULT 1,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
