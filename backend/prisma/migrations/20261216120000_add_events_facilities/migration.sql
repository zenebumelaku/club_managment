CREATE TYPE "ClubStatus" AS ENUM ('Active', 'Suspended');
CREATE TYPE "EventStatus" AS ENUM ('Proposed', 'Rejected', 'Approved', 'Published', 'Cancelled');
CREATE TYPE "EventApprovalStatus" AS ENUM ('Pending', 'Approved', 'Rejected');
CREATE TYPE "RsvpStatus" AS ENUM ('Confirmed', 'Waitlisted');
CREATE TYPE "FacilityRequestStatus" AS ENUM ('Pending', 'Approved', 'Rejected');

CREATE TABLE "Club" (
  "id" UUID NOT NULL, "name" TEXT NOT NULL, "status" "ClubStatus" NOT NULL DEFAULT 'Active',
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "Club_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Club_name_key" ON "Club"("name");
CREATE TABLE "ClubMembership" (
  "id" UUID NOT NULL, "clubId" UUID NOT NULL, "userId" UUID NOT NULL, "role" TEXT NOT NULL DEFAULT 'member',
  CONSTRAINT "ClubMembership_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ClubMembership_clubId_userId_key" ON "ClubMembership"("clubId", "userId");
CREATE INDEX "ClubMembership_userId_role_idx" ON "ClubMembership"("userId", "role");
ALTER TABLE "ClubMembership" ADD CONSTRAINT "ClubMembership_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ClubMembership" ADD CONSTRAINT "ClubMembership_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "Event" (
  "id" UUID NOT NULL, "clubId" UUID NOT NULL, "createdById" UUID NOT NULL, "approvedById" UUID,
  "title" TEXT NOT NULL, "description" TEXT NOT NULL, "location" TEXT NOT NULL,
  "startsAt" TIMESTAMPTZ(3) NOT NULL, "endsAt" TIMESTAMPTZ(3) NOT NULL, "capacity" INTEGER NOT NULL,
  "status" "EventStatus" NOT NULL DEFAULT 'Proposed', "approvalStatus" "EventApprovalStatus" NOT NULL DEFAULT 'Pending',
  "approvalNote" TEXT, "publishedAt" TIMESTAMPTZ(3), "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL, CONSTRAINT "Event_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Event_status_startsAt_idx" ON "Event"("status", "startsAt");
CREATE INDEX "Event_clubId_idx" ON "Event"("clubId");
ALTER TABLE "Event" ADD CONSTRAINT "Event_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Event" ADD CONSTRAINT "Event_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Event" ADD CONSTRAINT "Event_approvedById_fkey" FOREIGN KEY ("approvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "EventRsvp" (
  "id" UUID NOT NULL, "eventId" UUID NOT NULL, "userId" UUID NOT NULL, "status" "RsvpStatus" NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "EventRsvp_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "EventRsvp_eventId_userId_key" ON "EventRsvp"("eventId", "userId");
CREATE INDEX "EventRsvp_eventId_status_createdAt_idx" ON "EventRsvp"("eventId", "status", "createdAt");
ALTER TABLE "EventRsvp" ADD CONSTRAINT "EventRsvp_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "EventRsvp" ADD CONSTRAINT "EventRsvp_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "FacilityRequest" (
  "id" UUID NOT NULL, "eventId" UUID, "clubId" UUID, "requestedById" UUID NOT NULL, "decidedById" UUID,
  "item" TEXT NOT NULL, "details" TEXT, "quantity" INTEGER NOT NULL DEFAULT 1,
  "status" "FacilityRequestStatus" NOT NULL DEFAULT 'Pending', "decisionNote" TEXT,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "FacilityRequest_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "FacilityRequest_target_check" CHECK (("eventId" IS NOT NULL) <> ("clubId" IS NOT NULL))
);
CREATE INDEX "FacilityRequest_status_createdAt_idx" ON "FacilityRequest"("status", "createdAt");
CREATE INDEX "FacilityRequest_clubId_idx" ON "FacilityRequest"("clubId");
CREATE INDEX "FacilityRequest_eventId_idx" ON "FacilityRequest"("eventId");
ALTER TABLE "FacilityRequest" ADD CONSTRAINT "FacilityRequest_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "FacilityRequest" ADD CONSTRAINT "FacilityRequest_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "FacilityRequest" ADD CONSTRAINT "FacilityRequest_requestedById_fkey" FOREIGN KEY ("requestedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "FacilityRequest" ADD CONSTRAINT "FacilityRequest_decidedById_fkey" FOREIGN KEY ("decidedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
