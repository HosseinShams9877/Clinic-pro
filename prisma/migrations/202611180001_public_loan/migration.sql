-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "LoanRequest" (
    "id" TEXT NOT NULL,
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
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LoanRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Transaction" (
    "id" TEXT NOT NULL,
    "loanRequestId" TEXT NOT NULL,
    "bankTransactionId" INTEGER,
    "referenceNumber" TEXT,
    "step" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "amount" BIGINT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Transaction_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "LoanRequest_nationalCode_idx" ON "LoanRequest"("nationalCode");

-- CreateIndex
CREATE INDEX "LoanRequest_requestId_idx" ON "LoanRequest"("requestId");

-- CreateIndex
CREATE INDEX "Transaction_loanRequestId_idx" ON "Transaction"("loanRequestId");

-- AddForeignKey
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_loanRequestId_fkey" FOREIGN KEY ("loanRequestId") REFERENCES "LoanRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

