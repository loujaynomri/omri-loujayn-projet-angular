// Account & settings of the logged-in reader: shelf privacy, username, email, password, account deletion.
const router = require('express').Router();
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const { requireAuth, requireReader } = require('../middleware/auth');
const users = require('../services/userService');
const { validateProfile } = require('../validators/user');
const { validateUsernameChange, validateEmailChange, validatePasswordChange, validateDeleteAccount } = require('../validators/auth');

/**
 * @openapi
 * /api/me/privacy:
 *   patch:
 *     tags: [Library]
 *     summary: Make a shelf public or private
 *     description: Controls who can see your Read, TBR and Currently Reading shelves (and the reviews written on them). Send only the shelves to change.
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               readVisibility: { type: string, enum: [private, public] }
 *               tbrVisibility: { type: string, enum: [private, public] }
 *               readingVisibility: { type: string, enum: [private, public] }
 *     responses:
 *       200:
 *         description: The updated user
 *         content: { application/json: { schema: { $ref: '#/components/schemas/User' } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 */
router.patch('/privacy', requireReader, asyncHandler(async (req, res) => {
  const b = req.body && typeof req.body === 'object' ? req.body : {};
  const value = {}; const errors = [];
  for (const f of ['readVisibility', 'tbrVisibility', 'readingVisibility']) {
    if (b[f] === undefined) continue;
    if (!['private', 'public'].includes(b[f])) errors.push({ field: f, message: `${f} must be private or public` }); else value[f] = b[f];
  }
  if (!errors.length && !Object.keys(value).length) errors.push({ field: 'body', message: 'send at least one shelf to update' });
  if (errors.length) throw new HttpError(400, 'Validation failed', errors);
  res.json(await users.updateProfile(req.user.id, value));
}));

/**
 * @openapi
 * /api/me/bio:
 *   patch:
 *     tags: [Account]
 *     summary: Change my bio (the short text on my public profile)
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content: { application/json: { schema: { type: object, required: [bio], properties: { bio: { type: string, nullable: true, maxLength: 300, description: 'Empty or null removes the bio' } } } } }
 *     responses:
 *       200:
 *         description: The updated user
 *         content: { application/json: { schema: { $ref: '#/components/schemas/User' } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 */
router.patch('/bio', requireReader, asyncHandler(async (req, res) => {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const { errors, value } = validateProfile({ bio: body.bio === undefined ? null : body.bio });
  if (errors.length) throw new HttpError(400, 'Validation failed', errors);
  res.json(await users.updateProfile(req.user.id, { bio: value.bio }));
}));

/**
 * @openapi
 * /api/me/availability:
 *   get:
 *     tags: [Account]
 *     summary: Is this username / email free?
 *     description: Lets the settings page warn live ("already used") before saving. Your own current username and email count as free.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: username, schema: { type: string } }
 *       - { in: query, name: email, schema: { type: string } }
 *     responses:
 *       200:
 *         description: true means "free to use". Only the fields you asked about are returned.
 *         content: { application/json: { schema: { type: object, properties: { username: { type: boolean }, email: { type: boolean } } } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 */
router.get('/availability', requireAuth, asyncHandler(async (req, res) => {
  const { username, email } = req.query;
  const q = {};
  if (username !== undefined) {
    if (typeof username !== 'string' || !/^[A-Za-z0-9_]{3,30}$/.test(username.trim())) throw new HttpError(400, 'Invalid username');
    q.username = username.trim();
  }
  if (email !== undefined) {
    if (typeof email !== 'string' || email.length > 120) throw new HttpError(400, 'Invalid email');
    q.email = email.trim().toLowerCase();
  }
  if (!Object.keys(q).length) throw new HttpError(400, 'Ask about "username" or "email"');
  res.json(await users.isAvailable(req.user.id, q));
}));

/**
 * @openapi
 * /api/me/username:
 *   patch:
 *     tags: [Account]
 *     summary: Change my username
 *     description: The username must not be used by another reader. Returns a fresh token because the username is stored inside it.
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content: { application/json: { schema: { type: object, required: [username], properties: { username: { type: string } } } } }
 *     responses:
 *       200:
 *         description: Updated user and a fresh token
 *         content: { application/json: { schema: { $ref: '#/components/schemas/AuthResponse' } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       409: { description: Username already taken }
 */
router.patch('/username', requireAuth, asyncHandler(async (req, res) => {
  const { errors, value } = validateUsernameChange(req.body);
  if (errors.length) throw new HttpError(400, 'Validation failed', errors);
  const user = await users.updateProfile(req.user.id, { username: value.username });
  res.json({ token: users.signToken(user), user });
}));

/**
 * @openapi
 * /api/me/email:
 *   patch:
 *     tags: [Account]
 *     summary: Change my email
 *     description: Needs the current password. The email must not be used by another account.
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content: { application/json: { schema: { type: object, required: [email, currentPassword], properties: { email: { type: string }, currentPassword: { type: string } } } } }
 *     responses:
 *       200:
 *         description: The updated user
 *         content: { application/json: { schema: { $ref: '#/components/schemas/User' } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       409: { description: Email already used }
 */
router.patch('/email', requireAuth, asyncHandler(async (req, res) => {
  const { errors, value } = validateEmailChange(req.body);
  if (errors.length) throw new HttpError(400, 'Validation failed', errors);
  res.json(await users.changeEmail(req.user.id, value.email, value.currentPassword));
}));

/**
 * @openapi
 * /api/me/password:
 *   put:
 *     tags: [Account]
 *     summary: Change my password
 *     description: Needs the old password, the new one and its confirmation.
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [currentPassword, newPassword, confirmPassword]
 *             properties:
 *               currentPassword: { type: string }
 *               newPassword: { type: string }
 *               confirmPassword: { type: string }
 *     responses:
 *       204: { description: Password changed }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 */
router.put('/password', requireAuth, asyncHandler(async (req, res) => {
  const { errors, value } = validatePasswordChange(req.body);
  if (errors.length) throw new HttpError(400, 'Validation failed', errors);
  await users.changePassword(req.user.id, value.currentPassword, value.newPassword);
  res.status(204).end();
}));

/**
 * @openapi
 * /api/me:
 *   delete:
 *     tags: [Account]
 *     summary: Delete my account
 *     description: Needs the password. Permanently removes the reader, their library, boards, collections and uploaded pictures. Administrator accounts cannot be deleted (403).
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content: { application/json: { schema: { type: object, required: [currentPassword], properties: { currentPassword: { type: string } } } } }
 *     responses:
 *       204: { description: Account deleted }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 */
router.delete('/', requireAuth, asyncHandler(async (req, res) => {
  const { errors, value } = validateDeleteAccount(req.body);
  if (errors.length) throw new HttpError(400, 'Validation failed', errors);
  await users.deleteAccount(req.user.id, value.currentPassword);
  res.status(204).end();
}));

module.exports = router;