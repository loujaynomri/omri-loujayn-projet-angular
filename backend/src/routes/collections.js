// Collections: themed lists of books, with likes. Full CRUD for the owner, public reading for everyone.
const router = require('express').Router();
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const { idParam, intParam } = require('../utils/params');
const { requireAuth, requireReader, optionalAuth } = require('../middleware/auth');
const { uploadOne } = require('../middleware/upload');
const { validateCollection, validateBookRef, validateOrder } = require('../validators/collection');
const collections = require('../services/collectionService');

const check = ({ errors, value }) => { if (errors.length) throw new HttpError(400, 'Validation failed', errors); return value; };

/**
 * @openapi
 * /api/collections:
 *   get:
 *     tags: [Collections]
 *     summary: Browse the public collections
 *     description: Only public collections that contain at least one book. Newest or most liked first.
 *     security: [{}, { bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: q, schema: { type: string }, description: Search a title, a description or a reader }
 *       - { in: query, name: sort, schema: { type: string, enum: [newest, liked], default: newest } }
 *       - { in: query, name: page, schema: { type: integer, minimum: 1, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, minimum: 1, maximum: 50, default: 12 } }
 *     responses:
 *       200:
 *         description: One page of collections
 *         content: { application/json: { schema: { $ref: '#/components/schemas/CollectionPage' } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 */
router.get('/', optionalAuth, asyncHandler(async (req, res) => {
  const sort = req.query.sort || 'newest';
  if (!['newest', 'liked'].includes(sort)) throw new HttpError(400, '"sort" must be newest or liked');
  const q = typeof req.query.q === 'string' && req.query.q.trim() ? req.query.q.trim().slice(0, 100) : undefined;
  const page = intParam(req.query.page, { name: 'page', def: 1 });
  const limit = intParam(req.query.limit, { name: 'limit', def: 12, max: 50 });
  res.json(await collections.listPublic(req.user, { sort, q, page, limit }));
}));

/**
 * @openapi
 * /api/collections/mine:
 *   get:
 *     tags: [Collections]
 *     summary: My collections (public and private)
 *     description: With ?bookId=, each collection also tells whether it already contains that book (used by the "Add to a collection" button).
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: bookId, schema: { type: integer }, description: Adds a hasBook flag to every collection }
 *     responses:
 *       200:
 *         description: My collections, newest first
 *         content: { application/json: { schema: { type: array, items: { $ref: '#/components/schemas/CollectionCard' } } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 */
router.get('/mine', requireReader, asyncHandler(async (req, res) => {
  const bookId = req.query.bookId === undefined ? undefined : intParam(req.query.bookId, { name: 'bookId' });
  res.json(await collections.listMine(req.user, bookId));
}));

/**
 * @openapi
 * /api/collections:
 *   post:
 *     tags: [Collections]
 *     summary: Create a collection
 *     description: At most 50 collections per reader. A new collection is public unless you say otherwise. The cover picture is uploaded afterwards with PUT /api/collections/{id}/cover.
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content: { application/json: { schema: { $ref: '#/components/schemas/CollectionInput' } } }
 *     responses:
 *       201:
 *         description: The new collection
 *         content: { application/json: { schema: { $ref: '#/components/schemas/CollectionDetail' } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       409: { $ref: '#/components/responses/Conflict' }
 */
router.post('/', requireReader, asyncHandler(async (req, res) => {
  const c = await collections.createCollection(req.user, check(validateCollection(req.body, true)));
  res.status(201).location(`/api/collections/${c.id}`).json(c);
}));

/**
 * @openapi
 * /api/collections/{id}:
 *   get:
 *     tags: [Collections]
 *     summary: Get a collection with its books
 *     description: Public collections can be read by anyone. A private collection is only visible to its owner; for everyone else it answers 404 as if it did not exist.
 *     security: [{}, { bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     responses:
 *       200:
 *         description: The collection
 *         content: { application/json: { schema: { $ref: '#/components/schemas/CollectionDetail' } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.get('/:id', optionalAuth, asyncHandler(async (req, res) => res.json(await collections.getCollection(idParam(req.params.id), req.user))));

/**
 * @openapi
 * /api/collections/{id}:
 *   put:
 *     tags: [Collections]
 *     summary: Edit a collection
 *     description: Owner only. Send only the fields that change.
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     requestBody:
 *       required: true
 *       content: { application/json: { schema: { $ref: '#/components/schemas/CollectionInput' } } }
 *     responses:
 *       200:
 *         description: The updated collection
 *         content: { application/json: { schema: { $ref: '#/components/schemas/CollectionDetail' } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.put('/:id', requireReader, asyncHandler(async (req, res) => res.json(await collections.updateCollection(idParam(req.params.id), req.user, check(validateCollection(req.body, false))))));

/**
 * @openapi
 * /api/collections/{id}:
 *   delete:
 *     tags: [Collections]
 *     summary: Delete a collection
 *     description: Owner or administrator. Its likes are deleted too; the books themselves stay in the catalogue.
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     responses:
 *       204: { description: Deleted }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.delete('/:id', requireAuth, asyncHandler(async (req, res) => { await collections.deleteCollection(idParam(req.params.id), req.user); res.status(204).end(); }));

/**
 * @openapi
 * /api/collections/{id}/cover:
 *   put:
 *     tags: [Collections]
 *     summary: Upload the cover picture of a collection
 *     description: Owner only. multipart/form-data, field "image". 2 MB maximum, jpg / png / webp only. The file gets a random name and replaces the previous cover. Without a cover, the covers of the first books are shown.
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [image]
 *             properties:
 *               image: { type: string, format: binary }
 *     responses:
 *       200:
 *         description: The collection with its new cover
 *         content: { application/json: { schema: { $ref: '#/components/schemas/CollectionDetail' } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       413: { description: The image is larger than 2 MB, content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 */
