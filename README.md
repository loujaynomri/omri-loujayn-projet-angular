<div align="center">

<img src="frontend/public/favicon.svg" alt="Curio de Literatura" width="120" />

# Curio de Literatura

### *Un cabinet d'histoires et de curiosités.*

**Lire. Se souvenir. Collectionner. Partager.**

![Angular](https://img.shields.io/badge/Angular-22-DD0031?logo=angular&logoColor=white)
![Node](https://img.shields.io/badge/Node.js-22-5FA04E?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?logo=mysql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)
![OpenAPI](https://img.shields.io/badge/OpenAPI-3.0%20·%2077%20endpoints-6BA539?logo=swagger&logoColor=white)

*Projet individuel du module **Angular Development** (ICE4), réalisé par **Loujayn Omri**.*

</div>

---

Curio est une plateforme de curation littéraire. On y **découvre** des livres, on **suit** ses lectures, on compose un **board** personnel pour chaque livre lu (citations préférées, moodboard, bande-son Spotify), on réunit des livres dans des **collections** thématiques, on se fixe un **défi de lecture** annuel, et on **partage** le tout avec une communauté de lecteurs. Une équipe d'**administration** veille au catalogue et modère les contenus signalés.

C'est à la fois un journal de lecture, un carnet de scrapbooking et une playlist, réunis au même endroit. L'interface est pensée comme une **reliure à anneaux** posée sur un bureau : cuir brun, papier à points, rubans de marque-page.

## Table des matières

1. [Fonctionnalités](#-fonctionnalités)
2. [Démarrage rapide (une commande)](#-démarrage-rapide-une-commande)
3. [Adresses et comptes de démonstration](#-adresses-et-comptes-de-démonstration)
4. [Captures d'écran](#-captures-décran)
5. [Architecture et base de données](#-architecture-et-base-de-données)
6. [Principes Angular, et où les trouver](#-principes-angular-et-où-les-trouver)
7. [API REST et Swagger UI](#-api-rest-et-swagger-ui)
8. [Mise en place Docker](#-mise-en-place-docker)
9. [Tests](#-tests)
10. [Développement sans Docker](#-développement-sans-docker)
11. [Organisation du projet et workflow Git](#-organisation-du-projet-et-workflow-git)
12. [Feuille de route](#-feuille-de-route)
13. [Sources et crédits](#-sources-et-crédits)
14. [Dépannage](#-dépannage)

---

## ✨ Fonctionnalités

### Trois types d'utilisateurs

| Rôle | Ce qu'il peut faire |
|---|---|
| **Invité** | Parcourir et rechercher le catalogue (≈ 485 livres, filtres par genre, auteur, plage d'années et note minimale, partageables par l'URL), ouvrir une page livre, visiter une page auteur, explorer les boards et collections publics de la communauté, consulter les profils publics des lecteurs |
| **Lecteur** | Tout ce que fait un invité, plus : bibliothèque personnelle, notes et avis, dates de lecture, un board par livre, likes et commentaires, collections, **défi de lecture**, **signalement de contenus**, personnalisation du profil (bio, confidentialité des étagères) et du thème |
| **Admin** | Un compte de **modération** : il gère le catalogue (ajout, modification, suppression de livres), traite les **signalements** depuis un tableau de bord, et peut supprimer les boards, collections et commentaires des lecteurs. Il n'a volontairement **ni bibliothèque, ni défi, ni collections, ni boards, ni commentaires, ni likes** : ce n'est pas un lecteur |

### La bibliothèque

- Trois étagères : **À lire** (*Want to read*), **En cours** (*Currently reading*), **Lu** (*Read*).
- Note en étoiles et avis écrit pour chaque livre.
- **Dossiers par mois** : les livres terminés sont rangés dans un dossier par mois (`/library/read/2026/03`), avec un sélecteur d'année.
- **Dates partielles** : on peut ne se souvenir que du *mois* où l'on a fini un livre, et Curio l'accepte.
- Export CSV de la bibliothèque.

### La page livre

- Grande couverture, titre, auteur, courte accroche, genres et fiche détaillée (langue, année, ISBN).
- **Deux notes distinctes, côte à côte** : la **note du catalogue** (issue du jeu de données importé) et la **moyenne des lecteurs Curio**, chacune avec son nombre de notes.
- Avis des lecteurs, discussion (commentaires), livres similaires.
- **Boards des lecteurs** : les 3 boards les plus aimés, puis un bouton « Afficher plus » qui ouvre la page Communauté déjà filtrée sur ce livre.
- Un lecteur qui ouvre un livre depuis *Découvrir* voit toujours la **page publique**. Son propre board s'ouvre uniquement depuis sa bibliothèque (`/books/:id?view=mine`).

### Le Board d'un livre

Chaque livre des étagères *En cours* ou *Lu* possède son propre board :

- **Citations** avec numéro de page, note personnelle et style de carte (papier ligné, cuir, tissu, etc.).
- **Moodboard** : jusqu'à 6 images à téléverser (jpg, png ou webp, 2 Mo maximum chacune).
- **Bande-son** : on colle un lien Spotify (titre, album ou playlist). Curio récupère le titre et la pochette, et teinte la carte avec la couleur dominante de la pochette.
- **Public ou privé**, avec des commentaires que l'on peut désactiver.

### Collections

Des listes de livres thématiques, comme *Livres d'automne* ou *Dark Academia* :

- Créer, modifier et supprimer des collections. Chacune a un titre, une description, une image de couverture facultative et une visibilité (publique ou privée).
- **Ajouter des livres** depuis le catalogue (recherche en direct sur la page de la collection) ou directement depuis n'importe quelle **page livre** avec le bouton *Ajouter à une collection*, qui peut aussi créer une nouvelle collection sur place.
- **Réordonner** les livres (affichés dans un ordre numéroté, comme des livres sur une étagère) et les retirer.
- Un livre peut appartenir à plusieurs collections, mais une seule fois à la même.
- Les collections publiques ont des **likes**, apparaissent dans la page **Communauté** (onglet Collections), dans la page **Collections** et sur le **profil public** de leur auteur.
- Une collection vide n'apparaît pas dans les listes publiques tant qu'elle ne contient pas un premier livre.

### Défi de lecture

Une page dédiée (`/challenge`) pour se fixer un objectif de lecture annuel :

- **Objectif de l'année** (par exemple « 40 livres en 2026 »), barre de progression, nombre de jours restants, et un message sur le **rythme** (« en avance » ou « en retard sur le programme »). Des confettis tombent une fois quand l'objectif est atteint.
- La progression est **calculée** à partir des livres de l'étagère *Lu* dont la date de fin tombe dans l'année (un livre sans date compte pour l'année où il a été ajouté).
- **Starter pack** : les livres terminés dans l'année, présentés dans un emballage « blister » avec leurs couvertures.
- **15 succès** en forme de marque-pages : 12 « Lecteur de janvier… décembre » (au moins un livre terminé ce mois-là), plus « À mi-chemin », « Objectif atteint » et « Cinq en un mois ».
- Graphique des **livres par mois**, et un sélecteur d'année pour revoir les années passées.
- **Choisis ta prochaine lecture** : deux mini-jeux, une **roue** et un **distributeur automatique**. Ils tirent au hasard des livres **du catalogue qui ne sont dans aucune étagère du lecteur** (ni À lire, ni En cours, ni Lu), et chaque « Mettre d'autres livres sur la roue » ou « Réapprovisionner » charge un tout nouveau lot. Quand un livre est tiré, on peut **commencer à le lire**, l'**ajouter à sa liste À lire** ou **ouvrir sa page**.

### Signalements et modération

- Un lecteur peut **signaler** un board, une image d'un board, un commentaire de board, un commentaire de livre ou une collection, depuis un petit bouton « Signaler ». Une boîte de dialogue demande un **motif** (liste : image inappropriée, propos racistes ou haineux, harcèlement, violence, contenu sexuel, spam, droit d'auteur, autre) et un **champ libre** pour quelques mots (obligatoire, 5 caractères minimum, si le motif est « autre »).
- Le lecteur signalé n'est jamais informé de l'identité de la personne qui a signalé.
- Le tableau de bord **admin** (`/admin`, réservé à l'administrateur) affiche des chiffres (signalements ouverts, traités, rejetés, lecteurs, livres, boards et collections publics), les motifs les plus fréquents, et la liste des signalements filtrable par statut et par type. Chaque signalement montre l'auteur du signalement, le motif, ses mots, et un aperçu du contenu.
- L'admin tranche : **Supprimer le contenu** (ce qui clôt aussi tous les autres signalements ouverts sur ce même contenu) ou **Rejeter** le signalement, avec une note facultative conservée dans l'historique. Chaque signalement garde une **copie du contenu** : on peut encore le relire après sa suppression.
- La page **Livres** (`/admin/books`) permet à l'admin de rechercher, ajouter, modifier et supprimer des livres du catalogue.

### Communauté

- Boards et collections publics des autres lecteurs, avec des **likes** (et des **commentaires** sur les boards).
- Profils publics. Chaque lecteur décide quelles étagères sont visibles, et peut rédiger une **bio**.
- Commentaires sur les pages livres, et page auteur avec courte biographie et photo issues de Wikipédia.
- Encadré « Auteurs célèbres » sur la page Découvrir, avec le **vrai nombre de livres** de chaque auteur dans le catalogue.

### Petits détails qui donnent un rendu abouti

- Trois thèmes mémorisés dans le navigateur : papier **sauge** (bureau en jean brun), papier **bleu** (lin rayé) et thème **sombre** (brun expresso).
- Fenêtre de confirmation dans l'application (pas de `confirm()` du navigateur) avant chaque suppression.
- Notifications « toast » et page 404 soignée.
- Pages chargées à la demande (*lazy loading*), pour un premier téléchargement léger.
- Un logo dessiné en SVG (trois livres dans une alcôve voûtée, avec un marque-page bordeaux) et une typographie à deux familles : Fraunces pour les titres, Bricolage Grotesque pour l'interface, Caprasimo pour le mot « curio ».

### Règles métier appliquées (côté interface et côté serveur)

- Un livre n'apparaît qu'une seule fois par bibliothèque.
- Une date de lecture ou de fin ne peut pas être dans le futur, ni antérieure à l'année de publication du livre.
- La date de fin ne peut pas précéder la date de début.
- Renseigner une date de fin sur un livre *En cours* le déplace vers *Lu*.
- Un board n'existe que tant que le livre est sur l'étagère *En cours* ou *Lu*. Retirer le livre supprime le board.
- Seul l'auteur d'un commentaire, le propriétaire du board, ou un admin peut le supprimer.
- Une collection contient au plus 100 livres, et un lecteur peut avoir au plus 50 collections.
- Seul le propriétaire peut modifier une collection ou ses livres. Le propriétaire ou un admin peut la supprimer.
- Une collection privée se comporte comme si elle n'existait pas (404) pour tout le monde sauf son propriétaire.
- Un objectif de lecture est un entier entre 1 et 1000, et ne peut être fixé que pour l'année en cours ou la suivante.
- On ne peut signaler ni son propre contenu, ni un contenu privé ou supprimé. Un lecteur n'a qu'un signalement ouvert par contenu, et 20 signalements au maximum par jour.
- Un compte admin n'a ni bibliothèque, ni défi, ni collection, ni board, ni commentaire, ni like (l'API répond 403). Il garde le droit de **supprimer** les contenus des lecteurs, pour la modération.

---

## 🚀 Démarrage rapide (une commande)

**Prérequis :** [Docker Desktop](https://www.docker.com/products/docker-desktop/) (lancé) et Git.

```bash
git clone https://github.com/loujaynomri/omri-loujayn-projet-angular.git
cd omri-loujayn-projet-angular
docker compose up --build
```

C'est tout. Aucun fichier `.env` n'est nécessaire : chaque variable a une valeur par défaut pour le développement.

Au **premier démarrage**, la base de données est créée et remplie automatiquement avec **485 livres, 310 auteurs et 25 genres**, et deux comptes de démonstration sont créés. Les tables du défi de lecture (`reading_goals`) et des signalements (`reports`) sont créées ou mises à jour automatiquement par l'API au démarrage (`backend/src/services/migrate.js`) : il n'y a aucun script SQL à lancer à la main.

**Facultatif :** pour changer les mots de passe, les ports ou le secret JWT :

```bash
cp .env.example .env      # Linux / macOS
copy .env.example .env    # Windows
```

Pour tout arrêter : `docker compose down` (ajouter `-v` pour effacer aussi la base de données et les images téléversées).

---

## 🔗 Adresses et comptes de démonstration

| Service | URL |
|---|---|
| **Application (Angular)** | http://localhost:4200 |
| **API REST** | http://localhost:5000/api |
| **Swagger UI** | http://localhost:5000/swagger (aussi sur http://localhost:4200/swagger) |
| **OpenAPI JSON** | http://localhost:5000/swagger.json |
| MySQL (depuis votre machine) | `localhost:3307` |

| Compte | E-mail | Mot de passe | Nom d'utilisateur |
|---|---|---|---|
| Admin | `admin@curio.local` | `Admin123!` (ou `ADMIN_PASSWORD` du `.env`) | `admin` |
| Lecteur (démo) | `reader@curio.local` | `Reader123!` | `demo_reader` |

> Ce sont des identifiants de développement pour la démonstration. Changez-les dans le `.env` pour tout autre usage.

**Conseil pour la démonstration :** connectez-vous d'abord en lecteur pour créer un board public et poster un commentaire, puis signalez ce commentaire avec un second compte, et enfin connectez-vous en admin (vous arrivez directement sur le tableau de bord de modération) pour traiter le signalement.

---

## 📸 Captures d'écran

> Remplacer chaque image par une vraie capture (voir `docs/screenshots/`).

| Découvrir | Page livre |
|---|---|
| ![Découvrir](docs/screenshots/discover.png) | ![Page livre](docs/screenshots/book-detail.png) |

| Ma bibliothèque | Dossiers par mois |
|---|---|
| ![Bibliothèque](docs/screenshots/library.png) | ![Dossiers par mois](docs/screenshots/month-folders.png) |

| Board d'un livre | Communauté |
|---|---|
| ![Board](docs/screenshots/board.png) | ![Communauté](docs/screenshots/community.png) |

| Collections | Une collection |
|---|---|
| ![Collections](docs/screenshots/collections.png) | ![Détail d'une collection](docs/screenshots/collection-detail.png) |

| Défi de lecture | Choisis ta prochaine lecture |
|---|---|
| ![Défi de lecture](docs/screenshots/challenge.png) | ![Roue et distributeur](docs/screenshots/next-read.png) |

| Signaler un contenu | Tableau de bord admin |
|---|---|
| ![Signalement](docs/screenshots/report-dialog.png) | ![Modération](docs/screenshots/admin-reports.png) |

| Réglages (thème sombre) | Profil d'un lecteur |
|---|---|
| ![Réglages](docs/screenshots/settings-dark.png) | ![Profil](docs/screenshots/profile.png) |

---

## 🏗 Architecture et base de données

```mermaid
flowchart LR
    B([Navigateur])
    subgraph Docker Compose
        F["frontend<br/>Angular + Nginx"]
        A["backend<br/>Node.js / Express<br/>JWT · Swagger UI"]
        D[("db<br/>MySQL 8.0")]
        U[/"volume uploads<br/>(images des moodboards)"/]
    end
    B -- ":4200" --> F
    F -- "/api/*, /uploads/*" --> A
    B -. ":5000/swagger" .-> A
    A -- "mysql2" --> D
    A --- U
```

| Couche | Technologie | Rôle |
|---|---|---|
| Frontend | Angular 22 (composants standalone, Signals, formulaires réactifs) | Interface utilisateur, servie par **Nginx**, qui transmet aussi `/api`, `/swagger` et `/uploads` à l'API |
| API | Node.js 22, Express 4, JWT, bcrypt, Multer, swagger-jsdoc | Règles métier, sécurité, téléversement de fichiers, documentation OpenAPI |
| Base de données | MySQL 8.0 | Livres, utilisateurs, bibliothèques, boards, collections, objectifs, signalements. Schéma et données initiales exécutés au premier démarrage |
| Conteneurs | Docker, Docker Compose | Lancement en une commande, avec un *healthcheck* pour que l'API attende MySQL |

### Diagramme entité-association

```mermaid
erDiagram
    USERS ||--o{ USER_BOOKS : "possède"
    BOOKS ||--o{ USER_BOOKS : "est rangé dans"
    AUTHORS ||--o{ BOOKS : "écrit"
    BOOKS }o--o{ GENRES : "book_genres"
    USER_BOOKS ||--o| BOARDS : "a au plus un"
    BOARDS ||--o{ QUOTES : "contient"
    BOARDS ||--o{ BOARD_IMAGES : "contient"
    BOARDS ||--o{ SOUNDTRACKS : "contient"
    BOARDS ||--o{ BOARD_COMMENTS : "reçoit"
    BOARDS ||--o{ BOARD_LIKES : "reçoit"
    USERS ||--o{ BOARD_COMMENTS : "écrit"
    USERS ||--o{ BOARD_LIKES : "donne"
    USERS ||--o{ BOOK_COMMENTS : "écrit"
    BOOKS ||--o{ BOOK_COMMENTS : "reçoit"
    USERS ||--o{ COLLECTIONS : "compose"
    COLLECTIONS }o--o{ BOOKS : "collection_books"
    COLLECTIONS ||--o{ COLLECTION_LIKES : "reçoit"
    USERS ||--o{ COLLECTION_LIKES : "donne"
    USERS ||--o{ READING_GOALS : "se fixe"
    USERS ||--o{ REPORTS : "signale"

    USERS { int id PK "username, email, password_hash, role, bio, avatar_path" }
    BOOKS { int id PK "title, author_id FK, description, isbn, publication_year, cover_url" }
    USER_BOOKS { int id PK "user_id FK, book_id FK, status, rating, review, start_date, finish_date" }
    BOARDS { int id PK "user_book_id FK UNIQUE, title, visibility, comments_enabled" }
    COLLECTIONS { int id PK "user_id FK, title, description, cover_url, visibility" }
    READING_GOALS { int user_id PK "FK vers users"
        smallint year PK "année du défi"
        smallint goal "nombre de livres visé" }
    REPORTS { int id PK "reporter_id FK, target_type, target_id, category, reason, status, snapshot, resolved_by FK" }
```

Choix de conception importants :

- `user_books` a une clé **unique (utilisateur, livre)** : un livre n'est rangé qu'une fois par lecteur.
- `boards.user_book_id` est **UNIQUE** : au plus un board par lecteur et par livre.
- `collection_books` est la table de jonction **plusieurs-à-plusieurs** entre collections et livres (clé primaire = collection + livre), avec une colonne `display_order` pour l'ordre numéroté.
- Les clés étrangères utilisent `ON DELETE CASCADE` : supprimer une entrée de bibliothèque nettoie son board, ses citations, ses images et ses bandes-son.
- Une date au mois près est stockée au 1er (début) ou au dernier jour (fin) du mois, avec une colonne `precision` (`day` / `month`).
- `reading_goals` a pour clé primaire **(utilisateur, année)** : un seul objectif par lecteur et par année. La **progression n'est jamais stockée** : elle est calculée à partir de `user_books` (livres *Lu* dont la date de fin tombe dans l'année), donc elle ne peut pas se désynchroniser.
- `reports` désigne son contenu par un couple **(`target_type`, `target_id`)** sans clé étrangère vers le contenu : un signalement survit à la suppression du contenu. La colonne `snapshot` conserve une copie du contenu signalé, et `resolved_by`, `resolved_at`, `action_taken` et `admin_note` gardent la trace de la décision de l'administrateur.

Le schéma complet est dans [`database/init/01-schema.sql`](database/init/01-schema.sql).

---

## 🅰️ Principes Angular, et où les trouver

| Principe demandé | Où le trouver |
|---|---|
| **Composants réutilisables** (`input()` / `output()` / `@Input`) | `shared/` : `book-card`, `star-rating`, `like-button`, `cover`, `avatar`, `board-card`, `collection-card`, `quote-card`, `playlist-card`, `filter-panel`, `month-year-picker`, `challenge-goal`, `challenge-pack`, `challenge-achievements`, `next-read-picker`, `report-button`… (par exemple `like-button` émet `changed` et sert aux boards *et* aux collections grâce à son entrée `kind`, `report-button` reçoit le type et l'identifiant du contenu à signaler) |
| **Directives de flux de contrôle** | `@if`, `@for`, `@switch` dans tous les gabarits (par exemple [`discover.page.html`](frontend/src/app/pages/discover/discover.page.html), [`settings.page.html`](frontend/src/app/pages/settings/settings.page.html)) |
| **Pipes personnalisés** | [`shared/pipes.ts`](frontend/src/app/shared/pipes.ts) : `ratingLabel` (4,3 → « Loved it »), `compactNumber` (4942365 → « 4.9M »), `readingStatus`, `readDate` (« 2026-03 » → « March 2026 ») |
| **Services et injection de dépendances** | [`core/`](frontend/src/app/core) : `BookService`, `LibraryService`, `BoardService`, `CollectionService`, `ChallengeService`, `ReportService`, `AdminService`, `AuthService`, `AccountService`, `ReaderService`, `SpotifyService`, `WikipediaService`, `ThemeService`, `ToastService`, `ConfirmService`, tous injectés avec `inject()` |
| **Routage et paramètres de route** | [`app.routes.ts`](frontend/src/app/app.routes.ts) : `/books/:id`, `/boards/:id`, `/authors/:name`, `/profile/:username`, `/collections/:id`, `/library/read/:year/:month`, `/challenge`, `/admin`, `/admin/books` ; chargement à la demande avec `loadComponent` ; `withComponentInputBinding()` transmet les paramètres de route (et de requête) aux composants sous forme d'entrées |
| **Formulaires réactifs et validateurs personnalisés** | Connexion, inscription, réglages (dont la bio), éditeur d'entrée, filtres, commentaires, formulaire de collection, objectif de lecture, boîte de dialogue de signalement, formulaire d'ajout de livre (admin). Validateurs dans [`shared/validators.ts`](frontend/src/app/shared/validators.ts) : `passwordStrength`, `fieldsMatch`, `rangeOrder`, `dateOrder`, `dateRange`, `optionalHttpUrl` |
| **HttpClient, CRUD complet** | Livres (CRUD admin depuis la page `/admin/books`), entrées de bibliothèque, boards, citations, bandes-son, images, commentaires, likes, **collections** (créer, modifier, supprimer, ajouter / retirer / réordonner des livres), **objectif de lecture** (`GET`, `PUT`, `DELETE`), **signalements** (`POST`, décision de l'admin) : voir les fichiers `core/*.service.ts` |
| **Gestion d'état avec les Signals** | `signal()` / `computed()` / `effect()` dans les services (par exemple `AuthService.isAdmin`, `LibraryService`) et dans les composants (filtres de l'admin, tirage de la roue, état du défi) |
| **Tests unitaires** | 20 fichiers de spécifications, 88 cas de test : voir [Tests](#-tests) |
| **Bonus : Guards** | [`core/guards.ts`](frontend/src/app/core/guards.ts) : `authGuard` (redirige vers `/login?returnUrl=…`), `guestGuard`, `adminGuard`, `readerGuard` (renvoie un admin vers son tableau de bord : il n'a pas de bibliothèque) |
| **Bonus : Interceptors** | [`core/interceptors.ts`](frontend/src/app/core/interceptors.ts) : `authInterceptor` ajoute le JWT à chaque appel `/api` ; `errorInterceptor` affiche un toast en cas d'erreur réseau ou serveur et déconnecte l'utilisateur quand la session a expiré |

---

## 📖 API REST et Swagger UI

**77 endpoints, tous documentés** en OpenAPI 3.0 (description, paramètres, corps de requête, codes de réponse, schémas). Les routes protégées affichent un cadenas. Pour les essayer : `POST /api/auth/login`, copier le jeton, cliquer sur **Authorize**, le coller.

![Swagger UI](docs/screenshots/swagger.png)

| Tag | Endpoints | Accès |
|---|---:|---|
| Health | 1 | public |
| Auth | 3 | inscription, connexion, « qui suis-je » |
| Books | 13 | lecture : public. Création / modification / suppression : **admin**. Commentaires de livres : lecteurs connectés. Tirage de livres non rangés (`/books/random`) : lecteurs |
| Genres | 1 | public |
| Library | 8 | lecteur (sa propre bibliothèque uniquement) |
| Boards | 4 | propriétaire (boards privés), boards publics lisibles par tous |
| Quotes, Soundtracks, Images | 9 | propriétaire du board |
| Community | 7 | boards publics, likes, commentaires |
| **Collections** | 13 | lecture des collections publiques : tout le monde. Création, modification, remplissage, ordre : propriétaire. Suppression : propriétaire ou admin. Likes : lecteurs connectés |
| Readers | 3 | profils publics, étagères et collections (selon la confidentialité choisie par chaque lecteur) |
| Spotify | 1 | titre, pochette et couleur d'un lien Spotify |
| Account | 6 | lecteur (nom d'utilisateur, e-mail, mot de passe, bio, confidentialité, suppression du compte) |
| **Challenges** | 3 | lecteur : voir, fixer ou retirer son objectif de lecture d'une année |
| **Reports** | 2 | lecteur : liste des motifs et envoi d'un signalement |
| **Admin** | 3 | **admin uniquement** : chiffres du tableau de bord, liste des signalements, décision (supprimer le contenu ou rejeter) |

La documentation est écrite à côté du code, sous forme de commentaires JSDoc dans [`backend/src/routes/`](backend/src/routes), et assemblée dans [`backend/src/swagger.js`](backend/src/swagger.js).

---

## 🐳 Mise en place Docker

| Fichier | Rôle |
|---|---|
| [`docker-compose.yml`](docker-compose.yml) | 3 services : `db`, `backend`, `frontend`. L'API attend MySQL (`healthcheck`). Des volumes nommés conservent la base et les téléversements |
| [`frontend/Dockerfile`](frontend/Dockerfile) | **Multi-étapes** : Node 22 compile Angular, puis Nginx sert le résultat |
| [`backend/Dockerfile`](backend/Dockerfile) | Node 22 Alpine, dépendances de production uniquement |
| [`frontend/nginx.conf`](frontend/nginx.conf) | Sert Angular, renvoie `index.html` pour les routes Angular, relaie `/api`, `/swagger`, `/uploads` |
| [`database/init/`](database/init) | `01-schema.sql` et `02-seed.sql` : exécutés automatiquement au premier démarrage de MySQL |
| [`backend/src/services/migrate.js`](backend/src/services/migrate.js) | À chaque démarrage de l'API : crée ou met à jour les tables ajoutées après le schéma initial (`reading_goals`, `reports`, tables des collections) |
| [`.dockerignore`](.dockerignore) (racine, frontend, backend) | Garde des images légères |
| [`.env.example`](.env.example) | Modèle de toutes les variables. **Aucun secret n'est versionné** |

---

## 🧪 Tests

```bash
cd frontend
npm install
npx ng test --watch=false
```

20 fichiers de spécifications, 88 cas de test (Vitest via l'Angular CLI) :

- **Services** avec `HttpTestingController` : `AuthService`, `BookService`, `LibraryService`, `BoardService`, `CollectionService`, `ChallengeService`, `ReportService`, `AdminService`, `ConfirmService`, `ThemeService`.
- **Composant** : `BookCardComponent`.
- **Logique pure** : pipes personnalisés, validateurs personnalisés (dont `optionalHttpUrl`), dates partielles, dossiers par mois, filtres, analyse des liens Spotify, faits sur les auteurs, phrases du défi de lecture (en avance, en retard, objectif atteint…).

---

## 🛠 Développement sans Docker

```bash
# 1. Base de données : un MySQL 8 local avec le schéma et les données de database/init/
# 2. API (variables DB_*, JWT_SECRET... dans un .env à la racine du dépôt)
cd backend && npm install && npm run dev

# 3. Frontend (les appels à /api sont relayés vers http://localhost:5000, voir proxy.conf.json)
cd frontend && npm install && npm start
```

---

## 🗂 Organisation du projet et workflow Git

```
omri-loujayn-projet-angular/
├── README.md
├── docker-compose.yml
├── .env.example
├── frontend/            Angular + Dockerfile + nginx.conf
│   └── src/app/
│       ├── core/        services, guards, interceptors
│       ├── shared/      composants réutilisables, pipes, validateurs
│       ├── layout/      barre latérale, pied de page, toasts, fenêtre de confirmation
│       └── pages/       discover, book-detail, board, library, collections, challenge,
│                        community, settings, admin (signalements, livres)…
├── backend/             API Express + Dockerfile
│   └── src/             routes, services, validators, middleware, swagger.js
├── database/init/       schéma + données initiales (exécutés par MySQL au premier démarrage)
├── docs/                documents de conception et captures d'écran
├── rapport/             rapport (PDF)
└── presentation/        diaporama
```

**Gestion de projet**

- Kanban GitHub Projects : **[Suivi du projet - Curio de Literatura](https://github.com/users/loujaynomri/projects/1)** (Backlog, À faire, En cours, En revue, Terminé), une Issue par tâche.
- Une branche par fonctionnalité (`feature/library`, `feature/book-board`, `feature/community`, `feature/collections`, `feature/challenge`, `feature/moderation`…), fusionnée par une Pull Request qui ferme son Issue.
- Des commits réguliers, avec des messages clairs, tout au long du projet.

---

## 🧭 Feuille de route

Idées non réalisées à ce jour :

- Livre du mois, avec nominations et votes de la communauté.
- Sanctions plus fines pour l'administrateur (avertir ou suspendre un lecteur, en plus de supprimer un contenu).
- Défis personnalisés avec un titre et des dates libres (aujourd'hui : un objectif par année civile).

---

## 🙏 Sources et crédits

- Données des livres : [Goodbooks-10k](https://github.com/zygmuntz/goodbooks-10k) et sa [version étendue](https://github.com/malcolmosh/goodbooks-10k-extended), plus une liste choisie à la main de titres tendance.
- Couvertures : [Open Library Covers API](https://openlibrary.org/dev/docs/api/covers).
- Photo et biographie des auteurs : [Wikipedia REST API](https://en.wikipedia.org/api/rest_v1/).
- Musique : oEmbed de Spotify (aucune clé requise).
- Squelettes générés avec l'[Angular CLI](https://angular.dev/tools/cli).
- Documentation : [Angular](https://angular.dev), [Express](https://expressjs.com), [swagger-jsdoc](https://github.com/Surnet/swagger-jsdoc), [MySQL](https://dev.mysql.com/doc/).
- Bibliothèques : `express`, `mysql2`, `jsonwebtoken`, `bcryptjs`, `multer`, `cors`, `dotenv`, `swagger-ui-express`, `swagger-jsdoc`, `jpeg-js`.
- Polices : Fraunces, Bricolage Grotesque, Caprasimo (via Fontsource).
- Logo : dessiné par l'autrice en SVG (composant `LogoComponent` et `frontend/public/favicon.svg`).
- Images des dossiers par mois : créées par l'autrice. <!-- TODO : indiquer la source des avatars et des textures (denim et rayures du fond) : faites par vous ? issues d'un pack libre de droits ? donner le lien -->
- **Assistance par IA :** Claude (Anthropic) a été utilisé pour aider à écrire une partie du code et de la documentation. L'intégralité du code a été relue, testée, et peut être expliquée par l'autrice.

---

## 🩹 Dépannage

Cette section est destinée à toute personne qui lance le projet (par exemple pour l'évaluer) : elle recense les petits soucis courants et leur solution.

| Problème | Solution |
|---|---|
| Des tables manquent ou les données semblent incorrectes | Les scripts SQL ne s'exécutent qu'au **premier** démarrage. Réinitialiser avec `docker compose down -v`, puis `docker compose up --build` (**cela efface la base de données et les téléversements**) |
| L'API affiche « Start-up tasks failed » dans ses journaux | La base n'était pas encore prête ou est inaccessible. Vérifier `docker compose logs db`, puis relancer `docker compose up` : la mise à jour automatique des tables (`reading_goals`, `reports`) se rejoue à chaque démarrage |
| Un port est déjà utilisé (4200, 5000, 3307) | Changer `FRONTEND_PORT`, `BACKEND_PORT` ou `DB_PORT_HOST` dans le `.env` |
| L'API redémarre pendant que MySQL démarre | Normal pendant quelques secondes : l'API attend le *healthcheck* de la base |
| `docker compose` n'est pas reconnu | Mettre à jour Docker Desktop (Compose v2 est requis) |
| Le compte admin ne voit ni « Ma bibliothèque » ni « Défi » | C'est voulu : l'admin modère, il n'est pas lecteur. Pour tester ces pages, utiliser le compte `reader@curio.local` |
| L'ancienne icône ou l'ancien style s'affiche encore après une mise à jour | Le navigateur garde des fichiers en cache : recharger sans cache (Ctrl + F5), ou fermer puis rouvrir l'onglet |
