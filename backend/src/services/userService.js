// All SQL about users lives here. Passwords are always stored hashed (bcrypt), never as text.
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const HttpError = require('../utils/httpError');

const COST = 10;
// A real bcrypt hash of a random string: compared against when the email is unknown, so that
// "unknown email" and "wrong password" take the same time (no way to discover which emails exist).
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', COST);

const publicUser = (r) => ({
  id: r.id,
  username: r.username,
  email: r.email,
  role: r.role,
  bio: r.bio,
  avatarPath: r.avatar_path,
  createdAt: r.created_at,
});

function signToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new HttpError(500, 'Server misconfigured: JWT_SECRET is not set');
  return jwt.sign({ sub: user.id, role: user.role, username: user.username }, secret, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
}

async function createUser({ username, email, password, role = 'reader' }) {
  const [dup] = await db.query('SELECT username, email FROM users WHERE username = ? OR email = ?', [username, email]);
  if (dup.length) {
    const errors = [];
    if (dup.some((d) => d.username.toLowerCase() === username.toLowerCase())) errors.push({ field: 'username', message: 'this username is already taken' });
    if (dup.some((d) => d.email.toLowerCase() === email.toLowerCase())) errors.push({ field: 'email', message: 'an account with this email already exists' });
    throw new HttpError(409, 'Account already exists', errors);
  }
  const hash = await bcrypt.hash(password, COST);
  const [res] = await db.query('INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, ?)', [username, email, hash, role]);
  return getUserById(res.insertId);
}

async function getUserById(id) {
  const [rows] = await db.query('SELECT * FROM users WHERE id = ?', [id]);
  return rows.length ? publicUser(rows[0]) : null;
}

async function authenticate(email, password) {
  const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
  const user = rows[0];
  const ok = await bcrypt.compare(password, user ? user.password_hash : DUMMY_HASH);
  if (!user || !ok) throw new HttpError(401, 'Invalid email or password');
  return publicUser(user);
}

module.exports = { createUser, getUserById, authenticate, signToken };
