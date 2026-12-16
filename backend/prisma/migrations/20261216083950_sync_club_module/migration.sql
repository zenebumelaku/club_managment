/*
  Warnings:

  - Added the required column `updatedAt` to the `ClubOfficer` table without a default value. This is not possible if the table is not empty.

*/
-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "ReportStatus" ADD VALUE 'PendingReview';
ALTER TYPE "ReportStatus" ADD VALUE 'Reviewed';

-- DropForeignKey
ALTER TABLE "ClubOfficer" DROP CONSTRAINT "ClubOfficer_userId_fkey";

-- DropForeignKey
ALTER TABLE "ClubReport" DROP CONSTRAINT "ClubReport_submittedById_fkey";

-- DropIndex
DROP INDEX "ClubReport_clubId_idx";

-- DropIndex
DROP INDEX "ClubReport_status_idx";

-- AlterTable
ALTER TABLE "Club" ADD COLUMN     "charteredAt" TIMESTAMPTZ(3),
ADD COLUMN     "constitutionUrl" TEXT,
ADD COLUMN     "createdById" UUID,
ADD COLUMN     "phone" TEXT,
ADD COLUMN     "statusReason" TEXT,
ALTER COLUMN "charteredYear" DROP NOT NULL;

-- AlterTable
ALTER TABLE "ClubOfficer" ADD COLUMN     "endedAt" TIMESTAMPTZ(3),
ADD COLUMN     "position" TEXT,
ADD COLUMN     "startedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "updatedAt" TIMESTAMPTZ(3) NOT NULL,
ALTER COLUMN "role" DROP NOT NULL;

-- AlterTable
ALTER TABLE "ClubReport" ADD COLUMN     "fileUrl" TEXT,
ALTER COLUMN "fileName" DROP NOT NULL;

-- AlterTable
ALTER TABLE "RegistrarSyncRecord" ALTER COLUMN "matchedUserId" SET DATA TYPE TEXT;

-- CreateTable
CREATE TABLE "CharterRequest" (
    "id" UUID NOT NULL,
    "clubName" TEXT NOT NULL,
    "category" "ClubCategory" NOT NULL,
    "campus" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "foundingMembers" INTEGER NOT NULL,
    "submittedById" UUID NOT NULL,
    "status" "RequestStatus" NOT NULL DEFAULT 'Pending',
    "reviewedById" UUID,
    "reviewedAt" TIMESTAMPTZ(3),
    "decisionNote" TEXT,
    "createdClubId" UUID,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "CharterRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RenewalRequest" (
    "id" UUID NOT NULL,
    "clubId" UUID NOT NULL,
    "academicYearId" UUID NOT NULL,
    "note" TEXT,
    "status" "RequestStatus" NOT NULL DEFAULT 'Pending',
    "submittedById" UUID NOT NULL,
    "reviewedById" UUID,
    "reviewedAt" TIMESTAMPTZ(3),
    "decisionNote" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "RenewalRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CharterRequest_createdClubId_key" ON "CharterRequest"("createdClubId");

-- CreateIndex
CREATE INDEX "CharterRequest_status_createdAt_idx" ON "CharterRequest"("status", "createdAt");

-- CreateIndex
CREATE INDEX "CharterRequest_submittedById_idx" ON "CharterRequest"("submittedById");

-- CreateIndex
CREATE INDEX "RenewalRequest_status_createdAt_idx" ON "RenewalRequest"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "RenewalRequest_clubId_academicYearId_key" ON "RenewalRequest"("clubId", "academicYearId");

-- CreateIndex
CREATE INDEX "Club_name_idx" ON "Club"("name");

-- CreateIndex
CREATE INDEX "ClubOfficer_clubId_isPrimary_idx" ON "ClubOfficer"("clubId", "isPrimary");

-- CreateIndex
CREATE INDEX "ClubReport_clubId_createdAt_idx" ON "ClubReport"("clubId", "createdAt");

-- CreateIndex
CREATE INDEX "ClubReport_status_createdAt_idx" ON "ClubReport"("status", "createdAt");

-- AddForeignKey
ALTER TABLE "Club" ADD CONSTRAINT "Club_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClubOfficer" ADD CONSTRAINT "ClubOfficer_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CharterRequest" ADD CONSTRAINT "CharterRequest_submittedById_fkey" FOREIGN KEY ("submittedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CharterRequest" ADD CONSTRAINT "CharterRequest_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CharterRequest" ADD CONSTRAINT "CharterRequest_createdClubId_fkey" FOREIGN KEY ("createdClubId") REFERENCES "Club"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RenewalRequest" ADD CONSTRAINT "RenewalRequest_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RenewalRequest" ADD CONSTRAINT "RenewalRequest_academicYearId_fkey" FOREIGN KEY ("academicYearId") REFERENCES "AcademicYear"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RenewalRequest" ADD CONSTRAINT "RenewalRequest_submittedById_fkey" FOREIGN KEY ("submittedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RenewalRequest" ADD CONSTRAINT "RenewalRequest_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClubReport" ADD CONSTRAINT "ClubReport_submittedById_fkey" FOREIGN KEY ("submittedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
