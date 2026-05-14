/**
 * Damage Photo AI Triage
 * POST /api/damage-reports        — submit a damage report (photo URLs + description)
 * GET  /api/damage-reports        — list reports for the current user
 * GET  /api/damage-reports/:id    — fetch one
 *
 * The AI compares the renter's submitted notes/photos to the rental's
 * checkout context and produces a structured damage assessment with an
 * estimated repair cost. Persists to a new `damage_reports` table.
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
    CREATE TABLE IF NOT EXISTS damage_reports (
      id SERIAL PRIMARY KEY,
      rental_id INTEGER REFERENCES rentals(id) ON DELETE CASCADE,
      submitted_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      photo_urls JSONB DEFAULT '[]'::jsonb,
      description TEXT,
      ai_assessment JSONB,
      severity VARCHAR(20),
      estimated_cost_usd NUMERIC,
      status VARCHAR(20) DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT NOW()
    )
  `).catch(() => {});
  schemaReady = true;
}
ensureSchema().catch(() => {});

router.get('/', auth, async (req, res) => {
  try {
    await ensureSchema();
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const offset = (page - 1) * limit;
    const cnt = await pool.query(
      `SELECT COUNT(*)::int AS c FROM damage_reports d
       JOIN rentals r ON d.rental_id = r.id
       JOIN equipment e ON r.equipment_id = e.id
       WHERE d.submitted_by = $1 OR r.renter_id = $1 OR e.owner_id = $1`,
      [req.user.id]
    );
    const rows = await pool.query(
      `SELECT d.*, r.renter_id, e.owner_id, e.name AS equipment_name
       FROM damage_reports d
       JOIN rentals r ON d.rental_id = r.id
       JOIN equipment e ON r.equipment_id = e.id
       WHERE d.submitted_by = $1 OR r.renter_id = $1 OR e.owner_id = $1
       ORDER BY d.created_at DESC LIMIT $2 OFFSET $3`,
      [req.user.id, limit, offset]
    );
    res.json({ data: rows.rows, pagination: { page, limit, total: cnt.rows[0].c, totalPages: Math.max(1, Math.ceil(cnt.rows[0].c / limit)) } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', auth, async (req, res) => {
  try {
    const r = await pool.query(
      `SELECT d.*, r.renter_id, e.owner_id, e.name AS equipment_name
       FROM damage_reports d
       JOIN rentals r ON d.rental_id = r.id
       JOIN equipment e ON r.equipment_id = e.id
       WHERE d.id = $1`,
      [req.params.id]
    );
    if (r.rows.length === 0) return res.status(404).json({ error: 'Not found' });
    const row = r.rows[0];
    if (row.submitted_by !== req.user.id && row.renter_id !== req.user.id && row.owner_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    res.json(row);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', auth, aiRateLimiter, async (req, res) => {
  try {
    await ensureSchema();
    const { rental_id, photo_urls, description } = req.body;
    if (!rental_id) return res.status(400).json({ error: 'rental_id required' });

    const rental = await pool.query(
      `SELECT r.*, e.name AS equipment_name, e.condition_rating, e.daily_rate, e.owner_id
       FROM rentals r JOIN equipment e ON r.equipment_id = e.id WHERE r.id = $1`,
      [rental_id]
    );
    if (rental.rows.length === 0) return res.status(404).json({ error: 'Rental not found' });
    const row = rental.rows[0];
    if (row.renter_id !== req.user.id && row.owner_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const prompt = `You are an equipment-damage assessment specialist. The renter has uploaded photos and a written description after returning the equipment.

Equipment: ${row.equipment_name}
Original condition rating (out of 10): ${row.condition_rating}
Rental daily rate: $${row.daily_rate}
Renter description: ${description || '(none)'}
Photo URLs (visual context): ${JSON.stringify(photo_urls || [])}

Return STRICT JSON:
{
  "severity": "none" | "minor" | "moderate" | "major" | "total_loss",
  "issues": [{ "area": string, "description": string, "repair_action": string }],
  "estimated_repair_cost_usd": number,
  "deduct_from_deposit_usd": number,
  "renter_liability_pct": number (0..100),
  "summary": string,
  "confidence": number (0..1)
}`;

    const aiText = await callOpenRouter(
      'You are a strict, fair equipment damage assessor. Output only valid JSON.',
      prompt
    );
    const parsed = parseAIJson(aiText) || {};

    const insert = await pool.query(
      `INSERT INTO damage_reports (rental_id, submitted_by, photo_urls, description, ai_assessment, severity, estimated_cost_usd, status)
       VALUES ($1, $2, $3::jsonb, $4, $5::jsonb, $6, $7, 'reviewed') RETURNING *`,
      [
        rental_id,
        req.user.id,
        JSON.stringify(photo_urls || []),
        description || '',
        JSON.stringify(parsed),
        String(parsed.severity || 'unknown').slice(0, 20),
        Number(parsed.estimated_repair_cost_usd) || 0,
      ]
    );
    res.status(201).json(insert.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
