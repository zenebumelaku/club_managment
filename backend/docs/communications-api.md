# Communications API

The communications module is mounted below `/api/v1`. All endpoints require a valid bearer token and use the standard response envelopes described in the backend README.

## Announcements

### Publish an announcement

`POST /announcements`

Club officers publish to a club they are assigned to. Admins publish university-wide announcements. The payload must choose exactly one scope:

```json
{
  "title": "Robotics workshop registration is open",
  "content": "Registration is open for this week's workshop.",
  "clubId": "club-uuid"
}
```

```json
{
  "title": "University club fair",
  "content": "The club fair will be held at the Student Center on Friday.",
  "isUniversityWide": true
}
```

The response is `201 Created`. `content` is the canonical field; `body` is also accepted as an input alias for clients that use that name.

### List visible announcements

`GET /announcements?page=1&pageSize=20&clubId=<uuid>`

Students see university-wide announcements and announcements for their active clubs. Club officers also see announcements for clubs they are assigned to. Admins see all announcements. Results are newest first and include the club and publisher summary.

### Get one visible announcement

`GET /announcements/:id`

An announcement outside the caller's visibility scope returns `404 Not Found`.

## Notifications

### List my notifications

`GET /notifications?page=1&pageSize=20&unreadOnly=true`

Only the authenticated user's notifications are queried. Results are newest first and include `readAt` and the derived `isRead` flag.

### Mark one notification as read

`PATCH /notifications/:id/read`

The operation is idempotent. A notification owned by another user is treated as not found.

### Mark all notifications as read

`PATCH /notifications/read-all`

Returns `{ "updatedCount": 3 }` inside the standard `data` envelope.

## Reusable notification service

Other backend modules can import `src/modules/notifications/notifications.service.ts` and call `createNotification` inside their own transaction, or use the event helpers:

- `notifyMembershipApproved`
- `notifyEventRsvpConfirmed`
- `notifyEventDecision`
- `notifyFacilityRequestDecision`
- `notifyReportReviewed`

Notification `type` values are strings so future modules can add event types without a database migration. The provided event helpers use `membership.approved`, `event.rsvp.confirmed`, `event.approved`, `event.rejected`, `facility_request.approved`, `facility_request.rejected`, and `report.reviewed`.

## Database

The communications migration creates `Announcement` and `Notification`. Announcement scope is enforced in PostgreSQL: university-wide rows have no `clubId`, while club rows must have a `clubId`. User deletion cascades notifications; club deletion cascades club announcements.
