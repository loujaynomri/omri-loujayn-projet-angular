const router = require('express').Router();
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const { idParam } = require('../utils/params');
const { requireReader } = require('../middleware/auth');
const { validateLibraryEntry } = require('../validators/library');
const library = require('../services/libraryService');

// Every route below is private: the reader can only touch their own library.
router.use(requireReader);

/**
 * @openapi
 * /api/me/library:
 *   get:
 *     tags: [Library]
 *     summary: List my library
 *     description: The logged-in reader's books, with their shelf (tbr, reading, read), rating, review, dates and board status.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: status, schema: { type: string, enum: [tbr, reading, read] }, description: Only this shelf }
 *       - { in: query, name: q, schema: { type: string }, description: Search in title or author }
 *       - { in: query, name: sort, schema: { type: string, enum: [added, title, author, rating, finished], default: added } }
 *       - { in: query, name: order, schema: { type: string, enum: [asc, desc], default: desc } }
 *     responses:
 *       200:
 *         description: The library entries
 *         content:
 *           application/json:
 *             schema: { type: array, items: { $ref: '#/components/schemas/LibraryEntry' } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 */
router.get('/', asyncHandler(async (req, res) => {
  const { status, q, sort = 'added', order = 'desc' } = req.query;
  if (status !== undefined && !['tbr', 'reading', 'read'].includes(status)) throw new HttpError(400, '"status" must be tbr, reading or read');
  if (!['added', 'title', 'author', 'rating', 'finished'].includes(sort)) throw new HttpError(400, '"sort" must be one of: added, title, author, rating, finished');
  if (!['asc', 'desc'].includes(order)) throw new HttpError(400, '"order" must be asc or desc');
  if (q !== undefined && typeof q !== 'string') throw new HttpError(400, '"q" must be text');
  res.json(await library.listLibrary(req.user.id, { status, q: q && q.trim().slice(0, 100), sort, order }));
}));

/**
 * @openapi
 * /api/me/library/export:
 *   get:
 *     tags: [Library]
 *     summary: Export my library as CSV
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: A CSV file (title, author, status, rating, dates, review)
 *         content: { text/csv: { schema: { type: string } } }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 */
router.get('/export', asyncHandler(async (req, res) => {
  res.set('Content-Type', 'text/csv; charset=utf-8').set('Content-Disposition', 'attachment; filename="curio-library.csv"').send('\uFEFF' + await library.exportCsv(req.user.id));
}));

/**
 * @openapi
 * /api/me/library/by-book/{bookId}:
 *   get:
 *     tags: [Library]
 *     summary: Is this book in my library?
 *     description: Used by the book page to show the right shelf buttons. Returns null when the book is not in the library.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: bookId, required: true, schema: { type: integer } }
 *     responses:
 *       200:
 *         description: The entry, or null
 *         content: { application/json: { schema: { nullable: true, allOf: [{ $ref: '#/components/schemas/LibraryEntry' }] } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 */
router.get('/by-book/:bookId', asyncHandler(async (req, res) => {
  res.json(await library.getEntryByBook(req.user.id, idParam(req.params.bookId)));
}));

/**
 * @openapi
 * /api/me/library:
 *   post:
 *     tags: [Library]
 *     summary: Add a book to my library
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content: { application/json: { schema: { $ref: '#/components/schemas/LibraryInput' } } }
 *     responses:
 *       201:
 *         description: The new entry
 *         content: { application/json: { schema: { $ref: '#/components/schemas/LibraryEntry' } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       409: { $ref: '#/components/responses/Conflict' }
 */
router.post('/', asyncHandler(async (req, res) => {
  const { errors, value } = validateLibraryEntry(req.body, true);
  if (errors.length) throw new HttpError(400, 'Validation failed', errors);
  const entry = await library.addToLibrary(req.user.id, value);
  res.status(201).location(`/api/me/library/${entry.id}`).json(entry);
}));

/**
 * @openapi
 * /api/me/library/{id}:
 *   get:
 *     tags: [Library]
 *     summary: Get one library entry
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     responses:
 *       200:
 *         description: The entry
 *         content: { application/json: { schema: { $ref: '#/components/schemas/LibraryEntry' } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.get('/:id', asyncHandler(async (req, res) => res.json(await library.getEntry(req.user.id, idParam(req.params.id)))));

/**
 * @openapi
 * /api/me/library/{id}:
 *   patch:
 *     tags: [Library]
 *     summary: Change shelf, rating, review or dates
 *     description: Send only the fields to change. Shelf rules are tbr books have no dates, reading books have a start date (today if none) and no finish date, and sending a finishDate on a reading book moves it to read. A read book gets today as its finish date if none is sent.
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     requestBody:
 *       required: true
 *       content: { application/json: { schema: { $ref: '#/components/schemas/LibraryUpdate' } } }
 *     responses:
 *       200:
 *         description: The updated entry
 *         content: { application/json: { schema: { $ref: '#/components/schemas/LibraryEntry' } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.patch('/:id', asyncHandler(async (req, res) => {
  const id = idParam(req.params.id);
  const { errors, value } = validateLibraryEntry(req.body, false);
  if (errors.length) throw new HttpError(400, 'Validation failed', errors);
  res.json(await library.updateEntry(req.user.id, id, value));
}));

/**
 * @openapi
 * /api/me/library/{id}:
 *   delete:
 *     tags: [Library]
 *     summary: Remove a book from my library
 *     description: Also deletes the board of that book (and its quotes, images and songs).
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     responses:
 *       204: { description: Removed }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.delete('/:id', asyncHandler(async (req, res) => { await library.removeEntry(req.user.id, idParam(req.params.id)); res.status(204).end(); }));

module.exports = router;
