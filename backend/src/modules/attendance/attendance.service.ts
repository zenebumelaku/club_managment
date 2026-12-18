import type { Prisma } from '@prisma/client';
import { prisma } from '../../db/client';
import type { AuthUser } from '../../types/api.types';
import { buildPaginationMeta, paginationArgs } from '../../utils/apiResponse';
import { ApiError } from '../../utils/errors';
import { recordAudit, type AuditEntry } from '../../utils/audit';
import type { AttendanceHistoryQuery, CodeCheckInInput, ManualCheckInInput } from './attendance.validation';

type AuditContext = Pick<AuditEntry, 'actorId' | 'actorRole' | 'requestId'>;

function serialize(record: {
  id: string;
  eventId: string;
  studentName: string;
  student: { identifier: string };
  checkInTime: Date;
  method: 'QRScan' | 'ManualEntry';
  status: 'CheckedIn';
}) {
  return {
    id: record.id,
    eventId: record.eventId,
    studentId: record.student.identifier,
    studentName: record.studentName,
    checkInTime: record.checkInTime,
    method: record.method === 'QRScan' ? 'QR Scan' : 'Manual Entry',
    status: 'Checked In',
  };
}

async function assertEventEligible(eventId: string) {
  const event = await prisma.campusEvent.findUnique({
    where: { id: eventId },
    include: { club: { select: { id: true, status: true } } },
  });
  if (!event) throw ApiError.notFound('Event not found');
  if (event.status === 'Cancelled') throw new ApiError(409, 'EVENT_CANCELLED', 'This event is cancelled');
  if (event.status === 'Rejected') throw new ApiError(409, 'EVENT_REJECTED', 'This event was rejected');
  if (event.status !== 'Published') throw new ApiError(409, 'EVENT_NOT_CHECKIN_ELIGIBLE', 'This event is not open for attendance');
  if (event.club.status !== 'Active') throw new ApiError(409, 'CLUB_NOT_ACTIVE', 'This event belongs to an inactive club');
  if (event.endsAt && event.endsAt.getTime() < Date.now()) {
    throw new ApiError(409, 'EVENT_CHECKIN_CLOSED', 'The check-in period for this event has ended');
  }
  return event;
}

async function assertCanViewEventAttendance(user: AuthUser, eventId: string) {
  const event = await prisma.campusEvent.findUnique({
    where: { id: eventId },
    select: { id: true, clubId: true },
  });
  if (!event) throw ApiError.notFound('Event not found');
  if (user.role === 'admin') return event;
  if (user.role !== 'officer') throw ApiError.forbidden('Only event club officers or admins may view event attendance');
  const officer = await prisma.clubOfficer.findUnique({
    where: { clubId_userId: { clubId: event.clubId, userId: user.id } },
    select: { id: true },
  });
  if (!officer) throw ApiError.forbidden('Only event club officers or admins may view event attendance');
  return event;
}

export async function codeCheckIn(user: AuthUser, input: CodeCheckInInput, ctx: AuditContext) {
  if (user.role !== 'student') throw ApiError.forbidden('Only students may check in using an event code');
  const code = (input.code || input.eventCode)!.trim().toUpperCase();
  const event = await prisma.campusEvent.findUnique({ where: { checkInCode: code } });
  if (!event) throw new ApiError(404, 'INVALID_EVENT_CODE', 'Invalid event code');

  return prisma.$transaction(async (tx) => {
    const eligible = await assertEventEligible(event.id);
    const student = await tx.user.findUnique({
      where: { id: user.id },
      select: { id: true, name: true, identifier: true, status: true },
    });
    if (!student || student.status !== 'Active') throw ApiError.forbidden('Active student account required');

    try {
      const created = await tx.attendance.create({
        data: {
          eventId: eligible.id,
          studentId: student.id,
          studentName: student.name,
          method: 'QRScan',
          status: 'CheckedIn',
        },
        include: { student: { select: { identifier: true } } },
      });
      await recordAudit({
        ...ctx,
        action: 'attendance.check_in',
        entityType: 'Attendance',
        entityId: created.id,
        metadata: { eventId: eligible.id, studentId: student.identifier, method: 'QR Scan' },
      }, tx);
      return serialize(created);
    } catch (error) {
      if ((error as { code?: string }).code === 'P2002') {
        throw new ApiError(409, 'DUPLICATE_ATTENDANCE', 'This student is already checked in to this event');
      }
      throw error;
    }
  });
}

