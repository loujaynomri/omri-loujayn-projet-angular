// Settings of the logged-in reader (for now: who can see each shelf).
const router = require('express').Router();
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const { requireAuth } = require('../middleware/auth');
const users = require('../services/userService');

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
router.patch('/privacy', requireAuth, asyncHandler(async (req, res) => {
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

module.exports = router;