CREATE TYPE "EventStatus" AS ENUM ('Published', 'Pending Approval', 'Rejected', 'Cancelled');

CREATE TYPE "AttendanceMethod" AS ENUM ('QR Scan', 'Manual Entry');

CREATE TYPE "AttendanceStatus" AS ENUM ('Checked In');

CREATE TABLE "CampusEvent" (
    "id" UUID NOT NULL,
    "clubId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "venue" TEXT NOT NULL,
    "startsAt" TIMESTAMPTZ(3) NOT NULL,
    "endsAt" TIMESTAMPTZ(3),
    "checkInCode" TEXT NOT NULL,
    "status" "EventStatus" NOT NULL DEFAULT 'Pending Approval',
    "capacity" INTEGER,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "CampusEvent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Attendance" (
    "id" UUID NOT NULL,
    "eventId" UUID NOT NULL,
    "studentId" UUID NOT NULL,
    "studentName" TEXT NOT NULL,
    "checkInTime" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "method" "AttendanceMethod" NOT NULL,
    "status" "AttendanceStatus" NOT NULL DEFAULT 'Checked In',
    "recordedById" UUID,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Attendance_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CampusEvent_checkInCode_key" ON "CampusEvent"("checkInCode");
CREATE INDEX "CampusEvent_clubId_status_idx" ON "CampusEvent"("clubId", "status");
CREATE INDEX "CampusEvent_startsAt_idx" ON "CampusEvent"("startsAt");
CREATE INDEX "Attendance_studentId_checkInTime_idx" ON "Attendance"("studentId", "checkInTime");
CREATE INDEX "Attendance_eventId_checkInTime_idx" ON "Attendance"("eventId", "checkInTime");
CREATE UNIQUE INDEX "Attendance_eventId_studentId_key" ON "Attendance"("eventId", "studentId");

ALTER TABLE "CampusEvent" ADD CONSTRAINT "CampusEvent_clubId_fkey"
FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Attendance" ADD CONSTRAINT "Attendance_eventId_fkey"
FOREIGN KEY ("eventId") REFERENCES "CampusEvent"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Attendance" ADD CONSTRAINT "Attendance_studentId_fkey"
FOREIGN KEY ("studentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Attendance" ADD CONSTRAINT "Attendance_recordedById_fkey"
FOREIGN KEY ("recordedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