export async function manualCheckIn(user: AuthUser, input: ManualCheckInInput, ctx: AuditContext) {
  if (user.role !== 'admin') {
    if (user.role !== 'officer') throw ApiError.forbidden('Only authorized club officers or admins may perform manual check-in');
  }

  return prisma.$transaction(async (tx) => {
    const event = await tx.campusEvent.findUnique({
      where: { id: input.eventId },
      include: { club: { select: { id: true, status: true } } },
    });
    if (!event) throw ApiError.notFound('Event not found');
    if (user.role !== 'admin') {
      const officer = await tx.clubOfficer.findUnique({
        where: { clubId_userId: { clubId: event.clubId, userId: user.id } },
        select: { id: true },
      });
      if (!officer) throw ApiError.forbidden('You are not an authorized officer for this event');
    }
    await assertEventEligible(event.id);

    const query = (input.studentId || input.studentName || input.studentQuery)!.trim();
    const studentMatches = await tx.user.findMany({
      where: input.studentId
        ? { identifier: { equals: query, mode: 'insensitive' }, role: 'student', status: 'Active' }
        : {
            role: 'student',
            status: 'Active',
            name: input.studentName
              ? { equals: query, mode: 'insensitive' }
              : { contains: query, mode: 'insensitive' },
          },
      select: { id: true, name: true, identifier: true },
      take: 2,
    });
    if (studentMatches.length === 0) throw ApiError.notFound('Student not found');
    if (studentMatches.length > 1) throw new ApiError(409, 'AMBIGUOUS_STUDENT', 'Multiple students match; provide a Student ID');

    const student = studentMatches[0];
    try {
      const created = await tx.attendance.create({
        data: {
          eventId: event.id,
          studentId: student.id,
          studentName: student.name,
          method: 'ManualEntry',
          status: 'CheckedIn',
          recordedById: user.id,
        },
        include: { student: { select: { identifier: true } } },
      });
      await recordAudit({
        ...ctx,
        action: 'attendance.manual_check_in',
        entityType: 'Attendance',
        entityId: created.id,
        metadata: { eventId: event.id, studentId: student.identifier, method: 'Manual Entry' },
      }, tx);
      return serialize(created);
    } catch (error) {
      if ((error as { code?: string }).code === 'P2002') {
        throw new ApiError(409, 'DUPLICATE_ATTENDANCE', 'This student is already checked in to this event');
      }
      throw error;
    }
  });
}

export async function listEventAttendance(user: AuthUser, eventId: string, query: AttendanceHistoryQuery) {
  await assertCanViewEventAttendance(user, eventId);
  const where: Prisma.AttendanceWhereInput = { eventId };
  const [items, total] = await Promise.all([
    prisma.attendance.findMany({
      where,
      include: { student: { select: { identifier: true } } },
      orderBy: { checkInTime: 'desc' },
      ...paginationArgs(query),
    }),
    prisma.attendance.count({ where }),
  ]);
  return { items: items.map(serialize), meta: buildPaginationMeta(query.page, query.pageSize, total) };
}

export async function listMyAttendance(user: AuthUser, query: AttendanceHistoryQuery) {
  const where: Prisma.AttendanceWhereInput = { studentId: user.id };
  const [items, total] = await Promise.all([
    prisma.attendance.findMany({
      where,
      include: { student: { select: { identifier: true } } },
      orderBy: { checkInTime: 'desc' },
      ...paginationArgs(query),
    }),
    prisma.attendance.count({ where }),
  ]);
  return { items: items.map(serialize), meta: buildPaginationMeta(query.page, query.pageSize, total) };
}
