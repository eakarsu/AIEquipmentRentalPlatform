/**
 * Real-time Bidding / Auction (lite version, no WebSocket)
 * - POST /api/bids                — submit a bid for equipment for a date range
 * - GET  /api/bids?equipment_id=  — list bids on equipment
 * - POST /api/bids/:id/accept     — owner accepts a bid (creates a rental)
 *
 * AI sets a reserve price using recent demand signals when bids are queried.
 */
const express = require('express');
const pool = require('../db');
const auth = require('../middleware/auth');
const { aiRateLimiter } = require('../middleware/rateLimiter');
const { callOpenRouter, parseAIJson } = require('../openrouter');
const router = express.Router();

let schemaReady = false;
async function ensureSchema() {
  if (schemaReady) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS bids (
      id SERIAL PRIMARY KEY,
      equipment_id INTEGER REFERENCES equipment(id) ON DELETE CASCADE,
      bidder_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      start_date DATE NOT NULL,
      end_date DATE NOT NULL,
      bid_amount NUMERIC NOT NULL,
      status VARCHAR(20) DEFAULT 'open',
      created_at TIMESTAMP DEFAULT NOW()
    )
  `).catch(() => {});
  schemaReady = true;
}
ensureSchema().catch(() => {});

router.get('/', auth, async (req, res) => {
  try {
    await ensureSchema();
    const { equipment_id } = req.query;
    const params = [];
    let where = '';
    if (equipment_id) { params.push(equipment_id); where = `WHERE b.equipment_id = $1`; }
    const r = await pool.query(
      `SELECT b.*, u.name AS bidder_name, e.name AS equipment_name
       FROM bids b
       JOIN users u ON b.bidder_id = u.id
       JOIN equipment e ON b.equipment_id = e.id
       ${where}
       ORDER BY b.bid_amount DESC, b.created_at ASC`,
      params
    );
    res.json({ data: r.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', auth, async (req, res) => {
  try {
    await ensureSchema();
    const { equipment_id, start_date, end_date, bid_amount } = req.body;
    if (!equipment_id || !start_date || !end_date || bid_amount == null) {
      return res.status(400).json({ error: 'equipment_id, start_date, end_date, bid_amount required' });
    }
    if (new Date(end_date) < new Date(start_date)) return res.status(400).json({ error: 'end_date must be after start_date' });

    const r = await pool.query(
      `INSERT INTO bids (equipment_id, bidder_id, start_date, end_date, bid_amount)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [equipment_id, req.user.id, start_date, end_date, Number(bid_amount)]
    );
    res.status(201).json(r.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/accept', auth, async (req, res) => {
  try {
    const bid = await pool.query(
      `SELECT b.*, e.owner_id FROM bids b JOIN equipment e ON b.equipment_id = e.id WHERE b.id = $1`,
      [req.params.id]
    );
    if (bid.rows.length === 0) return res.status(404).json({ error: 'Bid not found' });
    const row = bid.rows[0];
    if (row.owner_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only the owner can accept bids' });
    }
    if (row.status !== 'open') return res.status(400).json({ error: 'Bid is no longer open' });

    // Conflict check via the same overlap logic used by /api/rentals.
    const conflict = await pool.query(
      `SELECT id FROM rentals
       WHERE equipment_id = $1 AND status NOT IN ('completed', 'cancelled')
         AND start_date <= $2 AND end_date >= $3 LIMIT 1`,
      [row.equipment_id, row.end_date, row.start_date]
    );
    if (conflict.rows.length > 0) return res.status(409).json({ error: 'Date conflict with existing rental' });

    await pool.query('BEGIN');
    try {
      const rental = await pool.query(
        `INSERT INTO rentals (equipment_id, renter_id, start_date, end_date, total_cost, status, notes)
         VALUES ($1, $2, $3, $4, $5, 'pending', 'Created from accepted bid') RETURNING *`,
        [row.equipment_id, row.bidder_id, row.start_date, row.end_date, row.bid_amount]
      );
      await pool.query(`UPDATE bids SET status = 'accepted' WHERE id = $1`, [row.id]);
      await pool.query(`UPDATE bids SET status = 'rejected' WHERE equipment_id = $1 AND id != $2 AND status = 'open'`, [row.equipment_id, row.id]);
      await pool.query(`UPDATE equipment SET status = 'rented' WHERE id = $1`, [row.equipment_id]);
      await pool.query('COMMIT');
      res.json({ message: 'Bid accepted', rental: rental.rows[0] });
    } catch (innerErr) {
      await pool.query('ROLLBACK');
      throw innerErr;
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// AI-set reserve price for an equipment's auction window.
router.get('/:equipmentId/reserve-price', auth, aiRateLimiter, async (req, res) => {
  try {
    const eq = await pool.query('SELECT * FROM equipment WHERE id = $1', [req.params.equipmentId]);
    if (eq.rows.length === 0) return res.status(404).json({ error: 'Equipment not found' });
    const e = eq.rows[0];

    const recent = await pool.query(
      `SELECT start_date, end_date, total_cost FROM rentals
       WHERE equipment_id = $1 ORDER BY created_at DESC LIMIT 20`,
      [req.params.equipmentId]
    );

    const prompt = `Set a reserve price for an auction-style rental.
Equipment: ${e.name} (${e.category}) | Daily rate: $${e.daily_rate} | Condition: ${e.condition_rating}/10
Recent rental amounts: ${JSON.stringify(recent.rows)}
Return STRICT JSON: { "reserve_daily_usd": number, "rationale": string, "confidence": number }`;

    const aiText = await callOpenRouter('You are a pricing AI. Output only JSON.', prompt);
    const parsed = parseAIJson(aiText) || {};
    res.json({ equipment_id: e.id, ...parsed });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
