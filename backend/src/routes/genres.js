const router = require('express').Router();
const asyncHandler = require('../utils/asyncHandler');
const books = require('../services/bookService');

/**
 * @openapi
 * /api/genres:
 *   get:
 *     tags: [Genres]
 *     summary: List all genres
 *     description: Public endpoint. Every genre with the number of books in it, biggest first. Used to fill the genre filter on the Discover page.
 *     responses:
 *       200:
 *         description: The genres
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: { $ref: '#/components/schemas/Genre' }
 */
router.get('/', asyncHandler(async (req, res) => {
  res.json(await books.listGenres());
}));

module.exports = router;
