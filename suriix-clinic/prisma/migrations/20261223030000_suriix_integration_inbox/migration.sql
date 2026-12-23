-- CreateEnum
CREATE TYPE "IntegrationEventStatus" AS ENUM ('PENDING', 'PROCESSING', 'PROCESSED', 'FAILED');

-- AlterTable
ALTER TABLE "Clinic" ADD COLUMN "externalCustomerId" TEXT;

-- AlterTable
ALTER TABLE "Subscription" ADD COLUMN "externalSubscriptionId" TEXT;

-- CreateTable
CREATE TABLE "IntegrationInboxEvent" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'suriix_hub',
    "processingStatus" "IntegrationEventStatus" NOT NULL DEFAULT 'PENDING',
    "payload" JSONB,
    "result" JSONB,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processedAt" TIMESTAMP(3),
    "errorMessage" TEXT,

    CONSTRAINT "IntegrationInboxEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Clinic_externalCustomerId_key" ON "Clinic"("externalCustomerId");

-- CreateIndex
CREATE UNIQUE INDEX "Subscription_externalSubscriptionId_key" ON "Subscription"("externalSubscriptionId");

-- CreateIndex
CREATE UNIQUE INDEX "IntegrationInboxEvent_eventId_key" ON "IntegrationInboxEvent"("eventId");

-- CreateIndex
CREATE INDEX "IntegrationInboxEvent_eventType_processingStatus_idx" ON "IntegrationInboxEvent"("eventType", "processingStatus");

-- CreateIndex
CREATE INDEX "IntegrationInboxEvent_receivedAt_idx" ON "IntegrationInboxEvent"("receivedAt");
