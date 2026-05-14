// Peer-to-peer insurance: risk pooling for equipment owners, premiums
// based on historical claims.
const express = require('express');
const pool = require('../db');
const auth = require('../middleware/auth');
const router = express.Router();

// GET /api/p2p-insurance/quote?equipment_id=
router.get('/quote', auth, async (req, res) => {
  try {
    const { equipment_id } = req.query;
    if (!equipment_id) return res.status(400).json({ error: 'equipment_id required' });
    const eq = await pool.query(`SELECT daily_rate, category FROM equipment WHERE id = $1`, [equipment_id]);
    if (!eq.rows[0]) return res.status(404).json({ error: 'equipment not found' });

    // Compute average claim rate for the category
    const claims = await pool.query(
      `SELECT COUNT(*) as n, AVG(estimated_cost) as avg_cost
       FROM damage_reports dr INNER JOIN rentals r ON r.id = dr.rental_id
       INNER JOIN equipment e ON e.id = r.equipment_id
       WHERE e.category = $1`, [eq.rows[0].category]
    ).catch(() => ({ rows: [{ n: 0, avg_cost: 0 }] }));
    const totalRentals = await pool.query(`SELECT COUNT(*) as n FROM rentals r INNER JOIN equipment e ON e.id = r.equipment_id WHERE e.category = $1`, [eq.rows[0].category]).catch(() => ({ rows: [{ n: 1 }] }));
    const claimRate = Number(claims.rows[0].n) / Math.max(Number(totalRentals.rows[0].n), 1);
    const avgClaim = Number(claims.rows[0].avg_cost || 50);
    const premium = Math.round(Number(eq.rows[0].daily_rate) * claimRate * 30 + avgClaim * 0.02);
    return res.json({
      equipment_id,
      category: eq.rows[0].category,
      claim_rate: Math.round(claimRate * 1000) / 1000,
      avg_claim_amount: Math.round(avgClaim),
      monthly_premium: premium,
    });
  } catch (e) {
    return res.status(500).json({ error: 'quote failed' });
  }
});

module.exports = router;
