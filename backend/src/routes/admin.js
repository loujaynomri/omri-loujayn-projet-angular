const router = require('express').Router();
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const { idParam } = require('../utils/params');
const { requireAdmin } = require('../middleware/auth');
const { validateResolve, TARGET_TYPES, CATEGORIES } = require('../validators/report');
const reports = require('../services/reportService');

// Everything below is for administrators only.
router.use(requireAdmin);

/**
 * @openapi
 * /api/admin/stats:
 *   get:
 *     tags: [Admin]
 *     summary: Dashboard numbers (reports and the platform)
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: The numbers }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { description: Administrator access required }
 */
router.get('/stats', asyncHandler(async (req, res) => res.json(await reports.stats())));

/**
 * @openapi
 * /api/admin/reports:
 *   get:
 *     tags: [Admin]
 *     summary: List the reports
 *     description: Open reports first, then the latest. Each report carries the content that was reported (or what it said, if it was removed).
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: status, schema: { type: string, enum: [open, resolved, dismissed, all], default: open } }
 *       - { in: query, name: type, schema: { type: string, enum: [board, board_comment, book_comment, collection, image] } }
 *       - { in: query, name: category, schema: { type: string } }
 *       - { in: query, name: page, schema: { type: integer, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, default: 10, maximum: 50 } }
 *     responses:
 *       200: { description: A page of reports }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { description: Administrator access required }
 */
router.get('/reports', asyncHandler(async (req, res) => {
  const { status = 'open', type, category } = req.query;
  if (!['open', 'resolved', 'dismissed', 'all'].includes(status)) throw new HttpError(400, '"status" must be open, resolved, dismissed or all');
  if (type !== undefined && !TARGET_TYPES.includes(type)) throw new HttpError(400, `"type" must be one of: ${TARGET_TYPES.join(', ')}`);
  if (category !== undefined && !Object.keys(CATEGORIES).includes(category)) throw new HttpError(400, 'unknown "category"');
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
  res.json(await reports.listReports({ status, type, category, page, limit }));
}));

/**
 * @openapi
 * /api/admin/reports/{id}/resolve:
 *   post:
 *     tags: [Admin]
 *     summary: Decide a report
 *     description: >
 *       "remove_content" deletes the reported content (and closes every open report about it).
 *       "dismiss" keeps the content and closes this report. A short note can be added.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     requestBody:
 *       required: true
 *       content: { application/json: { schema: { type: object, required: [action], properties: { action: { type: string, enum: [dismiss, remove_content] }, note: { type: string, maxLength: 500 } } } } }
 *     responses:
 *       200: { description: The updated report }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { description: Administrator access required }
 *       404: { description: Report not found }
 *       409: { description: Already handled }
 */
router.post('/reports/:id/resolve', asyncHandler(async (req, res) => {
  const { errors, value } = validateResolve(req.body);
  if (errors.length) throw new HttpError(400, 'Validation failed', errors);
  res.json(await reports.resolveReport(req.user, idParam(req.params.id), value));
}));

module.exports = router;
