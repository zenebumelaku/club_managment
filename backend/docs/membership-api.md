# Membership Management & Club Join Requests API

Base prefix: `/api/v1`

All endpoints require `Authorization: Bearer <jwt>` and return the standard JSON envelope (`{ success, message, data, meta }` on success; `{ success, message, error: { code, details }, requestId }` on error). All timestamps are UTC ISO-8601 strings.

---

## 1. Submit a Club Join Request

- **Method & URL:** `POST /api/v1/clubs/:clubId/join-requests`
- **Permissions:** `student` role only (`Active` account).
- **Path Params:**
  - `clubId` (UUID, required)
- **Request Body (JSON, optional fields):**
  ```json
  {
    "year": "Year 3",
    "note": "Interested in robotics hardware workshops."
  }
  ```
- **Business Rules:**
  - Suspended clubs reject requests with `409 CLUB_SUSPENDED`.
  - Clubs not in `Active` status (e.g. `Pending Renewal`) reject requests with `409 CLUB_NOT_ACTIVE`.
  - Students who already have an `Active` or `Officer` membership in the club receive `409 CONFLICT`.
  - Duplicate `Pending` requests for the same `(clubId, userId)` are blocked with `409 CONFLICT` (enforced in both service and DB partial unique index `JoinRequest_one_pending_per_user_club_idx`).
- **Response (`201 Created`):**
  ```json
  {
    "success": true,
    "message": "Join request submitted",
    "data": {
      "id": "uuid",
      "clubId": "uuid",
      "clubName": "AAU Robotics & AI Club",
      "userId": "uuid",
      "studentName": "Abebe Bikila",
      "studentId": "UGR/4821/15",
      "email": "abebe.bikila@aau.edu.et",
      "department": "Software Engineering",
      "year": "Year 3",
      "note": "Interested in robotics hardware workshops.",
      "requestedOn": "2026-12-16T18:00:00.000Z",
      "status": "Pending",
      "decisionNote": null,
      "decidedById": null,
      "decidedAt": null,
      "createdAt": "2026-12-16T18:00:00.000Z",
      "updatedAt": "2026-12-16T18:00:00.000Z"
    },
    "meta": null
  }
  ```

---

## 2. List Join Requests for a Club

- **Method & URL:** `GET /api/v1/clubs/:clubId/join-requests`
- **Permissions:** `officer` (must be an officer of `:clubId`) or `admin`. Students and officers of other clubs receive `403 FORBIDDEN`.
- **Path Params:**
  - `clubId` (UUID, required)
- **Query Params:**
  - `status` (`Pending` | `Approved` | `Rejected` | `all`, default `Pending`)
  - `search` (string, optional — matches student name, student ID, or department)
  - `page` (integer >= 1, default `1`)
  - `pageSize` (integer 1–100, default `20`)
- **Response (`200 OK`):** Paginated array of `JoinRequest` objects with `meta: { page, pageSize, total, totalPages }`.

---

## 3. Approve or Reject a Join Request

- **Method & URL:** `PATCH /api/v1/join-requests/:id/decision`
- **Permissions:** `officer` role only, and must be an assigned officer of the target club (`403 FORBIDDEN` otherwise).
- **Path Params:**
  - `id` (UUID, required)
- **Request Body (JSON):**
  ```json
  {
    "decision": "Approved",
    "note": "Welcome to the club!"
  }
  ```
  - `decision`: `"Approved"` or `"Rejected"` (required)
  - `note`: optional string (max 1000 chars)
- **Business Rules (Transactional):**
  - Approving atomically marks the request `Approved`, creates (or reactivates if previously `Inactive`) the `ClubMember` record with status `Active`, increments `Club.memberCount` by `1`, and writes audit + activity logs.
  - Approving is blocked with `409 CLUB_SUSPENDED` if the club is suspended.
  - Rejecting atomically marks the request `Rejected` without creating a member or changing `Club.memberCount`.
  - Deciding an already-decided request returns `409 CONFLICT`.
- **Response (`200 OK`):** Serialized `JoinRequest` (includes `memberId` when `Approved`).

---

## 4. List, Search, and Filter Club Members

- **Method & URL:** `GET /api/v1/clubs/:clubId/members`
- **Permissions:** `officer` (assigned officer of `:clubId`) or `admin`.
- **Path Params:**
  - `clubId` (UUID, required)
- **Query Params:**
  - `search` (string, optional — matches student name, student ID, department, or email)
  - `status` (`Active` | `Officer` | `Inactive`, optional)
  - `department` (string, optional — case-insensitive exact match)
  - `year` (string, optional)
  - `page` (integer >= 1, default `1`)
  - `pageSize` (integer 1–100, default `20`)
- **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Club members retrieved",
    "data": [
      {
        "id": "uuid",
        "clubId": "uuid",
        "clubName": "AAU Robotics & AI Club",
        "userId": "uuid",
        "name": "Abebe Bikila",
        "studentId": "UGR/4821/15",
        "email": "abebe.bikila@aau.edu.et",
        "department": "Software Engineering",
        "year": "Year 3",
        "joinDate": "2026-12-16T18:00:00.000Z",
        "status": "Active",
        "deactivatedAt": null,
        "createdAt": "2026-12-16T18:00:00.000Z",
        "updatedAt": "2026-12-16T18:00:00.000Z"
      }
    ],
    "meta": { "page": 1, "pageSize": 20, "total": 1, "totalPages": 1 }
  }
  ```

---

## 5. Activate or Deactivate a Club Member

- **Method & URL:** `PATCH /api/v1/members/:id/status`
- **Permissions:** `officer` (assigned officer of the member's club) or `admin`.
- **Path Params:**
  - `id` (UUID, required — `ClubMember.id`)
- **Request Body (JSON):**
  ```json
  {
    "status": "Inactive"
  }
  ```
  - `status`: `"Active"` or `"Inactive"` (required)
- **Business Rules (Transactional):**
  - Setting `Inactive` records `deactivatedAt` and `deactivatedById`, and atomically decrements `Club.memberCount` clamped at `0` (`GREATEST("memberCount" - 1, 0)`).
  - Setting `Active` checks `assertClubNotSuspended` (`409 CLUB_SUSPENDED` if suspended), clears `deactivatedAt`, and increments `Club.memberCount` by `1`.
  - Setting the same status returns `409 CONFLICT`.
- **Response (`200 OK`):** Updated `ClubMember` object.

---

## 6. Remove an Inactive Club Member

- **Method & URL:** `DELETE /api/v1/members/:id`
- **Permissions:** `officer` (assigned officer of the member's club) or `admin`.
- **Path Params:**
  - `id` (UUID, required — `ClubMember.id`)
- **Business Rules (Transactional):**
  - Only members whose status is `Inactive` may be removed; attempting to remove an `Active` or `Officer` member returns `409 CONFLICT` (`Only inactive members can be removed. Deactivate the member first.`).
  - Removing an inactive member deletes the `ClubMember` row while keeping `Club.memberCount` accurate and non-negative.
- **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Inactive member removed",
    "data": { "id": "uuid", "clubId": "uuid", "removed": true },
    "meta": null
  }
  ```

---

## 7. Student Self-Service Endpoints

- **`GET /api/v1/me/join-requests`** — Any authenticated user; returns their own join requests (paginated, optional `?status=Pending|Approved|Rejected`).
- **`GET /api/v1/me/memberships`** — Any authenticated user; returns their own club memberships (paginated, optional `?status=Active|Officer|Inactive`).
