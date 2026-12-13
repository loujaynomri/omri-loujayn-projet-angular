<div align="center">

<img src="frontend/public/img/books-glasses.png" alt="Curio de Literatura" width="160" />

# Curio de Literatura

### *A cabinet of stories & curiosities.*

**Read. Remember. Collect. Connect.**

![Angular](https://img.shields.io/badge/Angular-22-DD0031?logo=angular&logoColor=white)
![Node](https://img.shields.io/badge/Node.js-22-5FA04E?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?logo=mysql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)
![OpenAPI](https://img.shields.io/badge/OpenAPI-3.0%20·%2066%20endpoints-6BA539?logo=swagger&logoColor=white)

*Individual project for the **Angular Development** module (ICE4), by **Loujayn Omri**.*

</div>

---

Curio is a literary curation platform. You **discover** books, **track** your reading, build a personal **board** for every book you read (favourite quotes, a moodboard, a Spotify soundtrack), gather books into themed **collections**, and **share** it all with a community of readers.

Think of it as a reading journal, a scrapbook and a playlist, all in one place.

## Table of contents

1. [Features](#-features)
2. [Quick start (one command)](#-quick-start-one-command)
3. [Access URLs and demo accounts](#-access-urls-and-demo-accounts)
4. [Screenshots](#-screenshots)
5. [Architecture and database](#-architecture-and-database)
6. [Angular principles, and where to find them](#-angular-principles-and-where-to-find-them)
7. [REST API and Swagger UI](#-rest-api-and-swagger-ui)
8. [Docker setup](#-docker-setup)
9. [Tests](#-tests)
10. [Development without Docker](#-development-without-docker)
11. [Project organisation and Git workflow](#-project-organisation-and-git-workflow)
12. [Roadmap](#-roadmap)
13. [Sources and credits](#-sources-and-credits)
14. [Troubleshooting](#-troubleshooting)

---

## ✨ Features

### Three kinds of users

| Role | What they can do |
|---|---|
| **Guest** | Browse and search the catalogue (≈ 485 books, filters by genre, author, year range and minimum rating, shareable through the URL), open a book page, visit an author page, explore the community's public boards and collections, and public reader profiles |
| **Reader** | Everything a guest can do, plus: build a personal library, rate and review, set reading dates, create a board per book, like and comment, create collections, customise the profile and the theme |
| **Admin** | Everything a reader can do, plus: add, edit and delete books in the catalogue, and moderate comments, boards and collections (through the API / Swagger UI) |

### The library

- Three shelves: **Want to read**, **Currently reading**, **Read**.
- Star rating and a written review for every book.
- **Month folders**: finished books are filed in one folder per month (`/library/read/2026/03`), with a year selector.
- **Partial dates**: you may only remember *the month* you finished a book, and Curio accepts that.

### The Book Board

Every book on the *Reading* or *Read* shelf gets its own board:

- **Quotes** with page number, personal note and a card style.
- **Moodboard**: upload up to 6 pictures (jpg, png or webp, 2 MB max each).
- **Soundtrack**: paste a Spotify track, album or playlist link. Curio fetches the title and cover, and tints the card with the main colour of the album art.
- **Public or private**, with comments that can be switched off.

### Collections

Themed lists of books, like *Books for Autumn* or *Dark Academia*:

- Create, edit and delete collections. Each one has a title, a description, an optional cover picture and a visibility (public or private).
- **Add books** from the catalogue (live search on the collection page) or straight from any **book page** with the *Add to a collection* button, which can also start a new collection on the spot.
- **Reorder** the books (they are shown in numbered order, like books on a plank) and remove them.
- A book can belong to several collections, but only once to the same one.
- Public collections have **likes**, appear in the **Community** page (Collections tab), on the **Collections** page and on the owner's **public profile**.
- Empty collections stay out of the public lists until they contain a first book.

### Community

- Public boards and public collections from other readers, with **likes** (and **comments** on boards).
- Public reader profiles. Each reader decides which shelves are visible.
- Comments on book pages, and an author page with a short bio and photo from Wikipedia.

### Small details that make it feel finished

- Light and dark theme, remembered in the browser.
- Confirmation pop-up inside the app (no browser `confirm()` box) before every deletion.
- Toast notifications and a friendly 404 page.
- Lazy-loaded pages, so the first download stays small.

### Business rules enforced (front and back)

- A book appears only once per library.
- A reading or finishing date cannot be in the future, nor before the book's publication year.
- The finish date cannot be before the start date.
- Setting a finish date on a *Currently reading* book moves it to *Read*.
- A board exists only while the book is on the *Reading* or *Read* shelf. Removing the book removes the board.
- Only the owner of a comment, the owner of the board, or an admin can delete it.
- A collection holds at most 100 books, and a reader can have at most 50 collections.
- Only the owner can edit a collection or change its books. The owner or an admin can delete it.
- A private collection behaves as if it did not exist (404) for everyone except its owner.

---

## 🚀 Quick start (one command)

**Prerequisites:** [Docker Desktop](https://www.docker.com/products/docker-desktop/) (running) and Git.

```bash
git clone https://github.com/loujaynomri/omri-loujayn-projet-angular.git
cd omri-loujayn-projet-angular
docker compose up --build
```

That is all. No `.env` file is required: every variable has a development default.

On the **first start** the database is created and filled automatically with **485 books, 310 authors and 25 genres**, and two demo accounts are created.

**Optional:** to change passwords, ports or the JWT secret:

```bash
cp .env.example .env      # Linux / macOS
copy .env.example .env    # Windows
```

To stop everything: `docker compose down` (add `-v` to also erase the database and uploaded images).

---

## 🔗 Access URLs and demo accounts

| Service | URL |
|---|---|
| **Application (Angular)** | http://localhost:4200 |
| **REST API** | http://localhost:5000/api |
| **Swagger UI** | http://localhost:5000/swagger (also at http://localhost:4200/swagger) |
| **OpenAPI JSON** | http://localhost:5000/swagger.json |
| MySQL (from your machine) | `localhost:3307` |

| Account | E-mail | Password | Username |
|---|---|---|---|
| Admin | `admin@curio.local` | `Admin123!` (or `ADMIN_PASSWORD` from `.env`) | `admin` |
| Reader (demo) | `reader@curio.local` | `Reader123!` | `demo_reader` |

> These are development credentials for the demo. Change them in `.env` for anything else.

---

## 📸 Screenshots

> Replace each image by a real capture (see `docs/screenshots/`).

| Discover | Book page |
|---|---|
| ![Discover](docs/screenshots/discover.png) | ![Book page](docs/screenshots/book-detail.png) |

| My library | Month folders |
|---|---|
| ![Library](docs/screenshots/library.png) | ![Month folders](docs/screenshots/month-folders.png) |

| Book board | Community |
|---|---|
| ![Board](docs/screenshots/board.png) | ![Community](docs/screenshots/community.png) |

| Collections | A collection |
|---|---|
| ![Collections](docs/screenshots/collections.png) | ![Collection detail](docs/screenshots/collection-detail.png) |

| Settings (dark theme) | Reader profile |
|---|---|
| ![Settings](docs/screenshots/settings-dark.png) | ![Profile](docs/screenshots/profile.png) |

---

## 🏗 Architecture and database

```mermaid
flowchart LR
    B([Browser])
    subgraph Docker Compose
        F["frontend<br/>Angular + Nginx"]
        A["backend<br/>Node.js / Express<br/>JWT · Swagger UI"]
        D[("db<br/>MySQL 8.0")]
        U[/"uploads volume<br/>(moodboard images)"/]
    end
    B -- ":4200" --> F
    F -- "/api/*, /uploads/*" --> A
    B -. ":5000/swagger" .-> A
    A -- "mysql2" --> D
    A --- U
```

| Layer | Technology | Role |
|---|---|---|
| Frontend | Angular 22 (standalone components, Signals, reactive forms) | User interface, served by **Nginx**, which also forwards `/api`, `/swagger` and `/uploads` to the API |
| API | Node.js 22, Express 4, JWT, bcrypt, Multer, swagger-jsdoc | Business rules, security, file uploads, OpenAPI documentation |
| Database | MySQL 8.0 | Books, users, libraries, boards. Schema and seed run automatically on first start |
| Containers | Docker, Docker Compose | One-command launch, with a healthcheck so the API waits for MySQL |

### Entity-relationship diagram

```mermaid
erDiagram
    USERS ||--o{ USER_BOOKS : "owns"
    BOOKS ||--o{ USER_BOOKS : "is shelved in"
    AUTHORS ||--o{ BOOKS : "writes"
    BOOKS }o--o{ GENRES : "book_genres"
    USER_BOOKS ||--o| BOARDS : "has at most one"
    BOARDS ||--o{ QUOTES : "contains"
    BOARDS ||--o{ BOARD_IMAGES : "contains"
    BOARDS ||--o{ SOUNDTRACKS : "contains"
    BOARDS ||--o{ BOARD_COMMENTS : "receives"
    BOARDS ||--o{ BOARD_LIKES : "receives"
    USERS ||--o{ BOARD_COMMENTS : "writes"
    USERS ||--o{ BOARD_LIKES : "gives"
    USERS ||--o{ BOOK_COMMENTS : "writes"
    BOOKS ||--o{ BOOK_COMMENTS : "receives"
    USERS ||--o{ COLLECTIONS : "curates"
    COLLECTIONS }o--o{ BOOKS : "collection_books"
    COLLECTIONS ||--o{ COLLECTION_LIKES : "receives"
    USERS ||--o{ COLLECTION_LIKES : "gives"

    USERS { int id PK "username, email, password_hash, role, bio, avatar_path" }
    BOOKS { int id PK "title, author_id FK, description, isbn, publication_year, cover_url" }
    USER_BOOKS { int id PK "user_id FK, book_id FK, status, rating, review, start_date, finish_date" }
    BOARDS { int id PK "user_book_id FK UNIQUE, title, visibility, comments_enabled" }
    COLLECTIONS { int id PK "user_id FK, title, description, cover_url, visibility" }
```

Key design choices:

- `user_books` has a **unique (user, book)** key: a book is shelved once per reader.
- `boards.user_book_id` is **UNIQUE**: at most one board per reader per book.
- `collection_books` is the **many-to-many** junction between collections and books (primary key = collection + book), with a `display_order` column for the numbered order.
- Foreign keys use `ON DELETE CASCADE`, so deleting a library entry cleans its board, quotes, images and soundtracks.
- A month-only date is stored as the 1st (start) or last day (finish) of the month, with a `precision` column (`day` / `month`).

The full schema is in [`database/init/01-schema.sql`](database/init/01-schema.sql).

---

## 🅰️ Angular principles, and where to find them

| Required principle | Where to find it |
|---|---|
| **Reusable components** (`input()` / `output()` / `@Input`) | `shared/`: `book-card`, `star-rating`, `like-button`, `cover`, `avatar`, `board-card`, `collection-card`, `quote-card`, `playlist-card`, `filter-panel`, `month-year-picker`… (e.g. `like-button` emits `changed` and works for boards *and* collections through its `kind` input, `star-rating` takes the rating as input) |
| **Control-flow directives** | `@if`, `@for`, `@switch` across the templates (e.g. [`discover.page.html`](frontend/src/app/pages/discover/discover.page.html), [`settings.page.html`](frontend/src/app/pages/settings/settings.page.html)) |
| **Custom pipes** | [`shared/pipes.ts`](frontend/src/app/shared/pipes.ts): `ratingLabel` (4.3 → "Loved it"), `compactNumber` (4942365 → "4.9M"), `readingStatus`, `readDate` ("2026-03" → "March 2026") |
| **Services and dependency injection** | [`core/`](frontend/src/app/core): `BookService`, `LibraryService`, `BoardService`, `CollectionService`, `AuthService`, `AccountService`, `ReaderService`, `SpotifyService`, `WikipediaService`, `ThemeService`, `ToastService`, `ConfirmService`, all injected with `inject()` |
| **Routing and route parameters** | [`app.routes.ts`](frontend/src/app/app.routes.ts): `/books/:id`, `/boards/:id`, `/authors/:name`, `/profile/:username`, `/collections/:id`, `/library/read/:year/:month`; lazy loading with `loadComponent`; `withComponentInputBinding()` hands route parameters to components as inputs |
| **Reactive forms and custom validators** | Login, register, settings, entry editor, filters, comments, collection form. Validators in [`shared/validators.ts`](frontend/src/app/shared/validators.ts): `passwordStrength`, `fieldsMatch`, `rangeOrder`, `dateOrder`, `dateRange`, `optionalHttpUrl` |
| **HttpClient, full CRUD** | Books (admin CRUD), library entries, boards, quotes, soundtracks, images, comments, likes, **collections** (create, edit, delete, add / remove / reorder books): see the `core/*.service.ts` files |
| **State management with Signals** | `signal()` / `computed()` in services (e.g. `AuthService.isAdmin`, `LibraryService`) and in components |
| **Unit tests** | 16 spec files, 72 test cases: see [Tests](#-tests) |
| **Bonus: Guards** | [`core/guards.ts`](frontend/src/app/core/guards.ts): `authGuard` (redirects to `/login?returnUrl=…`), `guestGuard`, `adminGuard` |
| **Bonus: Interceptors** | [`core/interceptors.ts`](frontend/src/app/core/interceptors.ts): `authInterceptor` adds the JWT to every `/api` call; `errorInterceptor` shows a toast on network or server errors and logs out on an expired session |

---

## 📖 REST API and Swagger UI

**66 endpoints, every one documented** in OpenAPI 3.0 (description, parameters, request body, response codes, schemas). Protected routes show a padlock. To try them: `POST /api/auth/login`, copy the token, click **Authorize**, paste it.

![Swagger UI](docs/screenshots/swagger.png)

| Tag | Endpoints | Access |
|---|---:|---|
| Health | 1 | public |
| Auth | 3 | register, login, who am I |
| Books | 12 | read: public. Create / update / delete: **admin**. Book comments: logged-in readers |
| Genres | 1 | public |
| Library | 8 | reader (own library only) |
| Boards | 4 | owner (private boards), public boards readable by all |
| Quotes, Soundtracks, Images | 9 | board owner |
| Community | 7 | public boards, likes, comments |
| **Collections** | 11 | read public ones: everyone. Create, edit, fill, reorder: owner. Delete: owner or admin. Likes: logged-in readers |
| Readers | 3 | public profiles, shelves and collections (respecting each reader's privacy settings) |
| Spotify | 1 | title, cover and colour of a Spotify link |
| Account | 6 | reader (username, e-mail, password, bio, privacy, delete account) |

The documentation is written next to the code, as JSDoc comments in [`backend/src/routes/`](backend/src/routes), and assembled in [`backend/src/swagger.js`](backend/src/swagger.js).

---

## 🐳 Docker setup

| File | Purpose |
|---|---|
| [`docker-compose.yml`](docker-compose.yml) | 3 services: `db`, `backend`, `frontend`. The API waits for MySQL (`healthcheck`). Named volumes keep the database and the uploads |
| [`frontend/Dockerfile`](frontend/Dockerfile) | **Multi-stage**: Node 22 builds Angular, then Nginx serves the result |
| [`backend/Dockerfile`](backend/Dockerfile) | Node 22 Alpine, production dependencies only |
| [`frontend/nginx.conf`](frontend/nginx.conf) | Serves Angular, falls back to `index.html` for Angular routes, proxies `/api`, `/swagger`, `/uploads` |
| [`database/init/`](database/init) | `01-schema.sql` and `02-seed.sql`: run automatically the first time MySQL starts |
| [`.dockerignore`](.dockerignore) (root, frontend, backend) | Keeps images small |
| [`.env.example`](.env.example) | Template of every variable. **No secret is committed** |

---

## 🧪 Tests

```bash
cd frontend
npm install
npx ng test --watch=false
```

16 spec files, 72 test cases (Vitest through the Angular CLI):

- **Services** with `HttpTestingController`: `AuthService`, `BookService`, `LibraryService`, `BoardService`, `CollectionService`, `ConfirmService`, `ThemeService`.
- **Component**: `BookCardComponent`.
- **Pure logic**: custom pipes, custom validators (including `optionalHttpUrl`), partial dates, month folders, filters, Spotify link parsing, author facts.

---

## 🛠 Development without Docker

```bash
# 1. Database: a local MySQL 8 with the schema and seed from database/init/
# 2. API (variables DB_*, JWT_SECRET... in a .env at the repo root)
cd backend && npm install && npm run dev

# 3. Frontend (calls to /api are proxied to http://localhost:5000, see proxy.conf.json)
cd frontend && npm install && npm start
```

---

## 🗂 Project organisation and Git workflow

```
omri-loujayn-projet-angular/
├── README.md
├── docker-compose.yml
├── .env.example
├── frontend/            Angular + Dockerfile + nginx.conf
│   └── src/app/
│       ├── core/        services, guards, interceptors
│       ├── shared/      reusable components, pipes, validators
│       ├── layout/      navbar, footer, toasts, confirm dialog
│       └── pages/       discover, book-detail, board, library, community, settings…
├── backend/             Express API + Dockerfile
│   └── src/             routes, services, validators, middleware, swagger.js
├── database/init/       schema + seed (run by MySQL on first start)
├── docs/                design documents and screenshots
├── rapport/             report (PDF)
└── presentation/        slides
```

**Project management**

- GitHub Projects Kanban: **[Suivi du projet - Curio de Literatura](https://github.com/users/loujaynomri/projects/1)** (Backlog, À faire, En cours, En revue, Terminé), one Issue per task.
- One branch per feature (`feature/library`, `feature/book-board`, `feature/community`…), merged through a Pull Request that closes its Issue.
- Regular commits, with clear messages, throughout the project.

---

## 🧭 Roadmap

Planned, not implemented yet:

- Reading challenges with a progress ring (the table exists in the schema, the API and the page do not)

---

## 🙏 Sources and credits

- Book data: [Goodbooks-10k](https://github.com/zygmuntz/goodbooks-10k) and its [extended version](https://github.com/malcolmosh/goodbooks-10k-extended), plus a hand-picked list of trending titles.
- Covers: [Open Library Covers API](https://openlibrary.org/dev/docs/api/covers).
- Author photo and bio: [Wikipedia REST API](https://en.wikipedia.org/api/rest_v1/).
- Music: Spotify oEmbed (no key required).
- Skeletons generated with [Angular CLI](https://angular.dev/tools/cli).
- Documentation: [Angular](https://angular.dev), [Express](https://expressjs.com), [swagger-jsdoc](https://github.com/Surnet/swagger-jsdoc), [MySQL](https://dev.mysql.com/doc/).
- Libraries: `express`, `mysql2`, `jsonwebtoken`, `bcryptjs`, `multer`, `cors`, `dotenv`, `swagger-ui-express`, `swagger-jsdoc`, `jpeg-js`.
- Fonts: Fraunces, Bricolage Grotesque, Caprasimo (via Fontsource).
- Month-folder images: created by the author. <!-- TODO: add the source of the avatars and textures (made by you? a free pack? give the link) -->
- **AI assistance:** Claude (Anthropic) was used to help with parts of the code and documentation. All of the code was reviewed, tested and can be explained by the author.

---

## 🩹 Troubleshooting

| Problem | Fix |
|---|---|
| Tables are missing or the data looks wrong | The SQL scripts only run on the **first** start. Reset with `docker compose down -v`, then `docker compose up --build` (**this erases the database and the uploads**) |
| A port is already in use (4200, 5000, 3307) | Change `FRONTEND_PORT`, `BACKEND_PORT` or `DB_PORT_HOST` in `.env` |
| The API restarts while MySQL boots | Normal for a few seconds: the API waits for the database healthcheck |
| `docker compose` is not recognised | Update Docker Desktop (Compose v2 is required) |
