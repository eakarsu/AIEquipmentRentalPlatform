// Integration with job boards: parse construction jobs, auto-alert
// relevant equipment owners.
const express = require('express');
const pool = require('../db');
const auth = require('../middleware/auth');
const { callOpenRouter, parseAIJson } = require('../openrouter');
const router = express.Router();

// POST /api/job-board-integration/parse { job_text, source? }
router.post('/parse', auth, async (req, res) => {
  try {
    const { job_text, source = 'manual' } = req.body || {};
    if (!job_text) return res.status(400).json({ error: 'job_text required' });
    const system = 'Extract construction job needs. Output JSON {"equipment_needed":["..."],"start_date":"YYYY-MM-DD","duration_days":int,"location":"...","budget":num}.';
    let parsed;
    try {
      const raw = await callOpenRouter([{ role: 'system', content: system }, { role: 'user', content: job_text.slice(0, 6000) }]);
      parsed = parseAIJson(raw) || { raw };
    } catch (e) {
      return res.status(503).json({ error: 'LLM unavailable', detail: e.message });
    }

    // Match listings
    const matches = [];
    if (Array.isArray(parsed.equipment_needed)) {
      for (const term of parsed.equipment_needed.slice(0, 5)) {
        try {
          const r = await pool.query(`SELECT id, owner_id, title FROM equipment WHERE title ILIKE $1 OR category ILIKE $1 LIMIT 10`, [`%${term}%`]);
          matches.push(...r.rows);
        } catch {}
      }
    }
    try {
      await pool.query(`INSERT INTO job_alerts (source, payload, match_count, created_at) VALUES ($1,$2,$3,NOW())`, [source, JSON.stringify(parsed), matches.length]);
    } catch {}
    return res.json({ source, extracted: parsed, matched_listings: matches });
  } catch (e) {
    return res.status(500).json({ error: 'parse failed' });
  }
});

module.exports = router;
