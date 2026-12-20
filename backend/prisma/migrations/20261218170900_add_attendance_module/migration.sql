ALTER TABLE "Event" ADD COLUMN "checkInCode" TEXT;
CREATE UNIQUE INDEX "Event_checkInCode_key" ON "Event"("checkInCode");

CREATE TYPE "AttendanceMethod" AS ENUM ('QR Scan', 'Manual Entry');
CREATE TYPE "AttendanceStatus" AS ENUM ('Checked In');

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
CREATE INDEX "Attendance_studentId_checkInTime_idx" ON "Attendance"("studentId", "checkInTime");
CREATE INDEX "Attendance_eventId_checkInTime_idx" ON "Attendance"("eventId", "checkInTime");
CREATE UNIQUE INDEX "Attendance_eventId_studentId_key" ON "Attendance"("eventId", "studentId");

ALTER TABLE "Attendance" ADD CONSTRAINT "Attendance_eventId_fkey"
FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Attendance" ADD CONSTRAINT "Attendance_studentId_fkey"
FOREIGN KEY ("studentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Attendance" ADD CONSTRAINT "Attendance_recordedById_fkey"
FOREIGN KEY ("recordedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
