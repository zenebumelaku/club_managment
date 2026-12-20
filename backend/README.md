# UniSphere AAU Club Management System: Backend

Express 4 + TypeScript (strict) + PostgreSQL + Prisma. This is the **foundation** other modules build on:
users, academic years, registrar sync, audit/activity logs, auth middleware, standard response format.

Everything backend lives in `backend/` and is standalone (its own `package.json`, `tsconfig.json`, `.env`).
The Vite/React frontend at the repo root is untouched.

---

## 1. Requirements

- Node.js 18.18+ (20 LTS recommended) and npm
- PostgreSQL 14+ (local install **or** Docker)
- Git, VS Code

Check in PowerShell:

```powershell
node -v
npm -v
git --version
```

## 2. Install

```powershell
cd backend
npm install
```

`npm install` also runs `prisma generate` (postinstall).

## 3. Environment setup

```powershell
Copy-Item .env.example .env
```

Open `backend/.env` and set at least:

| Variable | Notes |
|---|---|
| `DATABASE_URL` | Postgres connection string |
| `DATABASE_URL_TEST` | Optional, recommended. Used instead of `DATABASE_URL` when `NODE_ENV=test` |
| `JWT_SECRET` | 32+ random characters. Generate: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `CORS_ORIGIN` | Comma-separated allowed origins. Vite dev server = `http://localhost:3000` |
| `PORT` | Default `4000` |
| `API_PREFIX` | Default `/api/v1` |
| `JWT_EXPIRES_IN` | Default `1h` |
| `BCRYPT_ROUNDS` | Default `10` (minimum `10`) |
| `LOG_LEVEL` | `info` by default |

The server **refuses to start** if required variables are missing or invalid. `.env` is git-ignored; never commit it.

## 4. PostgreSQL setup

Optional local Docker (PowerShell, one line):

```powershell
docker run --name unisphere-pg -e POSTGRES_USER=unisphere -e POSTGRES_PASSWORD=unisphere_dev -e POSTGRES_DB=unisphere -p 5432:5432 -d postgres:16
```

Matching `.env` value:

```
DATABASE_URL="postgresql://unisphere:unisphere_dev@localhost:5432/unisphere?schema=public"
```

Create a separate test database (recommended):

```powershell
docker exec -it unisphere-pg psql -U unisphere -c "CREATE DATABASE unisphere_test;"
```

```
DATABASE_URL_TEST="postgresql://unisphere:unisphere_dev@localhost:5432/unisphere_test?schema=public"
```

Next time: `docker start unisphere-pg`.

## 5. Migrate and seed

```powershell
npx prisma migrate dev     # applies prisma/migrations to an empty DB
npm run seed               # idempotent demo data
```

Apply migrations to the **test** database too (Prisma reads `DATABASE_URL`, so override it for this one command):

```powershell
$env:DATABASE_URL = "postgresql://unisphere:unisphere_dev@localhost:5432/unisphere_test?schema=public"
npx prisma migrate deploy
Remove-Item Env:DATABASE_URL
```

> The initial migration is hand-written because it contains a **partial unique index**
> (`AcademicYear_single_active_idx`) that Prisma's schema language cannot express. It guarantees at most
> one active academic year. If a later `migrate dev` ever offers to drop that index, decline and keep it.

## 6. Run

```powershell
npm run dev        # tsx watch, auto-reload
npm run build      # prisma generate + tsc -> dist/
npm start          # node dist/server.js
npm run typecheck  # tsc --noEmit
```

Check it: <http://localhost:4000/api/v1/health>

## 7. Tests

```powershell
npm test
```

| File | Needs DB? | Checks |
|---|---|---|
| `tests/db.test.ts` | yes | `SELECT 1` succeeds |
| `tests/health.test.ts` | yes | `GET /api/v1/health` -> 200 + standard envelope |
| `tests/validation.test.ts` | yes | invalid input -> 400 + error envelope; missing token -> 401 |
| `tests/errorHandler.test.ts` | no | thrown `ApiError` -> standard error envelope |

Tests use `DATABASE_URL_TEST` when set. `validation.test.ts` creates one temporary user and deletes it afterwards; nothing else is written.

## 8. API endpoints