router.put('/:id/cover', requireReader, asyncHandler(async (req, res, next) => {
  req.collectionId = idParam(req.params.id);
  await collections.assertOwner(req.collectionId, req.user); // owner check BEFORE anything is written to disk
  next();
}), uploadOne('image'), asyncHandler(async (req, res) => {
  res.json(await collections.setCover(req.collectionId, req.user, req.file));
}));

/**
 * @openapi
 * /api/collections/{id}/cover:
 *   delete:
 *     tags: [Collections]
 *     summary: Remove the cover picture of a collection
 *     description: Owner only. The picture file is deleted too.
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     responses:
 *       200:
 *         description: The collection without cover
 *         content: { application/json: { schema: { $ref: '#/components/schemas/CollectionDetail' } } }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.delete('/:id/cover', requireReader, asyncHandler(async (req, res) => res.json(await collections.removeCover(idParam(req.params.id), req.user))));

/**
 * @openapi
 * /api/collections/{id}/books:
 *   post:
 *     tags: [Collections]
 *     summary: Add a book to a collection
 *     description: Owner only. The book goes to the end of the list. A book can be in several collections, but only once in the same one (409). At most 100 books per collection.
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     requestBody:
 *       required: true
 *       content: { application/json: { schema: { type: object, required: [bookId], properties: { bookId: { type: integer, example: 12 } } } } }
 *     responses:
 *       201:
 *         description: The collection with its books
 *         content: { application/json: { schema: { $ref: '#/components/schemas/CollectionDetail' } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       409: { $ref: '#/components/responses/Conflict' }
 */
router.post('/:id/books', requireReader, asyncHandler(async (req, res) => {
  const { bookId } = check(validateBookRef(req.body));
  res.status(201).json(await collections.addBook(idParam(req.params.id), req.user, bookId));
}));

/**
 * @openapi
 * /api/collections/{id}/books/{bookId}:
 *   delete:
 *     tags: [Collections]
 *     summary: Remove a book from a collection
 *     description: Owner only. The book stays in the catalogue.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *       - { in: path, name: bookId, required: true, schema: { type: integer } }
 *     responses:
 *       204: { description: Removed }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.delete('/:id/books/:bookId', requireReader, asyncHandler(async (req, res) => {
  await collections.removeBook(idParam(req.params.id), req.user, idParam(req.params.bookId));
  res.status(204).end();
}));

/**
 * @openapi
 * /api/collections/{id}/order:
 *   put:
 *     tags: [Collections]
 *     summary: Reorder the books of a collection
 *     description: Owner only. Send ALL the book ids of the collection, in the new order.
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     requestBody:
 *       required: true
 *       content: { application/json: { schema: { type: object, required: [bookIds], properties: { bookIds: { type: array, items: { type: integer }, example: [5, 2, 9] } } } } }
 *     responses:
 *       200:
 *         description: The collection with its books in the new order
 *         content: { application/json: { schema: { $ref: '#/components/schemas/CollectionDetail' } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.put('/:id/order', requireReader, asyncHandler(async (req, res) => {
  const { bookIds } = check(validateOrder(req.body));
  res.json(await collections.reorder(idParam(req.params.id), req.user, bookIds));
}));

/**
 * @openapi
 * /api/collections/{id}/like:
 *   put:
 *     tags: [Collections]
 *     summary: Like a collection
 *     description: One like per reader (liking twice changes nothing). Works on public collections, and on your own private ones.
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     responses:
 *       200:
 *         description: New like state
 *         content: { application/json: { schema: { $ref: '#/components/schemas/LikeState' } } }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.put('/:id/like', requireReader, asyncHandler(async (req, res) => res.json(await collections.setLike(idParam(req.params.id), req.user, true))));

/**
 * @openapi
 * /api/collections/{id}/like:
 *   delete:
 *     tags: [Collections]
 *     summary: Remove my like from a collection
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     responses:
 *       200:
 *         description: New like state
 *         content: { application/json: { schema: { $ref: '#/components/schemas/LikeState' } } }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.delete('/:id/like', requireReader, asyncHandler(async (req, res) => res.json(await collections.setLike(idParam(req.params.id), req.user, false))));

module.exports = router;
