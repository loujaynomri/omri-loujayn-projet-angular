// Boards, quotes, soundtracks, images, comments, likes and the community feed.
const router = require('express').Router();
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const { idParam, intParam } = require('../utils/params');
const { requireAuth, requireReader, optionalAuth } = require('../middleware/auth');
const { uploadOne } = require('../middleware/upload');
const { validateBoard, validateQuote, validateSoundtrack, validateComment } = require('../validators/board');
const boards = require('../services/boardService');

const check = ({ errors, value }) => { if (errors.length) throw new HttpError(400, 'Validation failed', errors); return value; };

/**
 * @openapi
 * /api/user-books/{id}/board:
 *   post:
 *     tags: [Boards]
 *     summary: Create the board of a library book
 *     description: One board per reader per book. The title defaults to the book title. The board starts private.
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer }, description: Library entry id }]
 *     requestBody:
 *       content: { application/json: { schema: { $ref: '#/components/schemas/BoardInput' } } }
 *     responses:
 *       201:
 *         description: The new board
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Board' } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       409: { $ref: '#/components/responses/Conflict' }
 */
router.post('/user-books/:id/board', requireReader, asyncHandler(async (req, res) => {
  const id = idParam(req.params.id);
  const value = check(validateBoard(req.body || {}, true)); // title is optional on creation
  const board = await boards.createBoard(req.user.id, id, value);
  res.status(201).location(`/api/boards/${board.id}`).json(board);
}));

/**
 * @openapi
 * /api/boards/{id}:
 *   get:
 *     tags: [Boards]
 *     summary: Get a board with its quotes, images and songs
 *     description: Public boards can be read by anyone. A private board is only visible to its owner; for everyone else it answers 404 as if it did not exist.
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     security: [{}, { bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: The board
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Board' } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.get('/boards/:id', optionalAuth, asyncHandler(async (req, res) => res.json(await boards.getBoard(idParam(req.params.id), req.user))));

/**
 * @openapi
 * /api/boards/{id}:
 *   put:
 *     tags: [Boards]
 *     summary: Update a board (owner only)
 *     description: Title, description, Pinterest link, public / private, comments on / off. Send only the fields to change.
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     requestBody:
 *       required: true
 *       content: { application/json: { schema: { $ref: '#/components/schemas/BoardInput' } } }
 *     responses:
 *       200:
 *         description: The updated board
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Board' } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.put('/boards/:id', requireReader, asyncHandler(async (req, res) => {
  const id = idParam(req.params.id);
  res.json(await boards.updateBoard(id, req.user, check(validateBoard(req.body, false))));
}));

/**
 * @openapi
 * /api/boards/{id}:
 *   delete:
 *     tags: [Boards]
 *     summary: Delete a board (owner or admin)
 *     description: Deletes its quotes, songs, comments, likes and image files too.
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     responses:
 *       204: { description: Deleted }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.delete('/boards/:id', requireAuth, asyncHandler(async (req, res) => { await boards.deleteBoard(idParam(req.params.id), req.user); res.status(204).end(); }));

// ---------------- quotes ----------------
/**
 * @openapi
 * /api/boards/{id}/quotes:
 *   post:
 *     tags: [Quotes]
 *     summary: Add a quote to a board (owner only)
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     requestBody:
 *       required: true
 *       content: { application/json: { schema: { $ref: '#/components/schemas/QuoteInput' } } }
 *     responses:
 *       201:
 *         description: The quote
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Quote' } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.post('/boards/:id/quotes', requireReader, asyncHandler(async (req, res) => {
  const id = idParam(req.params.id);
  res.status(201).json(await boards.addQuote(id, req.user, check(validateQuote(req.body, true))));
}));

/**
 * @openapi
 * /api/quotes/{id}:
 *   put:
 *     tags: [Quotes]
 *     summary: Edit a quote (owner only)
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     requestBody:
 *       required: true
 *       content: { application/json: { schema: { $ref: '#/components/schemas/QuoteInput' } } }
 *     responses:
 *       200:
 *         description: The updated quote
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Quote' } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.put('/quotes/:id', requireReader, asyncHandler(async (req, res) => {
  const id = idParam(req.params.id);
  res.json(await boards.updateQuote(id, req.user, check(validateQuote(req.body, false))));
}));

/**
 * @openapi
 * /api/quotes/{id}:
 *   delete:
 *     tags: [Quotes]
 *     summary: Delete a quote (owner only)
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     responses:
 *       204: { description: Deleted }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.delete('/quotes/:id', requireAuth, asyncHandler(async (req, res) => { await boards.deleteQuote(idParam(req.params.id), req.user); res.status(204).end(); }));

// ---------------- soundtracks ----------------
/**
 * @openapi
 * /api/boards/{id}/soundtracks:
 *   post:
 *     tags: [Soundtracks]
 *     summary: Attach a Spotify track, album or playlist (owner only)
 *     description: Paste a normal open.spotify.com link; the type (track / album / playlist) is detected from it.
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     requestBody:
 *       required: true
 *       content: { application/json: { schema: { $ref: '#/components/schemas/SoundtrackInput' } } }
 *     responses:
 *       201:
 *         description: The soundtrack
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Soundtrack' } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.post('/boards/:id/soundtracks', requireReader, asyncHandler(async (req, res) => {
  const id = idParam(req.params.id);
  res.status(201).json(await boards.addSoundtrack(id, req.user, check(validateSoundtrack(req.body, true))));
}));

/**
 * @openapi
 * /api/soundtracks/{id}:
 *   put:
 *     tags: [Soundtracks]
 *     summary: Edit a soundtrack (owner only)
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     requestBody:
 *       required: true
 *       content: { application/json: { schema: { $ref: '#/components/schemas/SoundtrackInput' } } }
 *     responses:
 *       200:
 *         description: The updated soundtrack
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Soundtrack' } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.put('/soundtracks/:id', requireReader, asyncHandler(async (req, res) => {
  const id = idParam(req.params.id);
  res.json(await boards.updateSoundtrack(id, req.user, check(validateSoundtrack(req.body, false))));
}));

/**
 * @openapi
 * /api/soundtracks/{id}:
 *   delete:
 *     tags: [Soundtracks]
 *     summary: Delete a soundtrack (owner only)
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     responses:
 *       204: { description: Deleted }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.delete('/soundtracks/:id', requireAuth, asyncHandler(async (req, res) => { await boards.deleteSoundtrack(idParam(req.params.id), req.user); res.status(204).end(); }));

// ---------------- images ----------------
/**
 * @openapi
 * /api/boards/{id}/images:
 *   post:
 *     tags: [Images]
 *     summary: Upload a moodboard image (owner only)
 *     description: multipart/form-data. 2 MB maximum, jpg / png / webp only, at most 6 images per board. The file gets a random name.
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
 *               altText: { type: string, maxLength: 200 }
 *               caption: { type: string, maxLength: 200 }
 *     responses:
 *       201:
 *         description: The image
 *         content: { application/json: { schema: { $ref: '#/components/schemas/BoardImage' } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       413: { description: The image is larger than 2 MB, content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 */
