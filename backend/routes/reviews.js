const express = require('express');
const pool = require('../db');
const auth = require('../middleware/auth');
const router = express.Router();

// Get all reviews
router.get('/', async (req, res) => {
  try {
    const { equipment_id } = req.query;
    let query = `SELECT r.*, u.name as reviewer_name, e.name as equipment_name
                 FROM reviews r JOIN users u ON r.user_id = u.id JOIN equipment e ON r.equipment_id = e.id`;
    const params = [];
    if (equipment_id) {
      params.push(equipment_id);
      query += ` WHERE r.equipment_id = $1`;
    }
    query += ' ORDER BY r.created_at DESC';
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single review
router.get('/:id', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT r.*, u.name as reviewer_name, e.name as equipment_name
       FROM reviews r JOIN users u ON r.user_id = u.id JOIN equipment e ON r.equipment_id = e.id WHERE r.id = $1`,
      [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Review not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create review
router.post('/', auth, async (req, res) => {
  try {
    const { equipment_id, rating, comment } = req.body;
    const result = await pool.query(
      'INSERT INTO reviews (equipment_id, user_id, rating, comment) VALUES ($1, $2, $3, $4) RETURNING *',
      [equipment_id, req.user.id, rating, comment]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update review — only the author or admin
router.put('/:id', auth, async (req, res) => {
  try {
    const existing = await pool.query('SELECT user_id FROM reviews WHERE id = $1', [req.params.id]);
    if (existing.rows.length === 0) return res.status(404).json({ error: 'Review not found' });
    if (existing.rows[0].user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only the author can update this review' });
    }
    const { rating, comment } = req.body;
    const result = await pool.query(
      'UPDATE reviews SET rating=$1, comment=$2, updated_at=NOW() WHERE id=$3 RETURNING *',
      [rating, comment, req.params.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete review — only the author or admin
router.delete('/:id', auth, async (req, res) => {
  try {
    const existing = await pool.query('SELECT user_id FROM reviews WHERE id = $1', [req.params.id]);
    if (existing.rows.length === 0) return res.status(404).json({ error: 'Review not found' });
    if (existing.rows[0].user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only the author can delete this review' });
    }
    await pool.query('DELETE FROM reviews WHERE id = $1', [req.params.id]);
    res.json({ message: 'Review deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
