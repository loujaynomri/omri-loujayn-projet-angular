# Moderation update: reports + administrator

Unzip at the ROOT of your repo (files land in backend/ and frontend/). Same paths = replace.

## What it adds
- Readers can REPORT a board, a picture of a board, a board comment, a book comment or a collection:
  a dialog with a reason list + a box for a few words ("Something else" needs a few words).
  One open report per reader and content, 20 a day, never on your own content, only on public content.
- Administrator pages (admin only): /admin (numbers + reports to decide) and /admin/books (add / edit / delete books).
  A report is decided with "Remove content" (deletes it and closes every open report about it) or "Dismiss". An optional note is kept.
  Every report keeps a snapshot of the content, so it can still be read after it was removed.
- The administrator has no library, challenge, collections, boards, comments, likes or reports of his own
  (API answers 403, the sidebar hides them). He can still delete a board / collection / comment (moderation).
- The administrator lands on /admin after logging in.

## Database
Nothing to run: migrate.js upgrades the existing table "reports" at start-up (board_id becomes optional and loses its
foreign key, new columns for the type of content, the reason, a snapshot and the decision; "closed" becomes "resolved").
Also works on a fresh database. database/init/01-schema.sql is NOT touched.

## NEW files
backend/src/routes/reports.js, routes/admin.js, services/reportService.js, validators/report.js
frontend: core/report.service.ts, core/admin.service.ts (+ 2 specs), shared/report-button.component.ts, shared/report-categories.ts,
          pages/admin/ (admin-reports.page, admin-books.page, admin-tabs.component)

## Files that REPLACE yours (additive edits; if you changed them since, merge by hand)
backend: server.js (2 mounts), middleware/auth.js (requireReader), routes/boards|collections|books|library|challenges|me.js (requireReader on write routes),
         services/migrate.js (reports upgrade), swagger.js (2 tags)
frontend: app.routes.ts, core/guards.ts (readerGuard), core/models.ts, core/board.service.ts (deleteBoard), layout/navbar.component.ts,
          shared/ board, board-comments, book-comments, like-button, pages/ book-detail (html), collections, collection-detail, login, settings (html)

## After copying
docker compose up --build
Log in with the admin account (admin@curio.local from the seed) to see the new pages.