router.post('/boards/:id/images', requireReader, asyncHandler(async (req, res, next) => {
  req.boardId = idParam(req.params.id);
  await boards.assertCanAddImage(req.boardId, req.user); // owner + quota BEFORE anything is written to disk
  next();
}), uploadOne('image'), asyncHandler(async (req, res) => {
  res.status(201).json(await boards.addImage(req.boardId, req.user, req.file, req.body || {}));
}));

/**
 * @openapi
 * /api/images/{id}:
 *   patch:
 *     tags: [Images]
 *     summary: Change the alt text or caption of an image (owner only)
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { type: object, properties: { altText: { type: string, nullable: true }, caption: { type: string, nullable: true } } }
 *     responses:
 *       200:
 *         description: The image
 *         content: { application/json: { schema: { $ref: '#/components/schemas/BoardImage' } } }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.patch('/images/:id', requireReader, asyncHandler(async (req, res) => {
  const b = req.body || {};
  for (const f of ['altText', 'caption']) if (b[f] !== undefined && b[f] !== null && typeof b[f] !== 'string') throw new HttpError(400, `"${f}" must be text`);
  res.json(await boards.updateImage(idParam(req.params.id), req.user, b));
}));

/**
 * @openapi
 * /api/images/{id}:
 *   delete:
 *     tags: [Images]
 *     summary: Delete an image (owner only)
 *     description: Removes the file from the uploads folder and the row from the database.
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     responses:
 *       204: { description: Deleted }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.delete('/images/:id', requireAuth, asyncHandler(async (req, res) => { await boards.deleteImage(idParam(req.params.id), req.user); res.status(204).end(); }));

// ---------------- comments and likes ----------------
/**
 * @openapi
 * /api/boards/{id}/comments:
 *   get:
 *     tags: [Community]
 *     summary: Comments of a public board (newest first)
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     security: [{}, { bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: The comments
 *         content: { application/json: { schema: { type: array, items: { $ref: '#/components/schemas/Comment' } } } }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.get('/boards/:id/comments', optionalAuth, asyncHandler(async (req, res) => res.json(await boards.listComments(idParam(req.params.id), req.user))));

/**
 * @openapi
 * /api/boards/{id}/comments:
 *   post:
 *     tags: [Community]
 *     summary: Comment on a board
 *     description: Login required. Answers 403 when the owner turned comments off.
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     requestBody:
 *       required: true
 *       content: { application/json: { schema: { type: object, required: [body], properties: { body: { type: string, maxLength: 1000 } } } } }
 *     responses:
 *       201:
 *         description: The comment
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Comment' } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.post('/boards/:id/comments', requireReader, asyncHandler(async (req, res) => {
  const id = idParam(req.params.id);
  res.status(201).json(await boards.addComment(id, req.user, check(validateComment(req.body)).body));
}));

/**
 * @openapi
 * /api/comments/{id}:
 *   delete:
 *     tags: [Community]
 *     summary: Delete a comment (its author, the board owner or an admin)
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     responses:
 *       204: { description: Deleted }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.delete('/comments/:id', requireAuth, asyncHandler(async (req, res) => { await boards.deleteComment(idParam(req.params.id), req.user); res.status(204).end(); }));

/**
 * @openapi
 * /api/boards/{id}/like:
 *   put:
 *     tags: [Community]
 *     summary: Like a board
 *     description: Liking twice still counts once (the call is idempotent).
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     responses:
 *       200:
 *         description: New like state
 *         content: { application/json: { schema: { $ref: '#/components/schemas/LikeState' } } }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.put('/boards/:id/like', requireReader, asyncHandler(async (req, res) => res.json(await boards.setLike(idParam(req.params.id), req.user, true))));

/**
 * @openapi
 * /api/boards/{id}/like:
 *   delete:
 *     tags: [Community]
 *     summary: Remove my like from a board
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     responses:
 *       200:
 *         description: New like state
 *         content: { application/json: { schema: { $ref: '#/components/schemas/LikeState' } } }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.delete('/boards/:id/like', requireReader, asyncHandler(async (req, res) => res.json(await boards.setLike(idParam(req.params.id), req.user, false))));

// ---------------- public lists ----------------
/**
 * @openapi
 * /api/community/boards:
 *   get:
 *     tags: [Community]
 *     summary: Public boards of all readers
 *     description: Only public boards are returned. Used by the Community page and the Discover teaser.
 *     parameters:
 *       - { in: query, name: sort, schema: { type: string, enum: [newest, liked], default: newest } }
 *       - { in: query, name: q, schema: { type: string }, description: Search the boards by book title, author, board title or reader name }
 *       - { in: query, name: username, schema: { type: string }, description: Only the public boards of this reader }
 *       - { in: query, name: page, schema: { type: integer, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, default: 12, maximum: 50 } }
 *     security: [{}, { bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: A page of board cards
 *         content: { application/json: { schema: { $ref: '#/components/schemas/BoardPage' } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 */
