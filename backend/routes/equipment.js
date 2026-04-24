const express = require('express');
const pool = require('../db');
const auth = require('../middleware/auth');
const router = express.Router();

// Get all equipment
router.get('/', async (req, res) => {
  try {
    const { category, search, available } = req.query;
    let query = 'SELECT e.*, u.name as owner_name FROM equipment e JOIN users u ON e.owner_id = u.id WHERE 1=1';
    const params = [];
    if (category) {
      params.push(category);
      query += ` AND e.category = $${params.length}`;
    }
    if (search) {
      params.push(`%${search}%`);
      query += ` AND (e.name ILIKE $${params.length} OR e.description ILIKE $${params.length})`;
    }
    if (available === 'true') {
      query += ' AND e.status = \'available\'';
    }
    query += ' ORDER BY e.created_at DESC';
    const result = await pool.query(query, params);
    res.json(result.rows);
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

// Create equipment
router.post('/', auth, async (req, res) => {
  try {
    const { name, description, category, daily_rate, weekly_rate, monthly_rate, location, condition_rating, specifications, image_url } = req.body;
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

// Update equipment
router.put('/:id', auth, async (req, res) => {
  try {
    const { name, description, category, daily_rate, weekly_rate, monthly_rate, location, condition_rating, specifications, image_url, status } = req.body;
    const result = await pool.query(
      `UPDATE equipment SET name=$1, description=$2, category=$3, daily_rate=$4, weekly_rate=$5, monthly_rate=$6, location=$7, condition_rating=$8, specifications=$9, image_url=$10, status=$11, updated_at=NOW()
       WHERE id=$12 RETURNING *`,
      [name, description, category, daily_rate, weekly_rate, monthly_rate, location, condition_rating, JSON.stringify(specifications || {}), image_url, status, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Equipment not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete equipment
router.delete('/:id', auth, async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM equipment WHERE id = $1 RETURNING *', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Equipment not found' });
    res.json({ message: 'Equipment deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
