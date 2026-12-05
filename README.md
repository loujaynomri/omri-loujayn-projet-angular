# Curio de Literatura
*A cabinet of stories & curiosities.*

> Read. Remember. Collect. Connect.

Curio is a literary curation platform: discover books, track your reading, build a personal board for each book
(quotes, moodboard, Spotify soundtrack) and share collections with a community of readers.

Individual project for the Angular module (Angular + REST API + Swagger + Docker).

## Screenshots
_TODO (Day 7)_

## Features and user roles
_TODO_ (guest, reader, admin)

## Tech stack
- Frontend: Angular
- Backend: Node.js / Express, documented with Swagger UI
- Database: MySQL 8.0
- Deployment: Docker Compose (Nginx for the frontend)

## Architecture and database
_TODO: architecture diagram and ER diagram (docs/)_

## Prerequisites
- Docker Desktop (running)

## How to launch
```bash
cp .env.example .env        # then edit the passwords
docker compose up --build
```

| What | URL |
|---|---|
| Application | http://localhost:4200 |
| REST API | http://localhost:5000/api |
| Swagger UI | http://localhost:5000/swagger |

_(ports to be confirmed once the backend and frontend are added)_

## Swagger UI
_TODO: screenshot (Day 7)_

## Tests
_TODO_

## Git workflow and project board
_TODO: feature branches, Pull Requests, GitHub Projects board_

## Sources and credits
- Book data: Goodbooks-10k (https://github.com/zygmuntz/goodbooks-10k), extended version: https://github.com/malcolmosh/goodbooks-10k-extended
- Book covers: Open Library (to be confirmed)
- Music: Spotify embeds

## Troubleshooting
- If the database tables are missing, the init scripts only run on the first start. Reset with `docker compose down -v` then `docker compose up --build` (**this deletes the database and uploaded images**).
