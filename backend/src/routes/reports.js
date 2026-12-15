const router = require('express').Router();
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const { requireReader } = require('../middleware/auth');
const { validateReport, CATEGORIES } = require('../validators/report');
const reports = require('../services/reportService');

/**
 * @openapi
 * /api/reports/categories:
 *   get:
 *     tags: [Reports]
 *     summary: The reasons a reader can choose when reporting
 *     responses:
 *       200:
 *         description: Reasons
 *         content: { application/json: { schema: { type: array, items: { type: object, properties: { value: { type: string }, label: { type: string } } } } } }
 */
router.get('/categories', (req, res) => res.json(Object.entries(CATEGORIES).map(([value, label]) => ({ value, label }))));

/**
 * @openapi
 * /api/reports:
 *   post:
 *     tags: [Reports]
 *     summary: Report a board, a picture, a comment or a collection
 *     description: >
 *       Readers only (administrators moderate, they do not report). The content must be public and must not be yours.
 *       One open report per reader and content, 20 reports a day at most.
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [targetType, targetId, category]
 *             properties:
 *               targetType: { type: string, enum: [board, board_comment, book_comment, collection, image] }
 *               targetId: { type: integer, example: 12 }
 *               category: { type: string, enum: [inappropriate_image, hate_speech, harassment, violence, sexual, spam, copyright, other] }
 *               details: { type: string, maxLength: 500, description: 'Required (5 characters) when the reason is "other"' }
 *     responses:
 *       201: { description: Report created }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { description: Administrators cannot report }
 *       404: { description: The content does not exist (any more) }
 *       409: { description: You already reported this }
 *       429: { description: Too many reports today }
 */
router.post('/', requireReader, asyncHandler(async (req, res) => {
  const { errors, value } = validateReport(req.body);
  if (errors.length) throw new HttpError(400, 'Validation failed', errors);
  res.status(201).json(await reports.createReport(req.user, value));
}));

module.exports = router;
