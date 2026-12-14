# Reading challenge update: what is in this zip

Unzip at the ROOT of your repo (files land in backend/ and frontend/). Same paths = replace.

## New files (nothing to merge)
backend/src/routes/challenges.js, services/challengeService.js, validators/challenge.js
frontend/src/app/core/challenge.service.ts (+ .spec.ts)
frontend/src/app/shared/: challenge-goal, challenge-pack, challenge-achievements, next-read-picker, challenge-text (+ .spec.ts)
frontend/src/app/pages/challenge/

## Files that REPLACE yours (small additive edits; if you changed them since, merge by hand)
backend/server.js ............ 1 line: app.use('/api/me/challenges', ...)
backend/src/services/migrate.js .. creates the table reading_goals if it is missing
backend/src/swagger.js ....... tag "Challenges" + schema "Challenge"
frontend/src/app/core/models.ts .. Challenge interfaces appended at the end
frontend/src/app/app.routes.ts .. route /challenge
frontend/src/app/layout/navbar.component.ts .. "Challenge" menu entry

## After copying
- No SQL file to run: restart the API, migrate.js creates reading_goals by itself (also on a fresh database).
- docker compose up --build
