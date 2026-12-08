// Curio de Literatura - API entry point
const path = require('path');
// Local dev: read the shared .env at the repo root. In Docker the variables come from docker-compose (file is absent, that's fine).
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./src/swagger');
const { ensureDefaultAccounts } = require('./src/services/defaultAccounts');

const app = express();
const PORT = process.env.PORT || process.env.BACKEND_PORT || 5000;

app.use(cors({ origin: ['http://localhost:4200'] }));
app.use(express.json());

// Swagger UI (API documentation)
app.use('/swagger', swaggerUi.serve, swaggerUi.setup(swaggerSpec, { customSiteTitle: 'Curio API docs' }));
app.get('/swagger.json', (req, res) => res.json(swaggerSpec));

// Routes
app.use('/api/health', require('./src/routes/health'));
app.use('/api/auth', require('./src/routes/auth'));
app.use('/api/books', require('./src/routes/books'));
app.use('/api/genres', require('./src/routes/genres'));
app.use('/api/me/library', require('./src/routes/library'));
app.use('/api/me', require('./src/routes/me'));

// 404 for unknown API routes
app.use('/api', (req, res) => res.status(404).json({ message: 'Route not found' }));

// Central error handler: every error ends here and becomes a JSON response
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Request body is not valid JSON' });
  if (err.status) return res.status(err.status).json({ message: err.message, ...(err.errors ? { errors: err.errors } : {}) });
  console.error(err);
  res.status(500).json({ message: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Curio API running on http://localhost:${PORT}`);
  console.log(`Swagger UI on http://localhost:${PORT}/swagger`);
  if (!process.env.JWT_SECRET) console.warn('WARNING: JWT_SECRET is not set, protected routes will not work.');
  ensureDefaultAccounts().catch((e) => console.error('Could not create the default accounts:', e.message));
});
