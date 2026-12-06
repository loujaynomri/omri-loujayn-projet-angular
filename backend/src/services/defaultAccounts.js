// Creates the demo accounts when the API starts (only if they do not exist yet), so a fresh
// `docker compose up --build` gives your prof an administrator and a reader to log in with.
// Credentials come from environment variables, with development defaults documented in the README.
const db = require('../db');
const { createUser } = require('./userService');

async function ensureDefaultAccounts() {
  const accounts = [
    { username: 'admin', email: (process.env.ADMIN_EMAIL || 'admin@curio.local').toLowerCase(), password: process.env.ADMIN_PASSWORD || 'Admin123!', role: 'admin' },
    { username: 'demo_reader', email: 'reader@curio.local', password: process.env.DEMO_PASSWORD || 'Reader123!', role: 'reader' },
  ];
  for (const a of accounts) {
    const [rows] = await db.query('SELECT id FROM users WHERE email = ?', [a.email]);
    if (rows.length) continue;
    await createUser(a);
    console.log(`Created ${a.role} account: ${a.email}`);
  }
}

module.exports = { ensureDefaultAccounts };
