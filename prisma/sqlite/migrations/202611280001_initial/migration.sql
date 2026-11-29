-- CreateTable
CREATE TABLE "LoanRequest" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nationalCode" TEXT NOT NULL,
    "amount" BIGINT NOT NULL,
    "creditId" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "referenceNumber" TEXT,
    "transactionId" INTEGER,
    "mobile" TEXT,
    "firstName" TEXT,
    "lastName" TEXT,
    "creditName" TEXT,
    "creditBalance" BIGINT,
    "note" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Transaction" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "loanRequestId" TEXT NOT NULL,
    "bankTransactionId" INTEGER,
    "referenceNumber" TEXT,
    "step" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "amount" BIGINT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Transaction_loanRequestId_fkey" FOREIGN KEY ("loanRequestId") REFERENCES "LoanRequest" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "username" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true
);

-- CreateTable
CREATE TABLE "PanelSession" (
    "tokenHash" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "expiresAt" DATETIME NOT NULL,
    CONSTRAINT "PanelSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PanelLoginAttempt" (
    "key" TEXT NOT NULL PRIMARY KEY,
    "count" INTEGER NOT NULL,
    "expiresAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Doctor" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "specialty" TEXT NOT NULL,
    "sharePercentage" INTEGER NOT NULL,
    CONSTRAINT "Doctor_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Surgery" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "patientName" TEXT NOT NULL,
    "patientPhone" TEXT NOT NULL,
    "surgeryType" TEXT NOT NULL,
    "proposedDate" TEXT NOT NULL,
    "confirmedDate" TEXT,
    "confirmedTime" TEXT,
    "completedDate" TEXT,
    "status" TEXT NOT NULL,
    "rejectionReason" TEXT,
    "doctorId" TEXT NOT NULL,
    "createdBy" TEXT NOT NULL,
    "voiceId" TEXT,
    CONSTRAINT "Surgery_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "Doctor" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Surgery_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Surgery_voiceId_fkey" FOREIGN KEY ("voiceId") REFERENCES "VoiceMessage" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SurgeryShare" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "surgeryId" TEXT NOT NULL,
    "doctorId" TEXT NOT NULL,
    "amount" BIGINT NOT NULL,
    "status" TEXT NOT NULL,
    "paidAmount" BIGINT NOT NULL DEFAULT 0,
    "paidAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SurgeryShare_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "Doctor" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SurgeryShareItem" (
    "surgeryId" TEXT NOT NULL PRIMARY KEY,
    "shareId" TEXT NOT NULL,
    CONSTRAINT "SurgeryShareItem_surgeryId_fkey" FOREIGN KEY ("surgeryId") REFERENCES "Surgery" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "SurgeryShareItem_shareId_fkey" FOREIGN KEY ("shareId") REFERENCES "SurgeryShare" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Payment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "surgeryShareId" TEXT NOT NULL,
    "method" TEXT NOT NULL,
    "amount" BIGINT NOT NULL,
    "date" TEXT NOT NULL,
    "referenceNumber" TEXT,
    "status" TEXT NOT NULL DEFAULT 'paid',
    CONSTRAINT "Payment_surgeryShareId_fkey" FOREIGN KEY ("surgeryShareId") REFERENCES "SurgeryShare" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PanelFile" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "content" BLOB NOT NULL
);

-- CreateTable
CREATE TABLE "VoiceMessage" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "doctorId" TEXT NOT NULL,
    "secretaryId" TEXT,
    "filePath" TEXT NOT NULL,
    "description" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "archivedAt" DATETIME,
    CONSTRAINT "VoiceMessage_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "Doctor" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "VoiceMessage_secretaryId_fkey" FOREIGN KEY ("secretaryId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "VoiceMessage_filePath_fkey" FOREIGN KEY ("filePath") REFERENCES "PanelFile" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PatientProfile" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "nationalCode" TEXT NOT NULL,
    "mobile" TEXT NOT NULL,
    "fileCode" TEXT NOT NULL,
    "points" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "PatientProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PatientRequest" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "patientId" TEXT NOT NULL,
    "imagePath" TEXT NOT NULL,
    "description" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "trackingCode" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "appointmentDate" TEXT,
    "appointmentTime" TEXT,
    CONSTRAINT "PatientRequest_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "PatientProfile" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "PatientRequest_imagePath_fkey" FOREIGN KEY ("imagePath") REFERENCES "PanelFile" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PanelLoanCase" (
    "loanRequestId" TEXT NOT NULL PRIMARY KEY,
    "patientId" TEXT NOT NULL,
    "approvedAmount" BIGINT,
    "depositedAt" TEXT,
    "depositReference" TEXT,
    CONSTRAINT "PanelLoanCase_loanRequestId_fkey" FOREIGN KEY ("loanRequestId") REFERENCES "LoanRequest" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "PanelLoanCase_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "PatientProfile" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PatientMobileChallenge" (
    "patientId" TEXT NOT NULL PRIMARY KEY,
    "mobile" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "expiresAt" DATETIME NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "PatientMobileChallenge_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "PatientProfile" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "LabResult" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "patientId" TEXT NOT NULL,
    "testName" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "readyDate" TEXT,
    "status" TEXT NOT NULL,
    "filePath" TEXT,
    CONSTRAINT "LabResult_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "PatientProfile" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "LabResult_filePath_fkey" FOREIGN KEY ("filePath") REFERENCES "PanelFile" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Message" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "sender" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "action" TEXT,
    "actionId" TEXT,
    "readAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Message_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Survey" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "patientId" TEXT NOT NULL,
    "answers" JSONB NOT NULL,
    "submittedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Survey_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "PatientProfile" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PointTransaction" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "patientId" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "eventKey" TEXT NOT NULL,
    "rewardCode" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PointTransaction_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "PatientProfile" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PersonnelProfile" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "staffCode" TEXT NOT NULL,
    "nationalCode" TEXT NOT NULL,
    "mobile" TEXT NOT NULL,
    "position" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "employment" TEXT NOT NULL,
    "startDate" TEXT NOT NULL,
    CONSTRAINT "PersonnelProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Shift" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "personnelId" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "startTime" TEXT,
    "endTime" TEXT,
    CONSTRAINT "Shift_personnelId_fkey" FOREIGN KEY ("personnelId") REFERENCES "PersonnelProfile" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Payslip" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "personnelId" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "baseSalary" BIGINT NOT NULL,
    "overtime" BIGINT NOT NULL,
    "shiftBonus" BIGINT NOT NULL DEFAULT 0,
    "deductions" BIGINT NOT NULL,
    "netPay" BIGINT NOT NULL,
    "paymentDate" TEXT NOT NULL,
    "downloadUrl" TEXT,
    CONSTRAINT "Payslip_personnelId_fkey" FOREIGN KEY ("personnelId") REFERENCES "PersonnelProfile" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Payslip_downloadUrl_fkey" FOREIGN KEY ("downloadUrl") REFERENCES "PanelFile" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PersonnelRequest" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "personnelId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "dataJson" JSONB NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "adminResponse" TEXT,
    "trackingCode" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PersonnelRequest_personnelId_fkey" FOREIGN KEY ("personnelId") REFERENCES "PersonnelProfile" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PersonnelDocument" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "personnelId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "fileId" TEXT NOT NULL,
    CONSTRAINT "PersonnelDocument_personnelId_fkey" FOREIGN KEY ("personnelId") REFERENCES "PersonnelProfile" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "PersonnelDocument_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "PanelFile" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PersonnelCircular" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "fileId" TEXT,
    CONSTRAINT "PersonnelCircular_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "PanelFile" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "LunchChoice" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "personnelId" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "attendance" TEXT NOT NULL,
    "mealId" TEXT,
    CONSTRAINT "LunchChoice_personnelId_fkey" FOREIGN KEY ("personnelId") REFERENCES "PersonnelProfile" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "LoanRequest_nationalCode_idx" ON "LoanRequest"("nationalCode");

-- CreateIndex
CREATE INDEX "LoanRequest_requestId_idx" ON "LoanRequest"("requestId");

-- CreateIndex
CREATE INDEX "Transaction_loanRequestId_idx" ON "Transaction"("loanRequestId");

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- CreateIndex
CREATE INDEX "PanelSession_userId_idx" ON "PanelSession"("userId");

-- CreateIndex
CREATE INDEX "PanelSession_expiresAt_idx" ON "PanelSession"("expiresAt");

-- CreateIndex
CREATE INDEX "PanelLoginAttempt_expiresAt_idx" ON "PanelLoginAttempt"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "Doctor_userId_key" ON "Doctor"("userId");

-- CreateIndex
CREATE INDEX "Surgery_doctorId_status_idx" ON "Surgery"("doctorId", "status");

-- CreateIndex
CREATE INDEX "Surgery_createdBy_idx" ON "Surgery"("createdBy");

-- CreateIndex
CREATE INDEX "Surgery_voiceId_idx" ON "Surgery"("voiceId");

-- CreateIndex
CREATE UNIQUE INDEX "SurgeryShare_surgeryId_key" ON "SurgeryShare"("surgeryId");

-- CreateIndex
CREATE INDEX "SurgeryShare_doctorId_status_idx" ON "SurgeryShare"("doctorId", "status");

-- CreateIndex
CREATE INDEX "SurgeryShareItem_shareId_idx" ON "SurgeryShareItem"("shareId");

-- CreateIndex
CREATE INDEX "Payment_surgeryShareId_date_idx" ON "Payment"("surgeryShareId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "VoiceMessage_filePath_key" ON "VoiceMessage"("filePath");

-- CreateIndex
CREATE INDEX "VoiceMessage_doctorId_status_idx" ON "VoiceMessage"("doctorId", "status");

-- CreateIndex
CREATE INDEX "VoiceMessage_secretaryId_idx" ON "VoiceMessage"("secretaryId");

-- CreateIndex
CREATE UNIQUE INDEX "PatientProfile_userId_key" ON "PatientProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "PatientProfile_nationalCode_key" ON "PatientProfile"("nationalCode");

-- CreateIndex
CREATE UNIQUE INDEX "PatientProfile_fileCode_key" ON "PatientProfile"("fileCode");

-- CreateIndex
CREATE UNIQUE INDEX "PatientRequest_imagePath_key" ON "PatientRequest"("imagePath");

-- CreateIndex
CREATE UNIQUE INDEX "PatientRequest_trackingCode_key" ON "PatientRequest"("trackingCode");

-- CreateIndex
CREATE INDEX "PatientRequest_patientId_createdAt_idx" ON "PatientRequest"("patientId", "createdAt");

-- CreateIndex
CREATE INDEX "PatientRequest_status_idx" ON "PatientRequest"("status");

-- CreateIndex
CREATE UNIQUE INDEX "PanelLoanCase_patientId_key" ON "PanelLoanCase"("patientId");

-- CreateIndex
CREATE UNIQUE INDEX "LabResult_filePath_key" ON "LabResult"("filePath");

-- CreateIndex
CREATE INDEX "LabResult_patientId_date_idx" ON "LabResult"("patientId", "date");

-- CreateIndex
CREATE INDEX "Message_userId_createdAt_idx" ON "Message"("userId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Survey_patientId_key" ON "Survey"("patientId");

-- CreateIndex
CREATE INDEX "PointTransaction_patientId_createdAt_idx" ON "PointTransaction"("patientId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "PointTransaction_patientId_eventKey_key" ON "PointTransaction"("patientId", "eventKey");

-- CreateIndex
CREATE UNIQUE INDEX "PersonnelProfile_userId_key" ON "PersonnelProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "PersonnelProfile_staffCode_key" ON "PersonnelProfile"("staffCode");

-- CreateIndex
CREATE UNIQUE INDEX "Shift_personnelId_date_key" ON "Shift"("personnelId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "Payslip_downloadUrl_key" ON "Payslip"("downloadUrl");

-- CreateIndex
CREATE UNIQUE INDEX "Payslip_personnelId_year_month_key" ON "Payslip"("personnelId", "year", "month");

-- CreateIndex
CREATE UNIQUE INDEX "PersonnelRequest_trackingCode_key" ON "PersonnelRequest"("trackingCode");

-- CreateIndex
CREATE INDEX "PersonnelRequest_personnelId_createdAt_idx" ON "PersonnelRequest"("personnelId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "PersonnelDocument_fileId_key" ON "PersonnelDocument"("fileId");

-- CreateIndex
CREATE INDEX "PersonnelDocument_personnelId_idx" ON "PersonnelDocument"("personnelId");

-- CreateIndex
CREATE UNIQUE INDEX "PersonnelCircular_number_key" ON "PersonnelCircular"("number");

-- CreateIndex
CREATE UNIQUE INDEX "PersonnelCircular_fileId_key" ON "PersonnelCircular"("fileId");

-- CreateIndex
CREATE UNIQUE INDEX "LunchChoice_personnelId_date_key" ON "LunchChoice"("personnelId", "date");