router.get('/community/boards', optionalAuth, asyncHandler(async (req, res) => {
  const sort = req.query.sort || 'newest';
  if (!['newest', 'liked'].includes(sort)) throw new HttpError(400, '"sort" must be newest or liked');
  const txt = (v, name) => { if (v === undefined) return undefined; if (typeof v !== 'string') throw new HttpError(400, `"${name}" must be a single text value`); return v.trim().slice(0, 100) || undefined; };
  res.json(await boards.listPublicBoards(req.user, {
    sort, q: txt(req.query.q, 'q'), username: txt(req.query.username, 'username'), page: intParam(req.query.page, { name: 'page', def: 1, max: 100000 }), limit: intParam(req.query.limit, { name: 'limit', def: 12, max: 50 }),
  }));
}));

/**
 * @openapi
 * /api/books/{id}/boards:
 *   get:
 *     tags: [Community]
 *     summary: Public boards made for one book
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     security: [{}, { bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Board cards
 *         content: { application/json: { schema: { $ref: '#/components/schemas/BoardPage' } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 */
router.get('/books/:id/boards', optionalAuth, asyncHandler(async (req, res) => res.json(await boards.listPublicBoards(req.user, { bookId: idParam(req.params.id), sort: 'liked', limit: 3 }))));

module.exports = router;
