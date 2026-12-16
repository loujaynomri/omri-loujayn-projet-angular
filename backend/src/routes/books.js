const router = require('express').Router();
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const { intParam, numberParam, idParam } = require('../utils/params');
const { requireAdmin, requireAuth, requireReader, optionalAuth } = require('../middleware/auth');
const { validateBook } = require('../validators/book');
const books = require('../services/bookService');
const library = require('../services/libraryService');
const bookComments = require('../services/bookCommentService');

/**
 * @openapi
 * /api/books:
 *   get:
 *     tags: [Books]
 *     summary: Search and list books
 *     description: >
 *       Public endpoint. Combine any of the filters; results are sorted and paginated.
 *       Rating is the readers' average when readers have rated the book, otherwise the dataset's rating.
 *     parameters:
 *       - { in: query, name: q, schema: { type: string }, description: "Search in title, author name or ISBN", example: hunger }
 *       - { in: query, name: genre, schema: { type: string }, description: "Genre name. Several genres separated by commas (a book matching any of them is returned)", example: "Romance,Fantasy" }
 *       - { in: query, name: author, schema: { type: string }, description: "Part of the author's name", example: Maas }
 *       - { in: query, name: yearFrom, schema: { type: integer }, description: "Published in or after this year", example: 2010 }
 *       - { in: query, name: yearTo, schema: { type: integer }, description: "Published in or before this year", example: 2024 }
 *       - { in: query, name: year, schema: { type: integer }, description: "Published exactly in this year (overrides yearFrom / yearTo)", example: 2014 }
 *       - { in: query, name: language, schema: { type: string }, description: "Language name", example: English }
 *       - { in: query, name: minRating, schema: { type: number, minimum: 0, maximum: 5 }, description: "Minimum average rating", example: 4 }
 *       - { in: query, name: trending, schema: { type: boolean }, description: "Only trending books" }
 *       - { in: query, name: sort, schema: { type: string, enum: [popular, rating, title, year, added], default: popular }, description: "Sort field" }
 *       - { in: query, name: order, schema: { type: string, enum: [asc, desc] }, description: "Sort direction (default: asc for title, desc for the others)" }
 *       - { in: query, name: page, schema: { type: integer, minimum: 1, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, minimum: 1, maximum: 50, default: 12 }, description: "Books per page" }
 *     responses:
 *       200:
 *         description: A page of books
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/BookPage' }
 *       400:
 *         description: A query parameter is invalid
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.get('/', asyncHandler(async (req, res) => {
  const { q, genre, author, language, trending, sort = 'popular', order } = req.query;
  if (!['popular', 'rating', 'title', 'year', 'added'].includes(sort)) throw new HttpError(400, '"sort" must be one of: popular, rating, title, year, added');
  if (order !== undefined && !['asc', 'desc'].includes(order)) throw new HttpError(400, '"order" must be asc or desc');
  if (trending !== undefined && !['true', 'false'].includes(trending)) throw new HttpError(400, '"trending" must be true or false');
  const text = (v, name) => {
    if (v === undefined) return undefined;
    if (typeof v !== 'string') throw new HttpError(400, `"${name}" must be a single text value`);
    return v.trim().slice(0, 100) || undefined;
  };
  const result = await books.listBooks({
    q: text(q, 'q'),
    genres: text(genre, 'genre') ? text(genre, 'genre').split(',').map((g) => g.trim()).filter(Boolean).slice(0, 6) : undefined,
    author: text(author, 'author'),
    yearFrom: req.query.yearFrom === undefined ? undefined : intParam(req.query.yearFrom, { name: 'yearFrom', min: -3000, max: 3000 }),
    yearTo: req.query.yearTo === undefined ? undefined : intParam(req.query.yearTo, { name: 'yearTo', min: -3000, max: 3000 }),
    year: req.query.year === undefined ? undefined : intParam(req.query.year, { name: 'year', min: -3000, max: 3000 }),
    language: text(language, 'language'),
    minRating: numberParam(req.query.minRating, { name: 'minRating', min: 0, max: 5 }),
    trending: trending === 'true',
    sort,
    order: order || (sort === 'title' ? 'asc' : 'desc'),
    page: intParam(req.query.page, { name: 'page', def: 1, min: 1, max: 100000 }),
    limit: intParam(req.query.limit, { name: 'limit', def: 12, min: 1, max: 50 }),
  });
  res.json(result);
}));

/**
 * @openapi
 * /api/books/trending:
 *   get:
 *     tags: [Books]
 *     summary: Trending books
 *     description: Public endpoint. The books flagged as trending, most recently added first. Used by the "Trending now" strip on the Discover page.
 *     parameters:
 *       - { in: query, name: limit, schema: { type: integer, minimum: 1, maximum: 50, default: 12 } }
 *     responses:
 *       200:
 *         description: A list of trending books
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: { $ref: '#/components/schemas/BookSummary' }
 *       400:
 *         description: Invalid limit
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
/**
 * @openapi
 * /api/books/top-authors:
 *   get:
 *     tags: [Books]
 *     summary: Most popular authors, with the real number of books they have in the catalogue
 *     parameters:
 *       - { in: query, name: limit, schema: { type: integer, minimum: 1, maximum: 20, default: 5 } }
 *     responses:
 *       200: { description: Authors, most rated first }
 */
