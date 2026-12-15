-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('student', 'officer', 'admin');

-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('Active', 'Inactive');

-- CreateEnum
CREATE TYPE "SyncJobStatus" AS ENUM ('Running', 'Completed', 'Failed');

-- CreateEnum
CREATE TYPE "RegistrarStudentStatus" AS ENUM ('Enrolled', 'Graduated', 'Withdrawn');

-- CreateEnum
CREATE TYPE "SyncWarningType" AS ENUM ('MISSING_STUDENT', 'DEPARTMENT_MISMATCH', 'GRADUATED_ACTIVE', 'WITHDRAWN_ACTIVE');

-- CreateEnum
CREATE TYPE "SyncActionLabel" AS ENUM ('Deactivate', 'Update Record');

-- CreateEnum
CREATE TYPE "WarningResolution" AS ENUM ('Applied', 'Dismissed');

-- CreateTable
CREATE TABLE "User" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "role" "UserRole" NOT NULL,
    "status" "UserStatus" NOT NULL DEFAULT 'Active',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AcademicYear" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "startDate" DATE NOT NULL,
    "endDate" DATE NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "createdById" UUID,
    "updatedById" UUID,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "AcademicYear_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AcademicYearSetting" (
    "id" UUID NOT NULL,
    "academicYearId" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "updatedById" UUID,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "AcademicYearSetting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RegistrarSyncJob" (
    "id" UUID NOT NULL,
    "source" TEXT NOT NULL,
    "dryRun" BOOLEAN NOT NULL,
    "status" "SyncJobStatus" NOT NULL DEFAULT 'Running',
    "triggeredById" UUID,
    "startedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMPTZ(3),
    "totalRecords" INTEGER NOT NULL DEFAULT 0,
    "warningCount" INTEGER NOT NULL DEFAULT 0,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "RegistrarSyncJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RegistrarSyncRecord" (
    "id" UUID NOT NULL,
    "jobId" UUID NOT NULL,
    "studentId" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "email" TEXT,
    "registrarStatus" "RegistrarStudentStatus" NOT NULL,
    "matchedUserId" UUID,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RegistrarSyncRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RegistrarSyncWarning" (
    "id" UUID NOT NULL,
    "jobId" UUID NOT NULL,
    "recordId" UUID,
    "studentId" TEXT NOT NULL,
    "studentName" TEXT NOT NULL,
    "type" "SyncWarningType" NOT NULL,
    "issue" TEXT NOT NULL,
    "actionLabel" "SyncActionLabel" NOT NULL,
    "resolved" BOOLEAN NOT NULL DEFAULT false,
    "resolution" "WarningResolution",
    "resolutionNote" TEXT,
    "resolvedAt" TIMESTAMPTZ(3),
    "resolvedById" UUID,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "RegistrarSyncWarning_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ActivityLog" (
    "id" UUID NOT NULL,
    "actorId" UUID,
    "actorRole" "UserRole",
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "requestId" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ActivityLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" UUID NOT NULL,
    "actorId" UUID,
    "actorRole" "UserRole",
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "requestId" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_identifier_key" ON "User"("identifier");

-- CreateIndex
CREATE INDEX "User_role_idx" ON "User"("role");

-- CreateIndex
CREATE INDEX "User_status_idx" ON "User"("status");

-- CreateIndex
CREATE UNIQUE INDEX "AcademicYear_name_key" ON "AcademicYear"("name");

-- CreateIndex
CREATE INDEX "AcademicYear_isActive_idx" ON "AcademicYear"("isActive");

-- Partial unique index: at most ONE academic year may have isActive = true.
-- (Hand-written; Prisma schema cannot express partial indexes.)
CREATE UNIQUE INDEX "AcademicYear_single_active_idx" ON "AcademicYear"("isActive") WHERE "isActive" = true;

-- CreateIndex
CREATE UNIQUE INDEX "AcademicYearSetting_academicYearId_key_key" ON "AcademicYearSetting"("academicYearId", "key");

-- CreateIndex
CREATE INDEX "RegistrarSyncJob_createdAt_idx" ON "RegistrarSyncJob"("createdAt");

-- CreateIndex
CREATE INDEX "RegistrarSyncJob_status_idx" ON "RegistrarSyncJob"("status");

-- CreateIndex
CREATE INDEX "RegistrarSyncRecord_jobId_idx" ON "RegistrarSyncRecord"("jobId");

-- CreateIndex
CREATE INDEX "RegistrarSyncRecord_studentId_idx" ON "RegistrarSyncRecord"("studentId");

-- CreateIndex
CREATE INDEX "RegistrarSyncWarning_jobId_idx" ON "RegistrarSyncWarning"("jobId");

-- CreateIndex
CREATE INDEX "RegistrarSyncWarning_resolved_idx" ON "RegistrarSyncWarning"("resolved");

-- CreateIndex
CREATE INDEX "RegistrarSyncWarning_studentId_idx" ON "RegistrarSyncWarning"("studentId");

-- CreateIndex
CREATE INDEX "ActivityLog_actorId_idx" ON "ActivityLog"("actorId");

-- CreateIndex
CREATE INDEX "ActivityLog_entityType_entityId_idx" ON "ActivityLog"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "ActivityLog_createdAt_idx" ON "ActivityLog"("createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_actorId_idx" ON "AuditLog"("actorId");

-- CreateIndex
CREATE INDEX "AuditLog_entityType_entityId_idx" ON "AuditLog"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "AuditLog_action_idx" ON "AuditLog"("action");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

-- AddForeignKey
ALTER TABLE "AcademicYear" ADD CONSTRAINT "AcademicYear_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcademicYear" ADD CONSTRAINT "AcademicYear_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcademicYearSetting" ADD CONSTRAINT "AcademicYearSetting_academicYearId_fkey" FOREIGN KEY ("academicYearId") REFERENCES "AcademicYear"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcademicYearSetting" ADD CONSTRAINT "AcademicYearSetting_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RegistrarSyncJob" ADD CONSTRAINT "RegistrarSyncJob_triggeredById_fkey" FOREIGN KEY ("triggeredById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RegistrarSyncRecord" ADD CONSTRAINT "RegistrarSyncRecord_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "RegistrarSyncJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RegistrarSyncWarning" ADD CONSTRAINT "RegistrarSyncWarning_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "RegistrarSyncJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RegistrarSyncWarning" ADD CONSTRAINT "RegistrarSyncWarning_recordId_fkey" FOREIGN KEY ("recordId") REFERENCES "RegistrarSyncRecord"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RegistrarSyncWarning" ADD CONSTRAINT "RegistrarSyncWarning_resolvedById_fkey" FOREIGN KEY ("resolvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
