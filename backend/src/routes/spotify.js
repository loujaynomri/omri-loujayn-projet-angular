const router = require('express').Router();
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const spotify = require('../services/spotifyService');

/**
 * @openapi
 * /api/spotify/meta:
 *   get:
 *     tags: [Spotify]
 *     summary: Title, cover and main colour of a Spotify link
 *     description: Used by the boards to draw a soft card tinted with the colours of the cover. Public. When Spotify cannot be reached the fields are null and the card falls back to neutral colours.
 *     parameters:
 *       - { in: query, name: url, required: true, schema: { type: string }, description: 'A Spotify track, album or playlist link' }
 *     responses:
 *       200:
 *         description: The metadata
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 type: { type: string, enum: [track, album, playlist] }
 *                 title: { type: string, nullable: true }
 *                 thumbnailUrl: { type: string, nullable: true }
 *                 accent: { type: string, nullable: true, example: '#a3363f' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 */
router.get('/meta', asyncHandler(async (req, res) => {
  if (typeof req.query.url !== 'string') throw new HttpError(400, '"url" is required');
  res.set('Cache-Control', 'public, max-age=3600').json(await spotify.getMeta(req.query.url));
}));

module.exports = router;
