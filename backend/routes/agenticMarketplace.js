// Agentic marketplace: NL brief → matches + offer flow.
const express = require('express');
const pool = require('../db');
const auth = require('../middleware/auth');
const { callOpenRouter, parseAIJson } = require('../openrouter');
const { aiRateLimiter } = require('../middleware/rateLimiter');
const router = express.Router();

// POST /api/agentic-marketplace/find { brief, location?, budget_per_day? }
router.post('/find', auth, aiRateLimiter, async (req, res) => {
  try {
    const { brief, location, budget_per_day } = req.body || {};
    if (!brief) return res.status(400).json({ error: 'brief required' });

    // Lookup matches by simple keyword match.
    const where = [];
    const params = [];
    let i = 1;
    if (location) { where.push(`location ILIKE $${i++}`); params.push(`%${location}%`); }
    if (budget_per_day) { where.push(`daily_rate <= $${i++}`); params.push(Number(budget_per_day)); }
    const sql = `SELECT id, title, category, daily_rate, location FROM equipment ${where.length ? `WHERE ${where.join(' AND ')}` : ''} LIMIT 25`;
    const matches = await pool.query(sql, params).catch(() => ({ rows: [] }));

    const system = 'Rank the listed equipment for the user brief. Output JSON {"ranked":[{"id":id,"reason":"..."}],"negotiation_strategy":"..."}.';
    let parsed;
    try {
      const raw = await callOpenRouter([{ role: 'system', content: system }, { role: 'user', content: `Brief: ${brief}\nMatches: ${JSON.stringify(matches.rows)}` }]);
      parsed = parseAIJson(raw) || { raw };
    } catch (e) {
      parsed = { error: e.message };
    }
    return res.json({ brief, count: matches.rows.length, matches: matches.rows, ranking: parsed });
  } catch (e) {
    return res.status(500).json({ error: 'find failed' });
  }
});

module.exports = router;
