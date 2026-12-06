const router = require('express').Router();
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const { requireAuth } = require('../middleware/auth');
const { validateRegister, validateLogin } = require('../validators/auth');
const users = require('../services/userService');

/**
 * @openapi
 * /api/auth/register:
 *   post:
 *     tags: [Auth]
 *     summary: Create a reader account
 *     description: Public endpoint. The password is stored hashed (bcrypt). Returns a token so the user is logged in right away.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/RegisterInput' }
 *     responses:
 *       201:
 *         description: Account created
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/AuthResponse' }
 *       400:
 *         description: Validation failed
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ValidationError' }
 *       409:
 *         description: The username or email is already used
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ValidationError' }
 */
router.post('/register', asyncHandler(async (req, res) => {
  const { errors, value } = validateRegister(req.body);
  if (errors.length) throw new HttpError(400, 'Validation failed', errors);
  const user = await users.createUser(value);
  res.status(201).json({ token: users.signToken(user), user });
}));

/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Log in
 *     description: Public endpoint. Returns a JWT token (valid 7 days). Copy it, click **Authorize** at the top of this page and paste it to call the protected endpoints.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/LoginInput' }
 *     responses:
 *       200:
 *         description: Logged in
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/AuthResponse' }
 *       400:
 *         description: Missing email or password
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ValidationError' }
 *       401:
 *         description: Invalid email or password (the message never says which one is wrong)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.post('/login', asyncHandler(async (req, res) => {
  const { errors, value } = validateLogin(req.body);
  if (errors.length) throw new HttpError(400, 'Validation failed', errors);
  const user = await users.authenticate(value.email, value.password);
  res.json({ token: users.signToken(user), user });
}));

/**
 * @openapi
 * /api/auth/me:
 *   get:
 *     tags: [Auth]
 *     summary: Get the logged-in user
 *     description: Returns the profile of the user who owns the token. Angular calls it on startup to restore the session.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: The current user
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/User' }
 *       401:
 *         description: Missing, invalid or expired token
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.get('/me', requireAuth, asyncHandler(async (req, res) => {
  const user = await users.getUserById(req.user.id);
  if (!user) throw new HttpError(401, 'This account no longer exists');
  res.json(user);
}));

module.exports = router;
