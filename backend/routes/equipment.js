const express = require('express');
const pool = require('../db');
const auth = require('../middleware/auth');
const router = express.Router();

// Get all equipment (with pagination)
router.get('/', async (req, res) => {
  try {
    const { category, search, available } = req.query;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const offset = (page - 1) * limit;

    let baseWhere = 'WHERE 1=1';
    const params = [];

    if (category) {
      params.push(category);
      baseWhere += ` AND e.category = $${params.length}`;
    }
    if (search) {
      params.push(`%${search}%`);
      baseWhere += ` AND (e.name ILIKE $${params.length} OR e.description ILIKE $${params.length})`;
    }
    if (available === 'true') {
      baseWhere += ` AND e.status = 'available'`;
    }

    const countResult = await pool.query(
      `SELECT COUNT(*) FROM equipment e ${baseWhere}`,
      params
    );
    const total = parseInt(countResult.rows[0].count);

    params.push(limit, offset);
    const result = await pool.query(
      `SELECT e.*, u.name as owner_name FROM equipment e JOIN users u ON e.owner_id = u.id
       ${baseWhere} ORDER BY e.created_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    res.json({
      data: result.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single equipment
router.get('/:id', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT e.*, u.name as owner_name, u.email as owner_email FROM equipment e JOIN users u ON e.owner_id = u.id WHERE e.id = $1',
      [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Equipment not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create equipment (with input validation)
router.post('/', auth, async (req, res) => {
  try {
    const { name, description, category, daily_rate, weekly_rate, monthly_rate, location, condition_rating, specifications, image_url } = req.body;

    // Input validation
    const errors = [];
    if (!name || String(name).trim() === '') errors.push('name is required');
    if (!category || String(category).trim() === '') errors.push('category is required');
    if (daily_rate === undefined || daily_rate === null || isNaN(Number(daily_rate))) errors.push('daily_rate is required and must be a number');
    if (errors.length > 0) return res.status(400).json({ error: 'Validation failed', details: errors });

    const result = await pool.query(
      `INSERT INTO equipment (name, description, category, daily_rate, weekly_rate, monthly_rate, location, condition_rating, specifications, image_url, owner_id, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'available') RETURNING *`,
      [name, description, category, daily_rate, weekly_rate, monthly_rate, location, condition_rating || 5, JSON.stringify(specifications || {}), image_url || '', req.user.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update equipment — owner-only (admin override allowed)
router.put('/:id', auth, async (req, res) => {
  try {
    const existing = await pool.query('SELECT owner_id FROM equipment WHERE id = $1', [req.params.id]);
    if (existing.rows.length === 0) return res.status(404).json({ error: 'Equipment not found' });
    const isOwner = existing.rows[0].owner_id === req.user.id;
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) return res.status(403).json({ error: 'Only the owner can update this equipment' });

    const { name, description, category, daily_rate, weekly_rate, monthly_rate, location, condition_rating, specifications, image_url, status } = req.body;
    const result = await pool.query(
      `UPDATE equipment SET name=$1, description=$2, category=$3, daily_rate=$4, weekly_rate=$5, monthly_rate=$6, location=$7, condition_rating=$8, specifications=$9, image_url=$10, status=$11, updated_at=NOW()
       WHERE id=$12 RETURNING *`,
      [name, description, category, daily_rate, weekly_rate, monthly_rate, location, condition_rating, JSON.stringify(specifications || {}), image_url, status, req.params.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete equipment — owner-only (admin override allowed)
router.delete('/:id', auth, async (req, res) => {
  try {
    const existing = await pool.query('SELECT owner_id FROM equipment WHERE id = $1', [req.params.id]);
    if (existing.rows.length === 0) return res.status(404).json({ error: 'Equipment not found' });
    const isOwner = existing.rows[0].owner_id === req.user.id;
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) return res.status(403).json({ error: 'Only the owner can delete this equipment' });

    await pool.query('DELETE FROM equipment WHERE id = $1', [req.params.id]);
    res.json({ message: 'Equipment deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