Base path `/api/v1`. All routes except health require `Authorization: Bearer <jwt>`.

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/health` | public | `SELECT 1` health check (503 if DB down) |
| GET | `/audit-logs` | admin | Paginated audit log (filters: `action`, `entityType`, `entityId`, `actorId`, `from`, `to`) |
| GET | `/academic-years` | any user | List (paginated) |
| GET | `/academic-years/active` | any user | Current active year (404 if none) |
| POST | `/academic-years` | admin | Create `{ name: "2027/28", startDate, endDate }` (dates `YYYY-MM-DD`) |
| PATCH | `/academic-years/:id` | admin | Update name / dates |
| PATCH | `/academic-years/:id/activate` | admin | Make this the single active year |
| POST | `/attendance/check-in/code` | student | `{ "code": "AAU-TECH-DEMO" }` |
| POST | `/attendance/check-in/manual` | event club officer or admin | `{ "eventId": "<uuid>", "studentId": "UGR/4821/15" }` or `{ "studentName": "Abebe Bikila" }` |
| GET | `/events/:eventId/attendance` | event club officer or admin | Paginated event attendance |
| GET | `/me/attendance` | any authenticated user | The user's own attendance history |
| GET | `/registrar/sync/status` | admin | Last job, last completed run, open warning count |
| GET | `/registrar/sync/history` | admin | Paginated sync jobs |
| POST | `/registrar/sync` | admin | `{ dryRun: boolean, source?: "csv" }` |
| GET | `/registrar/warnings` | admin | Paginated; filters `resolved`, `jobId`, `studentId` |
| PATCH | `/registrar/warnings/:id/resolve` | admin | `{ resolution: "Applied" \| "Dismissed", note? }` |
| POST | `/announcements` | officer/admin | Publish a club or university-wide announcement |
| GET | `/announcements` | any user | List announcements visible to the logged-in user |
| GET | `/announcements/:id` | any user | Get one visible announcement |
| GET | `/notifications` | any user | List the logged-in user's notifications |
| PATCH | `/notifications/:id/read` | any user | Mark one of the user's notifications as read |
| PATCH | `/notifications/read-all` | any user | Mark all of the user's notifications as read |
| GET | `/events?page=&pageSize=&upcoming=` | any authenticated role | Published upcoming events by default; `upcoming=false` includes past published events |
| POST | `/events` | officer of active club | `{ clubId, title, description, location, startsAt, endsAt, capacity }`; creates proposal |
| GET | `/events/:id` | authenticated; unpublished restricted to creator/admin | Event details |
| PATCH | `/events/:id` | creating officer or admin | Partial event details |
| PATCH | `/events/:id/approval` | admin | `{ decision: "approve"|"reject", note? }` |
| PATCH | `/events/:id/publish` | admin | Publish approved event |
| PATCH | `/events/:id/cancel` | creating officer or admin | Cancel event |
| POST | `/events/:id/rsvp` | student | Create confirmed RSVP or waitlist entry |
| DELETE | `/events/:id/rsvp` | student | Remove own RSVP; promote next waitlisted student |
| GET | `/facilities/requests?page=&pageSize=` | admin | List facility requests |
| POST | `/facilities/requests` | officer of active club | `{ eventId }` or `{ clubId }` with `item`, optional `details`, `quantity` |
| PATCH | `/facilities/requests/:id/decision` | admin | `{ decision: "approve"|"reject", note? }` |

All event times are ISO datetimes. Event approval and facility decisions are persisted separately. Facility requests identify exactly one event or club. Event ownership uses the existing active `ClubOfficer` assignment for the club.

Success envelope:

```json
{ "success": true, "message": "Request completed successfully", "data": {}, "meta": null }
```

Error envelope:

```json
{ "success": false, "message": "An error occurred", "error": { "code": "VALIDATION_ERROR", "details": [] }, "requestId": "uuid" }
```

Paginated lists put `{ page, pageSize, total, totalPages }` in `meta` (query: `?page=1&pageSize=20`, max 100).

### Attendance API errors

Attendance operations use stable error codes:

- `INVALID_EVENT_CODE` (404): the code does not identify an event.
- `DUPLICATE_ATTENDANCE` (409): the student is already checked in to the event.
- `EVENT_CANCELLED` (409), `EVENT_REJECTED` (409), `EVENT_NOT_CHECKIN_ELIGIBLE` (409), or `EVENT_CHECKIN_CLOSED` (409): the event cannot accept attendance.
- `AMBIGUOUS_STUDENT` (409): manual lookup matched more than one student.
- `FORBIDDEN` (403): manual check-in or event attendance listing is outside the user's authorization.

## 9. Database relationships (text ERD)

```
User 1---* AcademicYear           (createdById, updatedById; SET NULL on delete)
User 1---* AcademicYearSetting    (updatedById)
AcademicYear 1---* AcademicYearSetting   (CASCADE; unique per [academicYearId, key])
User 1---* RegistrarSyncJob       (triggeredById)
RegistrarSyncJob 1---* RegistrarSyncRecord   (CASCADE)
RegistrarSyncJob 1---* RegistrarSyncWarning  (CASCADE)
RegistrarSyncRecord 1---* RegistrarSyncWarning (recordId, SET NULL)
User 1---* RegistrarSyncWarning   (resolvedById)
Club 1---* Announcement          (clubId, CASCADE)
User 1---* Announcement           (publishedById, RESTRICT)
User 1---* Notification           (userId, CASCADE)
ActivityLog / AuditLog: standalone, append-only. actorId is NOT a FK so history survives user changes.
```

See [docs/communications-api.md](docs/communications-api.md) for announcement payloads, visibility rules, notification event helpers, and response details.

Key constraints: `User.email` unique, `User.identifier` unique (student/staff ID, links registrar data to users),
`AcademicYear.name` unique, partial unique index so only one `isActive = true` row can exist.
All timestamps are `timestamptz`, stored in UTC. Roles and statuses are Postgres enums whose values match
`src/types/unisphere.ts` (`student | officer | admin`, `Active | Inactive`).

## 10. Auth interfaces

There is **no login endpoint yet** (another teammate's feature). Until then:

```powershell
npm run dev:token -- admin      # or officer / student / an email
```

prints a ready-to-use `Authorization: Bearer ...` value for a seeded user. It is disabled in production.

Using the middleware in a route:

```ts
import { authenticate } from '../../middleware/authenticate';
import { authorize, requireAdmin, requireOfficer, requireStudent } from '../../middleware/authorize';

