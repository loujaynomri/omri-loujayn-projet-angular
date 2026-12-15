const router = require('express').Router();
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const { requireReader } = require('../middleware/auth');
const { validateYear, validateGoal } = require('../validators/challenge');
const challenges = require('../services/challengeService');

// The reading challenge is private: a reader only sees and changes their own.
router.use(requireReader);

const yearOrFail = (raw) => {
  const { errors, value } = validateYear(raw);
  if (errors.length) throw new HttpError(400, 'Validation failed', errors);
  return value.year;
};

/**
 * @openapi
 * /api/me/challenges:
 *   get:
 *     tags: [Challenges]
 *     summary: My reading challenge of a year
 *     description: The goal (if any), the books finished that year, the pace, the 15 achievements and the years I can browse. Defaults to the current year.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: year, schema: { type: integer, example: 2026 } }
 *     responses:
 *       200:
 *         description: The challenge of that year
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Challenge' } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 */
router.get('/', asyncHandler(async (req, res) => {
  const year = req.query.year === undefined ? new Date().getUTCFullYear() : yearOrFail(req.query.year);
  res.json(await challenges.getChallenge(req.user.id, year));
}));

/**
 * @openapi
 * /api/me/challenges/{year}:
 *   put:
 *     tags: [Challenges]
 *     summary: Set or change my goal for a year
 *     description: How many books I want to read. Only for this year or the next one.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: year, required: true, schema: { type: integer, example: 2026 } }
 *     requestBody:
 *       required: true
 *       content: { application/json: { schema: { type: object, required: [goal], properties: { goal: { type: integer, minimum: 1, maximum: 1000, example: 40 } } } } }
 *     responses:
 *       200:
 *         description: The updated challenge
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Challenge' } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 */
router.put('/:year', asyncHandler(async (req, res) => {
  const year = yearOrFail(req.params.year);
  const { errors, value } = validateGoal(req.body, year);
  if (errors.length) throw new HttpError(400, 'Validation failed', errors);
  res.json(await challenges.setGoal(req.user.id, year, value.goal));
}));

/**
 * @openapi
 * /api/me/challenges/{year}:
 *   delete:
 *     tags: [Challenges]
 *     summary: Remove my goal for a year
 *     description: Only the goal is removed. The books I finished stay in my library.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: year, required: true, schema: { type: integer, example: 2026 } }
 *     responses:
 *       204: { description: Goal removed }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 */
router.delete('/:year', asyncHandler(async (req, res) => {
  await challenges.removeGoal(req.user.id, yearOrFail(req.params.year));
  res.status(204).end();
}));

module.exports = router;
