# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

- Presentation tier decision: Connect `Activities`, `Teams`, `Leaderboard`, and `Workouts` in `octofit-tracker/frontend/src/components` to the relative `/api/*` endpoints via `getJson`, rendering accessible loading (`role="status"`), empty, and error (`role="alert"`) states.
- Logic tier decision: Centralize validation, persistence, and error handling in `octofit-tracker/backend/src/services/octofitService.ts`, returning deliberate 4xx errors (`400`/`404`) for invalid IDs, missing fields, or unknown records instead of 500 cast errors.
- Data tier decision: Enforce required fields and validation rules in Mongoose schemas (`User`, `Team`, `Activity`, and `Workout`), keeping `occurredAt` required without a schema default on `Activity` so missing dates fail validation as expected.
- Activity tracking approach: Validate `userId` and `teamId` as ObjectIds and verify both documents exist before computing `points` from `minutes` and assigning `occurredAt` at creation time.
- Team management approach: Require non-empty `name` and `mascot` fields, validate each member ID as a valid ObjectId, and return created/listed teams preserving `name`, `mascot`, and `members`.
- Leaderboard approach: Aggregate `points` per team across stored activities, sort descending by `totalPoints` (tie-break by `teamName`), and assign a 1-based `rank` to each entry.
- Workout suggestions approach: Look up the user by normalized email (returning `404` if not found), derive focus from the user's `fitnessGoal` and recent activity types, and return matching workouts with a descriptive `reason`.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend` (5/5 passing; verifies Mongoose schema validation and idempotent seeding).
- API command: `npm run test:api --prefix octofit-tracker/backend` (4/4 passing; verifies `/api/activities`, `/api/teams`, `/api/leaderboard`, and `/api/workouts/suggestions/:userEmail` contracts and error handling).
- Frontend command: `npm test --prefix octofit-tracker/frontend` (15/15 passing; verifies data rendering, user-specific workout requests, loading states, empty states, and `role="alert"` error states).
- Backend build command: `npm run build --prefix octofit-tracker/backend` (verifies TypeScript compilation of the Express backend).
- Frontend build command: `npm run build --prefix octofit-tracker/frontend` (verifies `tsc --noEmit && vite build` succeeds cleanly).
