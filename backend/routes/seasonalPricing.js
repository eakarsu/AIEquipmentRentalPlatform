// Dynamic pricing by season / demand: real-time price adjustments.
const express = require('express');
const pool = require('../db');
const auth = require('../middleware/auth');
const router = express.Router();

const SEASON_FACTORS = { spring: 1.0, summer: 1.25, fall: 1.05, winter: 0.85 };
function getSeason(d = new Date()) {
  const m = d.getMonth();
  if (m >= 2 && m <= 4) return 'spring';
  if (m >= 5 && m <= 7) return 'summer';
  if (m >= 8 && m <= 10) return 'fall';
  return 'winter';
}

// POST /api/seasonal-pricing/quote { equipment_id, days }
router.post('/quote', auth, async (req, res) => {
  try {
    const { equipment_id, days = 1 } = req.body || {};
    if (!equipment_id) return res.status(400).json({ error: 'equipment_id required' });
    const r = await pool.query(`SELECT daily_rate, location, category FROM equipment WHERE id = $1`, [equipment_id]);
    if (!r.rows[0]) return res.status(404).json({ error: 'equipment not found' });

    const base = Number(r.rows[0].daily_rate);
    const season = getSeason();
    const seasonF = SEASON_FACTORS[season];

    let demandF = 1;
    try {
      const d = await pool.query(`SELECT count(*) FROM rentals WHERE equipment_id = $1 AND created_at > NOW() - INTERVAL '7 days'`, [equipment_id]);
      demandF = Math.min(1.5, 1 + Number(d.rows[0].count) * 0.04);
    } catch {}

    const dayDiscount = Number(days) >= 7 ? 0.9 : Number(days) >= 3 ? 0.95 : 1;
    const total = base * seasonF * demandF * Number(days) * dayDiscount;
    return res.json({
      equipment_id,
      base_daily: base,
      multipliers: { season: seasonF, demand: Math.round(demandF * 100) / 100, length: dayDiscount },
      days: Number(days),
      total: Math.round(total * 100) / 100,
      season,
    });
  } catch (e) {
    return res.status(500).json({ error: 'quote failed' });
  }
});

module.exports = router;
