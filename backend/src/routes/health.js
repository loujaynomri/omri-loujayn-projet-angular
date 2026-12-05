const router = require('express').Router();
const db = require('../db');

/**
 * @openapi
 * /api/health:
 *   get:
 *     tags: [Health]
 *     summary: Check that the API and the database are running
 *     description: Returns 200 if the API can reach MySQL, 503 otherwise.
 *     responses:
 *       200:
 *         description: API and database are up
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status: { type: string, example: ok }
 *                 database: { type: string, example: up }
 *       503:
 *         description: The database is unreachable
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/', async (req, res) => {
  try {
    await db.query('SELECT 1');
    res.json({ status: 'ok', database: 'up' });
  } catch (err) {
    console.error('Health check failed:', err.message);
    res.status(503).json({ message: 'Database unreachable' });
  }
});

module.exports = router;
