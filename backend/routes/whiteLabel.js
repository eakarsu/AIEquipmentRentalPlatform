// White-label platform: franchise model for regional operators. v0 exposes
// a tenant config CRUD; per-tenant branding (logo, primary_color).
const express = require('express');
const pool = require('../db');
const auth = require('../middleware/auth');
const router = express.Router();

// POST /api/white-label/tenants { name, subdomain, primary_color, logo_url, region }
router.post('/tenants', auth, async (req, res) => {
  try {
    const { name, subdomain, primary_color, logo_url, region } = req.body || {};
    if (!name || !subdomain) return res.status(400).json({ error: 'name + subdomain required' });
    try {
      const r = await pool.query(
        `INSERT INTO tenants (name, subdomain, primary_color, logo_url, region, owner_id, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,NOW()) RETURNING id`,
        [name, subdomain, primary_color || null, logo_url || null, region || null, req.user.id]
      );
      return res.json({ id: r.rows[0].id, name, subdomain });
    } catch (e) {
      return res.status(500).json({ error: 'tenants table missing', detail: e.message });
    }
  } catch (e) {
    return res.status(500).json({ error: 'create failed' });
  }
});

// GET /api/white-label/tenants
router.get('/tenants', auth, async (req, res) => {
  try {
    const r = await pool.query(`SELECT id, name, subdomain, region, primary_color FROM tenants WHERE owner_id = $1`, [req.user.id]).catch(() => ({ rows: [] }));
    return res.json({ count: r.rows.length, tenants: r.rows });
  } catch (e) {
    return res.status(500).json({ error: 'list failed' });
  }
});

module.exports = router;
