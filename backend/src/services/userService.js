// All SQL about users lives here. Passwords are always stored hashed (bcrypt), never as text.
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');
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
  readVisibility: r.read_visibility,
  tbrVisibility: r.tbr_visibility,
  readingVisibility: r.reading_visibility,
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

async function getUserByUsername(username) {
  const [rows] = await db.query('SELECT * FROM users WHERE username = ?', [username]);
  return rows.length ? publicUser(rows[0]) : null;
}

async function authenticate(email, password) {
  const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
  const user = rows[0];
  const ok = await bcrypt.compare(password, user ? user.password_hash : DUMMY_HASH);
  if (!user || !ok) throw new HttpError(401, 'Invalid email or password');
  return publicUser(user);
}

const COLUMNS = { username: 'username', bio: 'bio', readVisibility: 'read_visibility', tbrVisibility: 'tbr_visibility', readingVisibility: 'reading_visibility' };

async function updateProfile(id, value) {
  if (value.username) {
    const [dup] = await db.query('SELECT id FROM users WHERE username = ? AND id <> ?', [value.username, id]);
    if (dup.length) throw new HttpError(409, 'Username already taken', [{ field: 'username', message: 'this username is already taken' }]);
  }
  const sets = []; const params = [];
  for (const [k, col] of Object.entries(COLUMNS)) if (value[k] !== undefined) { sets.push(`${col} = ?`); params.push(value[k]); }
  if (sets.length) await db.query(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`, [...params, id]);
  return getUserById(id);
}

async function changePassword(id, currentPassword, newPassword) {
  const [rows] = await db.query('SELECT password_hash FROM users WHERE id = ?', [id]);
  if (!rows.length) throw new HttpError(404, 'User not found');
  if (!(await bcrypt.compare(currentPassword, rows[0].password_hash))) throw new HttpError(400, 'Validation failed', [{ field: 'currentPassword', message: 'current password is incorrect' }]);
  await db.query('UPDATE users SET password_hash = ? WHERE id = ?', [await bcrypt.hash(newPassword, COST), id]);
}

// Used by the settings page to tell the reader, while typing, whether a username / email is free.
async function isAvailable(id, { username, email }) {
  const out = {};
  if (username !== undefined) {
    const [r] = await db.query('SELECT id FROM users WHERE username = ? AND id <> ?', [username, id]);
    out.username = r.length === 0;
  }
  if (email !== undefined) {
    const [r] = await db.query('SELECT id FROM users WHERE email = ? AND id <> ?', [email, id]);
    out.email = r.length === 0;
  }
  return out;
}

// Throws a 400 on the "currentPassword" field when the password is wrong
// (400 and not 401: a 401 would make the Angular interceptor think the session expired).
async function assertPassword(id, password) {
  const [rows] = await db.query('SELECT password_hash FROM users WHERE id = ?', [id]);
  if (!rows.length) throw new HttpError(404, 'User not found');
  if (!(await bcrypt.compare(password, rows[0].password_hash))) {
    throw new HttpError(400, 'Validation failed', [{ field: 'currentPassword', message: 'current password is incorrect' }]);
  }
}

async function changeEmail(id, email, currentPassword) {
  await assertPassword(id, currentPassword);
  const [dup] = await db.query('SELECT id FROM users WHERE email = ? AND id <> ?', [email, id]);
  if (dup.length) throw new HttpError(409, 'Email already used', [{ field: 'email', message: 'an account with this email already exists' }]);
  await db.query('UPDATE users SET email = ? WHERE id = ?', [email, id]);
  return getUserById(id);
}

// Deleting needs the password. An administrator account can never be deleted from here (the settings page does not even offer it).
async function deleteAccount(id, currentPassword) {
  const [[me]] = await db.query('SELECT role FROM users WHERE id = ?', [id]);
  if (me && me.role === 'admin') throw new HttpError(403, 'An administrator account cannot be deleted');
  await assertPassword(id, currentPassword);
  await deleteUser(id);
}

async function setAvatar(id, filePath) {
  const [rows] = await db.query('SELECT avatar_path FROM users WHERE id = ?', [id]);
  await db.query('UPDATE users SET avatar_path = ? WHERE id = ?', [filePath, id]);
  removeUploadedFile(rows[0] && rows[0].avatar_path);
  return getUserById(id);
}

// Deleting a user also deletes their uploaded files (database rows go away through ON DELETE CASCADE).
async function deleteUser(id) {
  const [imgs] = await db.query('SELECT file_path FROM board_images WHERE user_id = ?', [id]);
  const [u] = await db.query('SELECT avatar_path FROM users WHERE id = ?', [id]);
  const [covers] = await db.query('SELECT cover_url FROM collections WHERE user_id = ? AND cover_url IS NOT NULL', [id]);
  await db.query('DELETE FROM users WHERE id = ?', [id]);
  imgs.forEach((i) => removeUploadedFile(i.file_path));
  covers.forEach((c) => removeUploadedFile(c.cover_url));
  removeUploadedFile(u[0] && u[0].avatar_path);
}

function removeUploadedFile(filePath) {
  if (!filePath || !filePath.startsWith('/uploads/')) return;
  const full = path.join(__dirname, '..', '..', 'uploads', path.basename(filePath));
  fs.unlink(full, (err) => { if (err && err.code !== 'ENOENT') console.error('Could not delete', full, err.message); });
}

module.exports = { createUser, getUserById, getUserByUsername, authenticate, signToken, updateProfile, changePassword, changeEmail, isAvailable, assertPassword, deleteAccount, setAvatar, deleteUser, removeUploadedFile };