router.use(authenticate);                                  // every route below needs a valid JWT
router.get('/mine', requireStudent, handler);              // students only
router.post('/', requireOfficer, handler);                 // officers only
router.delete('/:id', requireAdmin, handler);              // admins only
router.patch('/:id', authorize('officer', 'admin'), handler); // several roles
```

- `authenticate` verifies the JWT (HS256), reloads the user from the DB, rejects missing users (401) and inactive users (403 `ACCOUNT_INACTIVE`), then sets `req.user = { id, email, role }`.
- `authorize(...roles)` is an **exact** match. `requireOfficer` does not let admins through.
- `signAccessToken(user)` (in `authenticate.ts`) creates tokens. The future login endpoint should call it after `bcrypt.compare`.
- Never return `passwordHash`: always use `select`, or strip it before responding.

## 11. How to add a new module (worked example)

Use `src/modules/academic-years/` as the template. Say you own **clubs**:

**Step 1. Prisma model** (in `prisma/schema.prisma`; UUID PK, timestamptz, indexes):

```prisma
model Club {
  id        String   @id @default(uuid()) @db.Uuid
  name      String   @unique
  createdAt DateTime @default(now()) @db.Timestamptz(3)
  updatedAt DateTime @updatedAt @db.Timestamptz(3)
}
```

Then run `npx prisma migrate dev --name add_club` (see section 12).

**Step 2. Create the folder** `src/modules/clubs/` with three files (no repository/types files):

`clubs.schema.ts` (zod validation):

```ts
import { z } from 'zod';
import { paginationQuerySchema } from '../../utils/apiResponse';

export const idParamSchema = z.object({ id: z.string().uuid() });
export const listClubsQuerySchema = paginationQuerySchema;
export const createClubSchema = z.object({ name: z.string().trim().min(2).max(120) }).strict();
export type CreateClubInput = z.infer<typeof createClubSchema>;
```

`clubs.service.ts` (all business logic; transaction + audit for writes):

```ts
import { prisma } from '../../db/client';
import { buildPaginationMeta, paginationArgs, type PaginationQuery } from '../../utils/apiResponse';
import { auditContext, recordAudit } from '../../utils/audit';
import type { CreateClubInput } from './clubs.schema';

type Ctx = ReturnType<typeof auditContext>;

export async function listClubs(q: PaginationQuery) {
  const [items, total] = await Promise.all([
    prisma.club.findMany({ orderBy: { name: 'asc' }, ...paginationArgs(q) }),
    prisma.club.count(),
  ]);
  return { items, meta: buildPaginationMeta(q.page, q.pageSize, total) };
}

