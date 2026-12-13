const router = require('express').Router();
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const readers = require('../services/readerService');
const collections = require('../services/collectionService');
const { optionalAuth } = require('../middleware/auth');

const USERNAME = /^[A-Za-z0-9_]{3,30}$/;
const name = (v) => { if (!USERNAME.test(v)) throw new HttpError(400, 'Invalid username'); return v; };

/**
 * @openapi
 * /api/users/{username}:
 *   get:
 *     tags: [Readers]
 *     summary: Public profile of a reader
 *     description: Username, bio, number of public boards and, for each shelf, whether it is public (and its size if so). Their boards are listed by GET /api/community/boards?username=...
 *     parameters: [{ in: path, name: username, required: true, schema: { type: string } }]
 *     responses:
 *       200: { description: The profile, content: { application/json: { schema: { type: object } } } }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.get('/:username', asyncHandler(async (req, res) => res.json(await readers.getProfile(name(req.params.username)))));

/**
 * @openapi
 * /api/users/{username}/shelves/{status}:
 *   get:
 *     tags: [Readers]
 *     summary: The books on one PUBLIC shelf of a reader
 *     description: A private shelf answers { public false, entries [] }.
 *     parameters:
 *       - { in: path, name: username, required: true, schema: { type: string } }
 *       - { in: path, name: status, required: true, schema: { type: string, enum: [tbr, reading, read] } }
 *     responses:
 *       200: { description: The shelf, content: { application/json: { schema: { type: object } } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.get('/:username/shelves/:status', asyncHandler(async (req, res) => {
  if (!['tbr', 'reading', 'read'].includes(req.params.status)) throw new HttpError(400, 'status must be tbr, reading or read');
  res.json(await readers.getShelf(name(req.params.username), req.params.status));
}));

/**
 * @openapi
 * /api/users/{username}/collections:
 *   get:
 *     tags: [Readers]
 *     summary: The public collections of a reader
 *     description: Only public collections that contain at least one book.
 *     security: [{}, { bearerAuth: [] }]
 *     parameters: [{ in: path, name: username, required: true, schema: { type: string } }]
 *     responses:
 *       200:
 *         description: Their collections, newest first
 *         content: { application/json: { schema: { type: array, items: { $ref: '#/components/schemas/CollectionCard' } } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.get('/:username/collections', optionalAuth, asyncHandler(async (req, res) => res.json(await collections.listOfReader(req.user, name(req.params.username)))));

module.exports = router;
