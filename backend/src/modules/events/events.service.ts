import { EventStatus, Prisma } from '@prisma/client';
import { prisma } from '../../db/client';
import { ApiError } from '../../utils/errors';
import { recordAudit, type AuditEntry } from '../../utils/audit';
import type { CreateEventInput } from './events.validation';

type AuditContext = Pick<AuditEntry, 'actorId' | 'actorRole' | 'requestId'>;

export async function listEvents(page: number, pageSize: number, upcoming = false) {
  const where: Prisma.EventWhereInput = { status: 'Published', ...(upcoming !== false ? { startsAt: { gte: new Date() } } : {}) };
  const [items, total] = await Promise.all([prisma.event.findMany({ where, include: { club: true, _count: { select: { rsvps: true } } }, orderBy: { startsAt: 'asc' }, skip: (page - 1) * pageSize, take: pageSize }), prisma.event.count({ where })]);
  return { items, total };
}
export async function getEvent(id: string, actorId: string, role: string) {
  const event = await prisma.event.findUnique({ where: { id }, include: { club: true, _count: { select: { rsvps: true } } } });
  if (!event) throw ApiError.notFound('Event not found');
  if (event.status !== 'Published' && role !== 'admin' && event.createdById !== actorId) throw ApiError.notFound('Event not found');
  return event;
}
export async function createEvent(input: CreateEventInput, actorId: string, audit: AuditContext) {
  const club = await prisma.club.findUnique({ where: { id: input.clubId }, select: { id: true, status: true } });
  const officer = club
    ? await prisma.clubOfficer.findFirst({ where: { clubId: input.clubId, userId: actorId, endedAt: null }, select: { id: true } })
    : null;
  if (!club || !officer) throw ApiError.forbidden('You are not an officer of this club');
  if (club.status === 'Suspended') throw ApiError.forbidden('Suspended clubs cannot propose events');
  const event = await prisma.event.create({ data: { ...input, startsAt: new Date(input.startsAt), endsAt: new Date(input.endsAt), createdById: actorId } });
  await recordAudit({ ...audit, action: 'event.propose', entityType: 'Event', entityId: event.id, metadata: { clubId: club.id } });
  return event;
}
export async function updateEvent(id: string, data: Record<string, unknown>, actorId: string, role: string, audit: AuditContext) {
  const event = await prisma.event.findUnique({ where: { id }, include: { club: true } });
  if (!event) throw ApiError.notFound('Event not found');
  if (role !== 'admin') {
    const officer = await prisma.clubOfficer.findFirst({ where: { clubId: event.clubId, userId: actorId, endedAt: null }, select: { id: true } });
    if (!officer) throw ApiError.forbidden('You are not an officer of this club');
  }
  if (event.club.status === 'Suspended') throw ApiError.forbidden('Suspended clubs cannot update events');
  if (!['Proposed', 'Approved', 'Published'].includes(event.status)) throw ApiError.conflict('This event cannot be edited');
  if (data.startsAt) data.startsAt = new Date(String(data.startsAt));
  if (data.endsAt) data.endsAt = new Date(String(data.endsAt));
  const startsAt = (data.startsAt as Date | undefined) ?? event.startsAt;
  const endsAt = (data.endsAt as Date | undefined) ?? event.endsAt;
  if (endsAt <= startsAt) throw ApiError.badRequest('endsAt must follow startsAt');
  const updated = await prisma.event.update({ where: { id }, data: data as Prisma.EventUpdateInput });
  await recordAudit({ ...audit, action: 'event.update', entityType: 'Event', entityId: id });
  return updated;
}
export async function cancelEvent(id: string, actorId: string, role: string, audit: AuditContext) {
  const event = await prisma.event.findUnique({ where: { id } });
  if (!event) throw ApiError.notFound('Event not found');
  if (role !== 'admin') {
    const officer = await prisma.clubOfficer.findFirst({ where: { clubId: event.clubId, userId: actorId, endedAt: null }, select: { id: true } });
    if (!officer) throw ApiError.forbidden('You are not an officer of this club');
  }
  if (event.status === 'Cancelled') throw ApiError.conflict('Event already cancelled');
  const updated = await prisma.event.update({ where: { id }, data: { status: 'Cancelled' } });
  await recordAudit({ ...audit, action: 'event.cancel', entityType: 'Event', entityId: id });
  return updated;
}
export async function decideEvent(id: string, decision: 'approve'|'reject', note: string | undefined, actorId: string, audit: AuditContext) {
  const event = await prisma.event.findUnique({ where: { id }, include: { club: true } });
  if (!event) throw ApiError.notFound('Event not found');
  if (event.status !== 'Proposed') throw ApiError.conflict('Only proposed events can be decided');
  if (event.club.status === 'Suspended' && decision === 'approve') throw ApiError.forbidden('Suspended clubs cannot have events approved');
  const updated = await prisma.event.update({ where: { id }, data: { approvalStatus: decision === 'approve' ? 'Approved' : 'Rejected', status: decision === 'approve' ? 'Approved' : 'Rejected', approvalNote: note ?? null, approvedById: actorId } });
  await recordAudit({ ...audit, action: `event.${decision}`, entityType: 'Event', entityId: id });
  return updated;
}
export async function publishEvent(id: string, audit: AuditContext) {
  const event = await prisma.event.findUnique({ where: { id }, include: { club: true } });
  if (!event) throw ApiError.notFound('Event not found');
  if (event.approvalStatus !== 'Approved' || event.club.status === 'Suspended') throw ApiError.conflict('Only approved events from active clubs can be published');
  const updated = await prisma.event.update({ where: { id }, data: { status: EventStatus.Published, publishedAt: new Date() } });
  await recordAudit({ ...audit, action: 'event.publish', entityType: 'Event', entityId: id });
  return updated;
}
export async function rsvp(id: string, userId: string) {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${id}))`;
    const event = await tx.event.findUnique({ where: { id }, include: { club: true } });
    if (!event) throw ApiError.notFound('Event not found');
    if (event.status !== 'Published' || event.club.status === 'Suspended') throw ApiError.conflict('This event is not accepting RSVPs');
    const duplicate = await tx.eventRsvp.findUnique({ where: { eventId_userId: { eventId: id, userId } } });
    if (duplicate) throw ApiError.conflict('You have already RSVP’d');
    const confirmed = await tx.eventRsvp.count({ where: { eventId: id, status: 'Confirmed' } });
    return tx.eventRsvp.create({ data: { eventId: id, userId, status: confirmed < event.capacity ? 'Confirmed' : 'Waitlisted' } });
  });
}
export async function removeRsvp(id: string, userId: string) {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${id}))`;
    const rsvp = await tx.eventRsvp.findUnique({ where: { eventId_userId: { eventId: id, userId } } });
    if (!rsvp) throw ApiError.notFound('RSVP not found');
    await tx.eventRsvp.delete({ where: { id: rsvp.id } });
    if (rsvp.status === 'Confirmed') {
      const next = await tx.eventRsvp.findFirst({ where: { eventId: id, status: 'Waitlisted' }, orderBy: { createdAt: 'asc' } });
      if (next) await tx.eventRsvp.update({ where: { id: next.id }, data: { status: 'Confirmed' } });
    }
    return { removed: true };
  });
}
