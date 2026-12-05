// Curio de Literatura - API entry point
const path = require('path');
// Local dev: read the shared .env at the repo root. In Docker the variables come from docker-compose (file is absent, that's fine).
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./src/swagger');

const app = express();
const PORT = process.env.PORT || process.env.BACKEND_PORT || 5000;

app.use(cors({ origin: ['http://localhost:4200'] }));
app.use(express.json());

// Swagger UI (API documentation)
app.use('/swagger', swaggerUi.serve, swaggerUi.setup(swaggerSpec, { customSiteTitle: 'Curio API docs' }));
app.get('/swagger.json', (req, res) => res.json(swaggerSpec));

// Routes
app.use('/api/health', require('./src/routes/health'));
// next days: /api/books, /api/auth, /api/me/library, ...

// 404 for unknown API routes
app.use('/api', (req, res) => res.status(404).json({ message: 'Route not found' }));

// Central error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Curio API running on http://localhost:${PORT}`);
  console.log(`Swagger UI on http://localhost:${PORT}/swagger`);
});