router.get('/top-authors', asyncHandler(async (req, res) => {
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 5, 1), 20);
  res.json(await books.topAuthors(limit));
}));

/**
 * @openapi
 * /api/books/random:
 *   get:
 *     tags: [Books]
 *     summary: Random books that are not in my library
 *     description: Different books at every call, never a book already on one of my shelves (Want to read, Currently reading or Read). Readers only.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: limit, schema: { type: integer, minimum: 1, maximum: 20, default: 9 } }
 *     responses:
 *       200:
 *         description: Book summaries
 *         content: { application/json: { schema: { type: array, items: { $ref: '#/components/schemas/BookSummary' } } } }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { description: Administrators have no library }
 */
router.get('/random', requireReader, asyncHandler(async (req, res) => {
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 9, 1), 20);
  res.json(await books.randomUnshelved(req.user.id, limit));
}));

router.get('/trending', asyncHandler(async (req, res) => {
  res.json(await books.trendingBooks(intParam(req.query.limit, { name: 'limit', def: 12, min: 1, max: 50 })));
}));

/**
 * @openapi
 * /api/books/{id}:
 *   get:
 *     tags: [Books]
 *     summary: Get one book
 *     description: Public endpoint. All the shared catalogue information about a book (not any reader's personal data).
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer }, example: 1 }
 *     responses:
 *       200:
 *         description: The book
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/BookDetail' }
 *       400:
 *         description: The id is not a positive integer
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       404:
 *         description: No book with this id
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.get('/:id', asyncHandler(async (req, res) => {
  const book = await books.getBook(idParam(req.params.id));
  if (!book) throw new HttpError(404, 'Book not found');
  res.json(book);
}));

/**
 * @openapi
 * /api/books/{id}/related:
 *   get:
 *     tags: [Books]
 *     summary: Books similar to this one
 *     description: Public endpoint. Books sharing the most genres with this book ("If you loved this...").
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer }, example: 1 }
 *       - { in: query, name: limit, schema: { type: integer, minimum: 1, maximum: 20, default: 6 } }
 *     responses:
 *       200:
 *         description: A list of related books (empty if none)
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: { $ref: '#/components/schemas/BookSummary' }
 *       400:
 *         description: Invalid id or limit
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       404:
 *         description: No book with this id
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.get('/:id/related', asyncHandler(async (req, res) => {
  const id = idParam(req.params.id);
  const limit = intParam(req.query.limit, { name: 'limit', def: 6, min: 1, max: 20 });
  if (!(await books.getBook(id))) throw new HttpError(404, 'Book not found');
  res.json(await books.relatedBooks(id, limit));
}));

/**
 * @openapi
 * /api/books/{id}/reviews:
 *   get:
 *     tags: [Books]
 *     summary: Public ratings and reviews of a book
 *     description: Public endpoint. Only readers whose shelf is public appear here (privacy is enforced by the API). Newest first.
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer }, example: 1 }
 *     responses:
 *       200:
 *         description: The reviews (empty list if none)
 *         content:
 *           application/json:
 *             schema: { type: array, items: { $ref: '#/components/schemas/PublicReview' } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.get('/:id/reviews', asyncHandler(async (req, res) => {
  const id = idParam(req.params.id);
  if (!(await books.getBook(id))) throw new HttpError(404, 'Book not found');
  res.json(await library.publicReviews(id));
}));

/**
 * @openapi
 * /api/books/{id}/comments:
 *   get:
 *     tags: [Books]
 *     summary: Comments under a book
 *     description: Public, no login needed. Newest first.
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     security: [{}, { bearerAuth: [] }]
 *     responses:
 *       200: { description: The comments, content: { application/json: { schema: { type: array, items: { type: object } } } } }
 *       404: { $ref: '#/components/responses/NotFound' }
 *   post:
 *     tags: [Books]
 *     summary: Comment a book
 *     description: Needs an account.
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     requestBody:
 *       required: true
 *       content: { application/json: { schema: { type: object, required: [body], properties: { body: { type: string, maxLength: 1000 } } } } }
 *     responses:
 *       201: { description: The new comment, content: { application/json: { schema: { type: object } } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.get('/:id/comments', optionalAuth, asyncHandler(async (req, res) => {
  const id = idParam(req.params.id);
  if (!(await books.getBook(id))) throw new HttpError(404, 'Book not found');
  res.json(await bookComments.list(id, req.user));
}));
router.post('/:id/comments', requireReader, asyncHandler(async (req, res) => {
  const body = req.body && typeof req.body.body === 'string' ? req.body.body.trim() : '';
  if (!body || body.length > 1000) throw new HttpError(400, 'Validation failed', [{ field: 'body', message: 'the comment must be 1 to 1000 characters' }]);
  res.status(201).json(await bookComments.add(idParam(req.params.id), req.user, body));
}));

/**
 * @openapi
 * /api/books/{id}/comments/{commentId}:
 *   delete:
 *     tags: [Books]
 *     summary: Delete a comment under a book
 *     description: Its author or an administrator.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *       - { in: path, name: commentId, required: true, schema: { type: integer } }
 *     responses:
 *       204: { description: Deleted }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.delete('/:id/comments/:commentId', requireAuth, asyncHandler(async (req, res) => {
  await bookComments.remove(idParam(req.params.id), idParam(req.params.commentId), req.user);
  res.status(204).end();
}));

/**
 * @openapi
 * /api/books:
 *   post:
 *     tags: [Books]
 *     summary: Add a book to the catalogue
 *     description: Administrator only. The author is created automatically if the name is new. Genres must already exist (see GET /api/genres).
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/BookInput' }
 *     responses:
 *       201:
 *         description: The created book
 *         headers:
 *           Location: { description: URL of the new book, schema: { type: string } }
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/BookDetail' }
 *       400:
 *         description: Validation failed
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ValidationError' }
 *       401:
 *         description: Missing or invalid token
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       403:
 *         description: The user is not an administrator
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       409:
 *         description: This author already has a book with that title
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.post('/', requireAdmin, asyncHandler(async (req, res) => {
  const { errors, value } = validateBook(req.body);
  if (errors.length) throw new HttpError(400, 'Validation failed', errors);
  const book = await books.createBook(value);
  res.status(201).location(`/api/books/${book.id}`).json(book);
}));

/**
 * @openapi
 * /api/books/{id}:
 *   put:
 *     tags: [Books]
 *     summary: Update a book
 *     description: Administrator only. Replaces the book's data (send the full object, like for creation). The list of genres is replaced too.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/BookInput' }
 *     responses:
 *       200:
 *         description: The updated book
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/BookDetail' }
 *       400:
 *         description: Validation failed
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ValidationError' }
 *       401:
 *         description: Missing or invalid token
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       403:
 *         description: The user is not an administrator
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       404:
 *         description: No book with this id
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       409:
 *         description: This author already has a book with that title
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.put('/:id', requireAdmin, asyncHandler(async (req, res) => {
  const id = idParam(req.params.id);
  const { errors, value } = validateBook(req.body);
  if (errors.length) throw new HttpError(400, 'Validation failed', errors);
  const book = await books.updateBook(id, value);
  if (!book) throw new HttpError(404, 'Book not found');
  res.json(book);
}));

/**
 * @openapi
 * /api/books/{id}:
 *   delete:
 *     tags: [Books]
 *     summary: Delete a book
 *     description: Administrator only. Also removes the book from readers' libraries and from collections.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       204:
 *         description: Deleted
 *       400:
 *         description: The id is not a positive integer
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       401:
 *         description: Missing or invalid token
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       403:
 *         description: The user is not an administrator
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       404:
 *         description: No book with this id
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.delete('/:id', requireAdmin, asyncHandler(async (req, res) => {
  if (!(await books.deleteBook(idParam(req.params.id)))) throw new HttpError(404, 'Book not found');
  res.status(204).end();
}));

module.exports = router;
