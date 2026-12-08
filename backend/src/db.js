// MySQL connection pool, configured through environment variables (never hard-code passwords).
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  // In Docker: DB_HOST=db and DB_PORT=3306 (set in docker-compose.yml).
  // Local dev (node server.js): the Docker database is reachable on 127.0.0.1 and DB_PORT_HOST (3307).
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || process.env.DB_PORT_HOST || 3307),
  socketPath: process.env.DB_SOCKET || undefined,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || 'curio',
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4',
  dateStrings: ['DATE'], // DATE columns stay '2026-12-31' (no timezone surprises)
  allowPublicKeyRetrieval: true,
});

module.exports = pool;
