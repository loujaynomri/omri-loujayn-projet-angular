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
    ],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
      schemas: {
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
