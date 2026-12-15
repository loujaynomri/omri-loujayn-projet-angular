// OpenAPI / Swagger configuration. Endpoint docs are written as JSDoc comments in src/routes/*.js
const swaggerJsdoc = require('swagger-jsdoc');

module.exports = swaggerJsdoc({
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Curio de Literatura API',
      version: '1.0.0',
      description: 'REST API for Curio: books, personal library, book boards, collections and challenges.\n\n'
        + 'Protected endpoints show a padlock. Log in with POST /api/auth/login, copy the token, click **Authorize** and paste it.',
    },
    servers: [{ url: 'http://localhost:5000', description: 'Local / Docker' }],
    tags: [
      { name: 'Health', description: 'API and database status' },
      { name: 'Auth', description: 'Register, log in and who am I' },
      { name: 'Books', description: 'The shared book catalogue' },
      { name: 'Genres', description: 'Book genres' },
      { name: 'Library', description: 'My personal library: shelves, ratings, reviews, dates' },
      { name: 'Boards', description: 'The scrapbook of one reader for one book (exists while the book is on the reading or read shelf)' },
      { name: 'Quotes', description: 'Favourite passages on a board' },
      { name: 'Soundtracks', description: 'Spotify tracks, albums and playlists on a board' },
      { name: 'Images', description: 'Moodboard pictures (2 MB, jpg / png / webp, 6 per board)' },
      { name: 'Reports', description: 'Readers report content that breaks the rules' },
      { name: 'Admin', description: 'Administrator only: moderation dashboard and reports' },
      { name: 'Challenges', description: 'My yearly reading challenge: a goal, my progress, my achievements' },
      { name: 'Collections', description: 'Themed lists of books ("Books for Autumn"): create, edit, fill, reorder, like' },
      { name: 'Community', description: 'Public boards, likes and comments' },
      { name: 'Readers', description: 'Public profile of a reader (what they chose to share)' },
      { name: 'Spotify', description: 'Title, cover and colour of Spotify links' },
      { name: 'Account', description: 'My settings: username, email, password, delete account' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
      responses: {
        BadRequest: { description: 'Invalid input (details in errors)', content: { 'application/json': { schema: { $ref: '#/components/schemas/ValidationError' } } } },
        Unauthorized: { description: 'Missing, invalid or expired token', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        Forbidden: { description: 'You are logged in but this belongs to another reader', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        NotFound: { description: 'Not found', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        Conflict: { description: 'Conflict (already exists)', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
      },
      schemas: {
        Challenge: {
          type: 'object',
          properties: {
            year: { type: 'integer', example: 2026 },
            goal: { type: 'integer', nullable: true, example: 40 },
            read: { type: 'integer', example: 12, description: 'Books finished that year' },
            percent: { type: 'integer', nullable: true, example: 30 },
            completed: { type: 'boolean' },
            daysLeft: { type: 'integer', example: 200 },
            pace: { type: 'object', nullable: true, description: 'Only for the current year, when a goal is set', properties: { expected: { type: 'integer' }, diff: { type: 'integer', description: 'Positive = ahead of schedule, negative = behind' } } },
            months: { type: 'array', items: { type: 'object', properties: { month: { type: 'integer' }, name: { type: 'string' }, count: { type: 'integer' } } } },
            achievements: { type: 'array', description: 'The 15 achievements of the year', items: { type: 'object', properties: { key: { type: 'string' }, label: { type: 'string' }, description: { type: 'string' }, earned: { type: 'boolean' } } } },
            books: { type: 'array', description: 'Books finished that year, latest first', items: { type: 'object', properties: { id: { type: 'integer' }, title: { type: 'string' }, author: { type: 'string' }, coverUrl: { type: 'string', nullable: true }, rating: { type: 'integer', nullable: true }, finishedOn: { type: 'string', format: 'date' } } } },
            years: { type: 'array', items: { type: 'integer' }, description: 'Years the reader can browse' },
          },
        },
        Error: {
          type: 'object',
          properties: { message: { type: 'string', example: 'Book not found' } },
        },
        ValidationError: {
          type: 'object',
          properties: {
            message: { type: 'string', example: 'Validation failed' },
            errors: {
              type: 'array',
              items: {
                type: 'object',
                properties: { field: { type: 'string', example: 'title' }, message: { type: 'string', example: 'title is required' } },
              },
            },
          },
        },
        User: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 3 },
            username: { type: 'string', example: 'loujayn' },
            email: { type: 'string', example: 'loujayn@example.com' },
            role: { type: 'string', enum: ['reader', 'admin'], example: 'reader' },
            bio: { type: 'string', nullable: true },
            avatarPath: { type: 'string', nullable: true },
            readVisibility: { type: 'string', enum: ['private', 'public'] },
            tbrVisibility: { type: 'string', enum: ['private', 'public'] },
            readingVisibility: { type: 'string', enum: ['private', 'public'] },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        RegisterInput: {
          type: 'object',
          required: ['username', 'email', 'password'],
          properties: {
            username: { type: 'string', minLength: 3, maxLength: 30, example: 'bookworm_01', description: 'Letters, digits and underscore' },
            email: { type: 'string', format: 'email', example: 'reader@example.com' },
            password: { type: 'string', minLength: 8, maxLength: 72, example: 'Secret123', description: 'At least one letter and one digit' },
          },
        },
        LoginInput: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', example: 'admin@curio.local' },
            password: { type: 'string', example: 'Admin123!' },
          },
        },
        AuthResponse: {
          type: 'object',
          properties: { token: { type: 'string', description: 'JWT to send as: Authorization: Bearer <token>' }, user: { $ref: '#/components/schemas/User' } },
        },
        LibraryEntry: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 7 },
            status: { type: 'string', enum: ['tbr', 'reading', 'read'], example: 'read' },
            rating: { type: 'integer', minimum: 1, maximum: 5, nullable: true, example: 5 },
            review: { type: 'string', nullable: true, example: 'Could not put it down.' },
            dateAdded: { type: 'string', format: 'date-time' },
            startDate: { type: 'string', nullable: true, example: '2026-11', description: "'YYYY-MM-DD', or 'YYYY-MM' when the reader only remembers the month. Not before the book release year, not in the future" },
            startPrecision: { type: 'string', enum: ['day', 'month'] },
            finishDate: { type: 'string', nullable: true, example: '2026-11-20', description: "'YYYY-MM-DD' or 'YYYY-MM'" },
            finishPrecision: { type: 'string', enum: ['day', 'month'] },
            book: {
              type: 'object',
              properties: {
                id: { type: 'integer', example: 1 }, title: { type: 'string', example: 'The Hunger Games' },
                author: { $ref: '#/components/schemas/AuthorRef' }, coverUrl: { type: 'string', nullable: true }, publicationYear: { type: 'integer', nullable: true },
              },
            },
            boardId: { type: 'integer', nullable: true, description: 'Id of the board of this book, if it exists' },
            boardVisibility: { type: 'string', enum: ['private', 'public'], nullable: true },
          },
        },
        LibraryInput: {
          type: 'object', required: ['bookId'],
          properties: {
            bookId: { type: 'integer', example: 1 },
            status: { type: 'string', enum: ['tbr', 'reading', 'read'], default: 'tbr' },
            rating: { type: 'integer', minimum: 1, maximum: 5, nullable: true },
            review: { type: 'string', maxLength: 5000, nullable: true },
            startDate: { type: 'string', nullable: true, example: '2026-03', description: "'YYYY-MM-DD' or 'YYYY-MM' (month and year only)" },
            finishDate: { type: 'string', nullable: true, example: '2026-04-18', description: "'YYYY-MM-DD' or 'YYYY-MM' (month and year only)" },

          },
        },
        LibraryUpdate: {
          type: 'object', description: 'Send only the fields to change',
          properties: {
            status: { type: 'string', enum: ['tbr', 'reading', 'read'] },
            rating: { type: 'integer', minimum: 1, maximum: 5, nullable: true },
            review: { type: 'string', maxLength: 5000, nullable: true },
            startDate: { type: 'string', format: 'date', nullable: true },
            finishDate: { type: 'string', format: 'date', nullable: true, description: 'Cannot be before startDate, and cannot be in the future. Sending it on a "reading" book moves the book to "read".' },
          },
        },
        PublicReview: {
          type: 'object',
          properties: {
            id: { type: 'integer' }, rating: { type: 'integer', nullable: true }, review: { type: 'string', nullable: true },
            date: { type: 'string' }, user: { type: 'object', properties: { username: { type: 'string' }, avatarPath: { type: 'string', nullable: true } } },
          },
        },
        Board: {
          type: 'object',
          properties: {
            id: { type: 'integer' }, title: { type: 'string' }, description: { type: 'string', nullable: true },
            pinterestUrl: { type: 'string', nullable: true }, visibility: { type: 'string', enum: ['private', 'public'] },
            commentsEnabled: { type: 'boolean' }, createdAt: { type: 'string' }, isOwner: { type: 'boolean' },
            owner: { type: 'object', properties: { username: { type: 'string' }, avatarPath: { type: 'string', nullable: true } } },
            book: { type: 'object', properties: { id: { type: 'integer' }, title: { type: 'string' }, author: { type: 'string' }, coverUrl: { type: 'string', nullable: true } } },
            reading: { type: 'object', properties: { status: { type: 'string' }, rating: { type: 'integer', nullable: true }, review: { type: 'string', nullable: true }, startDate: { type: 'string', nullable: true }, finishDate: { type: 'string', nullable: true } } },
            quotes: { type: 'array', items: { $ref: '#/components/schemas/Quote' } },
            images: { type: 'array', items: { $ref: '#/components/schemas/BoardImage' } },
            soundtracks: { type: 'array', items: { $ref: '#/components/schemas/Soundtrack' } },
            likeCount: { type: 'integer' }, commentCount: { type: 'integer' }, likedByMe: { type: 'boolean' },
          },
        },
        BoardInput: {
          type: 'object',
          properties: {
            title: { type: 'string', maxLength: 150 }, description: { type: 'string', maxLength: 500, nullable: true },
            pinterestUrl: { type: 'string', nullable: true, example: 'https://www.pinterest.com/me/my-board/' },
            visibility: { type: 'string', enum: ['private', 'public'] }, commentsEnabled: { type: 'boolean' },
          },
        },
        Quote: {
          type: 'object',
          properties: { id: { type: 'integer' }, quoteText: { type: 'string' }, pageNumber: { type: 'integer', nullable: true }, personalNote: { type: 'string', nullable: true }, style: { type: 'string', enum: ['parchment', 'wine', 'olive', 'night', 'gold'] } },
        },
        QuoteInput: {
          type: 'object', required: ['quoteText'],
          properties: { quoteText: { type: 'string', maxLength: 2000 }, pageNumber: { type: 'integer', nullable: true }, personalNote: { type: 'string', maxLength: 500, nullable: true }, style: { type: 'string', enum: ['parchment', 'wine', 'olive', 'night', 'gold'] } },
        },
        Soundtrack: {
          type: 'object',
          properties: { id: { type: 'integer' }, spotifyUrl: { type: 'string' }, title: { type: 'string', nullable: true }, description: { type: 'string', nullable: true }, mediaType: { type: 'string', enum: ['track', 'album', 'playlist'] } },
        },
        SoundtrackInput: {
          type: 'object', required: ['spotifyUrl'],
          properties: { spotifyUrl: { type: 'string', example: 'https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M' }, title: { type: 'string', maxLength: 150, nullable: true }, description: { type: 'string', maxLength: 300, nullable: true } },
        },
        BoardImage: {
          type: 'object',
          properties: { id: { type: 'integer' }, filePath: { type: 'string', example: '/uploads/3f9a0c1d.jpg' }, altText: { type: 'string', nullable: true }, caption: { type: 'string', nullable: true }, displayOrder: { type: 'integer' } },
        },
        Comment: {
          type: 'object',
          properties: { id: { type: 'integer' }, body: { type: 'string' }, createdAt: { type: 'string' }, canDelete: { type: 'boolean' }, user: { type: 'object', properties: { username: { type: 'string' }, avatarPath: { type: 'string', nullable: true } } } },
        },
        LikeState: { type: 'object', properties: { liked: { type: 'boolean' }, likeCount: { type: 'integer' } } },
        CollectionCard: {
          type: 'object',
          properties: {
            id: { type: 'integer' }, title: { type: 'string', example: 'Books for Autumn' }, description: { type: 'string', nullable: true },
            coverUrl: { type: 'string', nullable: true, example: '/uploads/3f9a0c1d.jpg', description: 'Uploaded cover picture (null: the covers of the first books are shown)' }, visibility: { type: 'string', enum: ['private', 'public'] }, createdAt: { type: 'string' },
            bookCount: { type: 'integer' },
            covers: { type: 'array', description: 'The first 4 books, for the stack picture', items: { type: 'object', properties: { id: { type: 'integer' }, title: { type: 'string' }, coverUrl: { type: 'string', nullable: true } } } },
            owner: { type: 'object', properties: { username: { type: 'string' }, avatarPath: { type: 'string', nullable: true } } },
            likeCount: { type: 'integer' }, likedByMe: { type: 'boolean' }, isOwner: { type: 'boolean' },
            hasBook: { type: 'boolean', description: 'Only with GET /api/collections/mine?bookId=' },
          },
        },
        CollectionDetail: {
          allOf: [
            { $ref: '#/components/schemas/CollectionCard' },
            { type: 'object', properties: { books: { type: 'array', items: { type: 'object', properties: { id: { type: 'integer' }, title: { type: 'string' }, author: { type: 'object', properties: { id: { type: 'integer' }, name: { type: 'string' } } }, coverUrl: { type: 'string', nullable: true }, publicationYear: { type: 'integer', nullable: true } } } } } },
          ],
        },
        CollectionInput: {
          type: 'object', required: ['title'],
          properties: {
            title: { type: 'string', maxLength: 150, example: 'Books for Autumn' },
            description: { type: 'string', maxLength: 500, nullable: true },
            visibility: { type: 'string', enum: ['private', 'public'], default: 'public' },
          },
        },
        CollectionPage: {
          type: 'object',
          properties: { data: { type: 'array', items: { $ref: '#/components/schemas/CollectionCard' } }, page: { type: 'integer' }, limit: { type: 'integer' }, total: { type: 'integer' }, totalPages: { type: 'integer' } },
        },
        BoardCard: {
          type: 'object',
          properties: {
            id: { type: 'integer' }, title: { type: 'string' }, description: { type: 'string', nullable: true }, firstImage: { type: 'string', nullable: true }, quoteCount: { type: 'integer' },
            book: { type: 'object', properties: { id: { type: 'integer' }, title: { type: 'string' }, author: { type: 'string' }, coverUrl: { type: 'string', nullable: true } } },
            owner: { type: 'object', properties: { username: { type: 'string' }, avatarPath: { type: 'string', nullable: true } } },
            likeCount: { type: 'integer' }, commentCount: { type: 'integer' }, likedByMe: { type: 'boolean' },
          },
        },
        BoardPage: {
          type: 'object',
          properties: { data: { type: 'array', items: { $ref: '#/components/schemas/BoardCard' } }, page: { type: 'integer' }, limit: { type: 'integer' }, total: { type: 'integer' }, totalPages: { type: 'integer' } },
        },
        Genre: {
          type: 'object',
          properties: { id: { type: 'integer', example: 3 }, name: { type: 'string', example: 'Romance' }, bookCount: { type: 'integer', example: 153 } },
        },
        AuthorRef: {
          type: 'object',
          properties: { id: { type: 'integer', example: 12 }, name: { type: 'string', example: 'Suzanne Collins' } },
        },
        BookSummary: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            title: { type: 'string', example: 'The Hunger Games' },
            author: { $ref: '#/components/schemas/AuthorRef' },
            publicationYear: { type: 'integer', nullable: true, example: 2008 },
            language: { type: 'string', example: 'English' },
            coverUrl: { type: 'string', nullable: true, example: 'https://covers.openlibrary.org/b/id/12345-L.jpg' },
            isTrending: { type: 'boolean', example: false },
            rating: { type: 'number', nullable: true, example: 4.34, description: 'Average rating from 0 to 5' },
            ratingsCount: { type: 'integer', example: 4780653 },
            genres: { type: 'array', items: { type: 'string' }, example: ['Fantasy', 'Young Adult'] },
          },
        },
        BookDetail: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            title: { type: 'string', example: 'The Hunger Games' },
            author: {
              type: 'object',
              properties: {
                id: { type: 'integer', example: 12 }, name: { type: 'string', example: 'Suzanne Collins' }, biography: { type: 'string', nullable: true },
              },
            },
            description: { type: 'string', nullable: true },
            isbn: { type: 'string', nullable: true, example: '9780439023480' },
            publicationYear: { type: 'integer', nullable: true, example: 2008 },
            language: { type: 'string', example: 'English' },
            coverUrl: { type: 'string', nullable: true },
            isTrending: { type: 'boolean' },
            rating: { type: 'number', nullable: true, example: 4.34 },
            ratingsCount: { type: 'integer', example: 4780653 },
            datasetRating: { type: 'number', nullable: true, example: 4.34, description: 'Rating that comes with the catalogue (CSV import)' },
            datasetRatingsCount: { type: 'integer', example: 4780653 },
            curioRating: { type: 'number', nullable: true, example: 4.5, description: 'Average of the ratings given by Curio readers' },
            curioRatingsCount: { type: 'integer', example: 12 },
            genres: { type: 'array', items: { type: 'string' }, example: ['Fantasy', 'Young Adult'] },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        BookPage: {
          type: 'object',
          properties: {
            data: { type: 'array', items: { $ref: '#/components/schemas/BookSummary' } },
            page: { type: 'integer', example: 1 },
            limit: { type: 'integer', example: 12 },
            total: { type: 'integer', example: 485, description: 'Number of books matching the filters (all pages)' },
            totalPages: { type: 'integer', example: 41 },
          },
        },
        BookInput: {
          type: 'object',
          required: ['title', 'authorName'],
          properties: {
            title: { type: 'string', maxLength: 255, example: 'Fourth Wing' },
            authorName: { type: 'string', maxLength: 150, example: 'Rebecca Yarros', description: 'Created automatically if new' },
            description: { type: 'string', maxLength: 5000, nullable: true },
            isbn: { type: 'string', nullable: true, example: '9781649374042', description: '10 or 13 digits' },
            publicationYear: { type: 'integer', nullable: true, example: 2023 },
            language: { type: 'string', maxLength: 30, example: 'English', default: 'English' },
            coverUrl: { type: 'string', nullable: true, example: 'https://example.com/cover.jpg', description: 'http(s) URL' },
            isTrending: { type: 'boolean', default: false },
            genres: { type: 'array', maxItems: 6, items: { type: 'string' }, example: ['Fantasy', 'Romance'], description: 'Names of existing genres' },
          },
        },
      },
    },
  },
  apis: [__dirname + '/routes/*.js'],
});