export async function createClub(input: CreateClubInput, ctx: Ctx) {
  return prisma.$transaction(async (tx) => {
    const club = await tx.club.create({ data: { name: input.name } });
    await recordAudit(
      { ...ctx, action: 'club.create', entityType: 'Club', entityId: club.id, metadata: { name: club.name } },
      tx, // same transaction: audit row commits or rolls back with the change
    );
    return club;
  });
}
```

`clubs.routes.ts` (thin: auth -> validate -> call service -> `sendSuccess`):

```ts
import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { requireAdmin } from '../../middleware/authorize';
import { validateRequest } from '../../middleware/validateRequest';
import { sendSuccess, type PaginationQuery } from '../../utils/apiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { auditContext } from '../../utils/audit';
import { createClubSchema, listClubsQuerySchema, type CreateClubInput } from './clubs.schema';
import { createClub, listClubs } from './clubs.service';

const router = Router();
router.use(authenticate);

router.get('/', validateRequest({ query: listClubsQuerySchema }), asyncHandler(async (req, res) => {
  const { items, meta } = await listClubs(req.query as unknown as PaginationQuery);
  sendSuccess(res, items, { meta });
}));

router.post('/', requireAdmin, validateRequest({ body: createClubSchema }), asyncHandler(async (req, res) => {
  sendSuccess(res, await createClub(req.body as CreateClubInput, auditContext(req)), { statusCode: 201 });
}));

export default router;
```

**Step 3. Register the router** in `src/routes/index.ts`:

```ts
import clubsRouter from '../modules/clubs/clubs.routes';
// ...
router.use('/clubs', clubsRouter);
```

**Step 4.** Run `npm run typecheck`, try it with `npm run dev:token`, add tests if you like, commit.

Rules of thumb: throw `ApiError` for expected failures (`ApiError.notFound()`, `.conflict()`, ...); always wrap
async handlers in `asyncHandler`; always respond through `sendSuccess`; audit every mutation with `recordAudit`.

## 12. How to add a migration

1. Edit `prisma/schema.prisma`.
2. Create and apply the migration:

   ```powershell
   npx prisma migrate dev --name <short_snake_case_name>
   ```

   This generates `prisma/migrations/<timestamp>_<name>/migration.sql`, applies it and regenerates the client. **Commit the new folder.**
3. If your tables need demo data, add it to `prisma/seed.ts` using `upsert` / find-then-create so it stays idempotent, then run `npm run seed`.
4. Teammates pull and run `npx prisma migrate dev`. Production/CI uses `npx prisma migrate deploy`.
5. Never edit a migration that has already been merged; add a new one instead.
6. Prisma cannot express partial indexes or check constraints. Add those by hand inside the migration SQL
   (`npx prisma migrate dev --create-only --name <name>`, edit the file, then run `npx prisma migrate dev`).

## 13. Registrar sync and the CSV provider

There is no real AAU registrar API in this project, and none is invented. A `RegistrarProvider` interface
(`registrar.schema.ts`) is implemented by `CsvRegistrarProvider` (`csvProvider.ts`), which reads
`prisma/sample-registrar.csv`:

```
studentId,fullName,department,status,email
UGR/4821/15,Abebe Bikila,Computer Science,Enrolled,abebe.bikila@aau.edu.et
```

`status` is `Enrolled`, `Graduated` or `Withdrawn`. Students are matched to users by `User.identifier`.

Checks per student: **missing student** (no local account), **department mismatch**, **graduated but still active**,
**withdrawn but still active**.

- **Dry run** (`{ "dryRun": true }`): compares and returns the findings; stores only a job summary + audit entry.
- **Real run** (`{ "dryRun": false }`): also stores the registrar records and warnings. Warnings already open for the same student and type are not duplicated.
- Neither mode changes any user. Only an admin resolving a warning as `Applied` deactivates a user (soft, never deleted) or copies the registrar department. `Dismissed` changes nothing. Admin accounts are never deactivated this way. Every sync and resolution is written to the audit log.

**Replacing the CSV provider with a real integration**

1. Create e.g. `src/modules/registrar-sync/aauApiProvider.ts` implementing `RegistrarProvider`
   (`name` + `fetchStudents(): Promise<RegistrarStudent[]>`). Validate every row with `registrarStudentSchema`
   and throw `RegistrarProviderError` for upstream problems.
2. In `registrar.service.ts`, register it: `const providers = { csv: ..., aau: () => new AauApiProvider() }`.
3. In `registrar.schema.ts`, extend the enum: `source: z.enum(['csv', 'aau']).optional()`.
4. Add the new credentials/URL to `env.ts` and `.env.example`. No other code changes.

## 14. Demo seed credentials (development only)

| Role | Email | Password |
|---|---|---|
| student | `abebe.bikila@aau.edu.et` | `Student@12345` |
| officer | `dawit.mekonnen@aau.edu.et` | `Officer@12345` |
| admin | `tigist.tadesse@aau.edu.et` | `Admin@12345` |

The seed refuses to run when `NODE_ENV=production`. Passwords are stored only as bcrypt hashes.
Seed also creates academic years `2025/26` (inactive) and `2026/27` (active).
The sample CSV is designed so a sync against these users produces warnings (department mismatch for Abebe,
graduated-but-active for Dawit, plus missing students).

## 15. Try it quickly (PowerShell)

```powershell
npm run dev:token -- admin          # copy the token after "Bearer "
$h = @{ Authorization = "Bearer PASTE_TOKEN_HERE" }

