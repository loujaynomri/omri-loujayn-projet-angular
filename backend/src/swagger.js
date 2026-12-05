// OpenAPI / Swagger configuration. Endpoint docs are written as JSDoc comments in src/routes/*.js
const swaggerJsdoc = require('swagger-jsdoc');

module.exports = swaggerJsdoc({
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Curio de Literatura API',
      version: '1.0.0',
      description: 'REST API for Curio: books, personal library, book boards, collections and challenges.',
    },
    servers: [{ url: 'http://localhost:5000', description: 'Local / Docker' }],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
      schemas: {
        Error: {
          type: 'object',
          properties: { message: { type: 'string', example: 'Something went wrong' } },
        },
      },
    },
    tags: [{ name: 'Health', description: 'API and database status' }],
  },
  apis: [__dirname + '/routes/*.js'],
});
