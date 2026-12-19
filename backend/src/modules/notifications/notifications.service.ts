import type { Prisma, PrismaClient } from '@prisma/client';
import { prisma } from '../../db/client';
import type { AuthUser } from '../../types/api.types';
import { buildPaginationMeta, paginationArgs } from '../../utils/apiResponse';
import { ApiError } from '../../utils/errors';
import type { ListNotificationsQuery } from './notifications.validation';

type NotificationDb = PrismaClient | Prisma.TransactionClient;

export const notificationTypes = {
  membershipApproved: 'membership.approved',
  eventRsvpConfirmed: 'event.rsvp.confirmed',
  eventApproved: 'event.approved',
  eventRejected: 'event.rejected',
  facilityRequestApproved: 'facility_request.approved',
  facilityRequestRejected: 'facility_request.rejected',
  reportReviewed: 'report.reviewed',
} as const;

export type NotificationType = (typeof notificationTypes)[keyof typeof notificationTypes] | (string & {});

export interface CreateNotificationInput {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Prisma.InputJsonValue;
}

/** Creates one notification and can participate in a caller-owned transaction. */
export async function createNotification(input: CreateNotificationInput, db: NotificationDb = prisma) {
  return db.notification.create({
    data: {
      userId: input.userId,
      type: input.type,
      title: input.title,
      message: input.message,
      data: input.data ?? {},
    },
  });
}

/** Creates a batch of notifications for fan-out use cases. */
export async function createNotifications(inputs: CreateNotificationInput[], db: NotificationDb = prisma) {
  return Promise.all(inputs.map((input) => createNotification(input, db)));
}

export async function notifyMembershipApproved(
  input: { userId: string; clubId: string; clubName: string },
  db: NotificationDb = prisma,
) {
  return createNotification(
    {
      userId: input.userId,
      type: notificationTypes.membershipApproved,
      title: 'Membership approved',
      message: `Your membership in ${input.clubName} was approved.`,
      data: { clubId: input.clubId },
    },
    db,
  );
}

export async function notifyEventRsvpConfirmed(
  input: { userId: string; eventId: string; eventName: string },
  db: NotificationDb = prisma,
) {
  return createNotification(
    {
      userId: input.userId,
      type: notificationTypes.eventRsvpConfirmed,
      title: 'Event RSVP confirmed',
      message: `Your RSVP for ${input.eventName} is confirmed.`,
      data: { eventId: input.eventId },
    },
    db,
  );
}

export async function notifyEventDecision(
  input: { userId: string; eventId: string; eventName: string; approved: boolean; reason?: string },
  db: NotificationDb = prisma,
) {
  const decision = input.approved ? 'approved' : 'rejected';
  return createNotification(
    {
      userId: input.userId,
      type: input.approved ? notificationTypes.eventApproved : notificationTypes.eventRejected,
      title: `Event ${decision}`,
      message: `Your event ${input.eventName} was ${decision}.${input.reason ? ` ${input.reason}` : ''}`,
      data: { eventId: input.eventId, approved: input.approved, ...(input.reason ? { reason: input.reason } : {}) },
    },
    db,
  );
}

export async function notifyFacilityRequestDecision(
  input: { userId: string; facilityRequestId: string; facilityName: string; approved: boolean; reason?: string },
  db: NotificationDb = prisma,
) {
  const decision = input.approved ? 'approved' : 'rejected';
  return createNotification(
    {
      userId: input.userId,
      type: input.approved ? notificationTypes.facilityRequestApproved : notificationTypes.facilityRequestRejected,
      title: `Facility request ${decision}`,
      message: `Your request for ${input.facilityName} was ${decision}.${input.reason ? ` ${input.reason}` : ''}`,
      data: { facilityRequestId: input.facilityRequestId, approved: input.approved, ...(input.reason ? { reason: input.reason } : {}) },
    },
    db,
  );
}

export async function notifyReportReviewed(
  input: { userId: string; reportId: string; reportName: string; reviewNote?: string },
  db: NotificationDb = prisma,
) {
  return createNotification(
    {
      userId: input.userId,
      type: notificationTypes.reportReviewed,
      title: 'Report reviewed',
      message: `Your report ${input.reportName} has been reviewed.${input.reviewNote ? ` ${input.reviewNote}` : ''}`,
      data: { reportId: input.reportId, ...(input.reviewNote ? { reviewNote: input.reviewNote } : {}) },
    },
    db,
  );
}

function serializeNotification(notification: {
  id: string;
  type: string;
  title: string;
  message: string;
  data: Prisma.JsonValue;
  readAt: Date | null;
  createdAt: Date;
}) {
  return {
    id: notification.id,
    type: notification.type,
    title: notification.title,
    message: notification.message,
    data: notification.data,
    readAt: notification.readAt,
    isRead: notification.readAt !== null,
    createdAt: notification.createdAt,
  };
}

export async function listNotifications(user: AuthUser, query: ListNotificationsQuery) {
  const where: Prisma.NotificationWhereInput = {
    userId: user.id,
    ...(query.unreadOnly ? { readAt: null } : {}),
  };
  const [rows, total] = await Promise.all([
    prisma.notification.findMany({ where, orderBy: { createdAt: 'desc' }, ...paginationArgs(query) }),
    prisma.notification.count({ where }),
  ]);

  return {
    items: rows.map(serializeNotification),
    meta: buildPaginationMeta(query.page, query.pageSize, total),
  };
}

export async function markNotificationRead(user: AuthUser, id: string) {
  const updated = await prisma.notification.updateMany({
    where: { id, userId: user.id },
    data: { readAt: new Date() },
  });
  if (updated.count === 0) throw ApiError.notFound('Notification not found');

  const notification = await prisma.notification.findUniqueOrThrow({ where: { id } });
  return serializeNotification(notification);
}

export async function markAllNotificationsRead(user: AuthUser) {
  const result = await prisma.notification.updateMany({
    where: { userId: user.id, readAt: null },
    data: { readAt: new Date() },
  });
  return { updatedCount: result.count };
}