Invoke-RestMethod http://localhost:4000/api/v1/health
Invoke-RestMethod http://localhost:4000/api/v1/academic-years/active -Headers $h
Invoke-RestMethod -Method Post http://localhost:4000/api/v1/registrar/sync -Headers $h -ContentType 'application/json' -Body '{"dryRun":true}'
Invoke-RestMethod http://localhost:4000/api/v1/audit-logs -Headers $h
```

---

## 16. Design decisions

- **Layout.** `src/config` holds env and logger setup. `src/db/client.ts` is the single Prisma client. `src/middleware`, `src/modules` and `src/routes` follow the agreed structure. `src/utils` and `src/types` hold shared helpers (response envelope, `ApiError`, audit) that every module reuses. `prisma/` sits at `backend/prisma` because that is where the Prisma CLI expects the schema, migrations and seed.
- **Thin routes, logic in services.** Routes only handle auth, validation and the response. Business rules live in `*.service.ts`. There is no repository layer, to keep things small.
- **One response format** (`sendSuccess` / `sendError`) and one error path (`ApiError` -> `errorHandler`). Modules never build responses by hand.
- **Validation with zod** via `validateRequest`; invalid input always returns 400 `VALIDATION_ERROR`.
- **Database rules live in the database.** UUID keys, foreign keys, unique email/identifier, Postgres enums matching the frontend values, `timestamptz` in UTC, and a **partial unique index** so only one academic year can be active (backed up by a transaction in the service).
- **Hand-written first migration.** Prisma cannot express partial indexes, so `20260101000000_init` includes that index in raw SQL. Keep it when generating later migrations.
- **Passwords** are stored only as bcrypt hashes (cost >= 10). `passwordHash` is never returned by any endpoint and is redacted in logs and audit metadata.
- **Audit logging is append-only.** `recordAudit(entry, tx)` can join a transaction so the audit row commits or rolls back with the change. There are no update or delete endpoints for logs.
- **Registrar sync never acts on its own.** Syncs only create warnings. A user is deactivated or updated only when an admin resolves a warning as `Applied`, and users are never deleted.
- **Registrar tools are admin-only**, because the frontend has no `registrar` role.
- **Auth.** `authenticate` re-reads the user from the database on every request, so deactivating a user takes effect immediately instead of when their token expires.

## 17. Current status and next steps

Done: foundation tables, auth middleware, health, audit logs, academic years, registrar sync (CSV), clubs, memberships, communications, tests, docs.

Not done / for the team:
1. **Login endpoint** (`POST /api/v1/auth/login`: check email, `bcrypt.compare`, return `signAccessToken(user)`). Until it exists use `npm run dev:token -- admin`.
2. **Feature modules** (events, attendance, facilities, etc.). Copy the `academic-years` pattern (section 11) and register in `src/routes/index.ts`.
3. **Real registrar integration**, replacing the CSV provider (section 13).
4. **Frontend wiring**: call `http://localhost:4000/api/v1` from the React app (CORS already allows `http://localhost:3000`).

## 18. Team workflow

- Branch per feature (`feat/<module>`), open a pull request, get a review before merging.
- Only add new migrations; never edit a migration that is already merged.
- If two people create migrations at the same time, the second to merge pulls `main`, runs `npx prisma migrate dev` and resolves any schema conflict before merging.
- Run `npm run typecheck` and `npm test` before opening a PR.
- Never commit `.env`.
