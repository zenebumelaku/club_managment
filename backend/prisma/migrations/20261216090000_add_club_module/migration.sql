-- CreateEnum
CREATE TYPE "ClubCategory" AS ENUM ('Technology', 'Academic', 'Volunteer', 'Arts & Culture', 'Sports');

-- CreateEnum
CREATE TYPE "ClubStatus" AS ENUM ('Active', 'Pending Renewal', 'Suspended');

-- CreateEnum
CREATE TYPE "RequestStatus" AS ENUM ('Pending', 'Approved', 'Rejected');

-- CreateEnum
CREATE TYPE "ReportStatus" AS ENUM ('Pending Admin Review', 'Reviewed by Admin');

-- CreateTable
CREATE TABLE "Club" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "category" "ClubCategory" NOT NULL,
    "campus" TEXT NOT NULL,
    "memberCount" INTEGER NOT NULL DEFAULT 0,
    "charteredYear" INTEGER NOT NULL,
    "status" "ClubStatus" NOT NULL DEFAULT 'Active',
    "description" TEXT NOT NULL DEFAULT '',
    "telegramUrl" TEXT,
    "email" TEXT,
    "iconName" TEXT NOT NULL DEFAULT 'groups',
    "meetingSchedule" TEXT,
    "constitutionFile" TEXT,
    "constitutionVerified" BOOLEAN NOT NULL DEFAULT false,
    "suspensionReason" TEXT,
    "statusChangedAt" TIMESTAMPTZ(3),
    "statusChangedById" UUID,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Club_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClubOfficer" (
    "id" UUID NOT NULL,
    "clubId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "role" TEXT NOT NULL,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ClubOfficer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClubCharter" (
    "id" UUID NOT NULL,
    "clubName" TEXT NOT NULL,
    "campus" TEXT NOT NULL,
    "category" "ClubCategory" NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "foundingMembers" INTEGER NOT NULL,
    "constitutionFile" TEXT,
    "requestedById" UUID NOT NULL,
    "status" "RequestStatus" NOT NULL DEFAULT 'Pending',
    "decisionNote" TEXT,
    "decidedById" UUID,
    "decidedAt" TIMESTAMPTZ(3),
    "clubId" UUID,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "ClubCharter_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClubRenewal" (
    "id" UUID NOT NULL,
    "clubId" UUID NOT NULL,
    "academicYearId" UUID NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "requestedById" UUID NOT NULL,
    "status" "RequestStatus" NOT NULL DEFAULT 'Pending',
    "decisionNote" TEXT,
    "decidedById" UUID,
    "decidedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "ClubRenewal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClubReport" (
    "id" UUID NOT NULL,
    "clubId" UUID NOT NULL,
    "submittedById" UUID NOT NULL,
    "fileName" TEXT NOT NULL,
    "reportType" TEXT NOT NULL,
    "periodOrEvent" TEXT NOT NULL,
    "summary" TEXT NOT NULL DEFAULT '',
    "status" "ReportStatus" NOT NULL DEFAULT 'Pending Admin Review',
    "reviewNote" TEXT,
    "reviewedById" UUID,
    "reviewedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "ClubReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Club_name_key" ON "Club"("name");

-- CreateIndex
CREATE INDEX "Club_status_idx" ON "Club"("status");

-- CreateIndex
CREATE INDEX "Club_category_idx" ON "Club"("category");

-- CreateIndex
CREATE INDEX "Club_campus_idx" ON "Club"("campus");

-- CreateIndex
CREATE INDEX "ClubOfficer_userId_idx" ON "ClubOfficer"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "ClubOfficer_clubId_userId_key" ON "ClubOfficer"("clubId", "userId");

-- CreateIndex
CREATE INDEX "ClubCharter_status_idx" ON "ClubCharter"("status");

-- CreateIndex
CREATE INDEX "ClubCharter_requestedById_idx" ON "ClubCharter"("requestedById");

-- CreateIndex
CREATE INDEX "ClubRenewal_status_idx" ON "ClubRenewal"("status");

-- CreateIndex
CREATE INDEX "ClubRenewal_clubId_idx" ON "ClubRenewal"("clubId");

-- CreateIndex
CREATE INDEX "ClubReport_clubId_idx" ON "ClubReport"("clubId");

-- CreateIndex
CREATE INDEX "ClubReport_status_idx" ON "ClubReport"("status");

-- Partial unique indexes (Prisma cannot express these; keep them in later migrations)
CREATE UNIQUE INDEX "ClubOfficer_single_primary_idx" ON "ClubOfficer"("clubId") WHERE "isPrimary" = true;
CREATE UNIQUE INDEX "ClubRenewal_one_pending_idx" ON "ClubRenewal"("clubId", "academicYearId") WHERE "status" = 'Pending';

-- Data integrity checks
ALTER TABLE "Club" ADD CONSTRAINT "Club_memberCount_nonneg" CHECK ("memberCount" >= 0);
ALTER TABLE "ClubCharter" ADD CONSTRAINT "ClubCharter_foundingMembers_positive" CHECK ("foundingMembers" > 0);

-- AddForeignKey
ALTER TABLE "ClubOfficer" ADD CONSTRAINT "ClubOfficer_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClubOfficer" ADD CONSTRAINT "ClubOfficer_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClubCharter" ADD CONSTRAINT "ClubCharter_requestedById_fkey" FOREIGN KEY ("requestedById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClubCharter" ADD CONSTRAINT "ClubCharter_decidedById_fkey" FOREIGN KEY ("decidedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClubCharter" ADD CONSTRAINT "ClubCharter_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClubRenewal" ADD CONSTRAINT "ClubRenewal_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClubRenewal" ADD CONSTRAINT "ClubRenewal_academicYearId_fkey" FOREIGN KEY ("academicYearId") REFERENCES "AcademicYear"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClubRenewal" ADD CONSTRAINT "ClubRenewal_requestedById_fkey" FOREIGN KEY ("requestedById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClubRenewal" ADD CONSTRAINT "ClubRenewal_decidedById_fkey" FOREIGN KEY ("decidedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClubReport" ADD CONSTRAINT "ClubReport_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClubReport" ADD CONSTRAINT "ClubReport_submittedById_fkey" FOREIGN KEY ("submittedById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClubReport" ADD CONSTRAINT "ClubReport_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
