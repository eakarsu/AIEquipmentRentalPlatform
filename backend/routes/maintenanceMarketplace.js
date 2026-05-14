// Maintenance marketplace: connect renters with nearby maintenance / repair
// providers.
const express = require('express');
const pool = require('../db');
const auth = require('../middleware/auth');
const router = express.Router();

// POST /api/maintenance-marketplace/providers { name, services:[..], location, contact_email }
router.post('/providers', auth, async (req, res) => {
  try {
    const { name, services = [], location, contact_email } = req.body || {};
    if (!name || !location) return res.status(400).json({ error: 'name + location required' });
    try {
      const r = await pool.query(
        `INSERT INTO maintenance_providers (name, services, location, contact_email, owner_id, created_at)
         VALUES ($1,$2,$3,$4,$5,NOW()) RETURNING id`,
        [name, JSON.stringify(services), location, contact_email || null, req.user.id]
      );
      return res.json({ id: r.rows[0].id, name });
    } catch (e) {
      return res.status(500).json({ error: 'maintenance_providers table missing' });
    }
  } catch (e) {
    return res.status(500).json({ error: 'create failed' });
  }
});

// GET /api/maintenance-marketplace/nearby?location=Austin&service=engine
router.get('/nearby', auth, async (req, res) => {
  try {
    const { location, service } = req.query;
    const where = [];
    const params = [];
    let i = 1;
    if (location) { where.push(`location ILIKE $${i++}`); params.push(`%${location}%`); }
    if (service) { where.push(`services::text ILIKE $${i++}`); params.push(`%${service}%`); }
    const sql = `SELECT id, name, services, location, contact_email FROM maintenance_providers ${where.length ? `WHERE ${where.join(' AND ')}` : ''} LIMIT 25`;
    const r = await pool.query(sql, params).catch(() => ({ rows: [] }));
    return res.json({ count: r.rows.length, providers: r.rows });
  } catch (e) {
    return res.status(500).json({ error: 'nearby failed' });
  }
});

module.exports = router;
