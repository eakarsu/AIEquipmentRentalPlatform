const express = require('express');
const pool = require('../db');
const auth = require('../middleware/auth');
const router = express.Router();

// Get all rentals
router.get('/', auth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT r.*, e.name as equipment_name, e.category, e.image_url, e.daily_rate,
              u1.name as renter_name, u2.name as owner_name
       FROM rentals r
       JOIN equipment e ON r.equipment_id = e.id
       JOIN users u1 ON r.renter_id = u1.id
       JOIN users u2 ON e.owner_id = u2.id
       ORDER BY r.created_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single rental
router.get('/:id', auth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT r.*, e.name as equipment_name, e.category, e.image_url, e.daily_rate, e.description as equipment_description,
              u1.name as renter_name, u1.email as renter_email, u2.name as owner_name
       FROM rentals r
       JOIN equipment e ON r.equipment_id = e.id
       JOIN users u1 ON r.renter_id = u1.id
       JOIN users u2 ON e.owner_id = u2.id
       WHERE r.id = $1`,
      [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Rental not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create rental
router.post('/', auth, async (req, res) => {
  try {
    const { equipment_id, start_date, end_date, total_cost, notes } = req.body;
    const result = await pool.query(
      `INSERT INTO rentals (equipment_id, renter_id, start_date, end_date, total_cost, notes, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'pending') RETURNING *`,
      [equipment_id, req.user.id, start_date, end_date, total_cost, notes || '']
    );
    await pool.query("UPDATE equipment SET status = 'rented' WHERE id = $1", [equipment_id]);
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update rental status
router.put('/:id', auth, async (req, res) => {
  try {
    const { status, notes } = req.body;
    const result = await pool.query(
      'UPDATE rentals SET status=$1, notes=$2, updated_at=NOW() WHERE id=$3 RETURNING *',
      [status, notes, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Rental not found' });
    if (status === 'completed' || status === 'cancelled') {
      await pool.query("UPDATE equipment SET status = 'available' WHERE id = $1", [result.rows[0].equipment_id]);
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete rental
router.delete('/:id', auth, async (req, res) => {
  try {
    const rental = await pool.query('SELECT * FROM rentals WHERE id = $1', [req.params.id]);
    if (rental.rows.length === 0) return res.status(404).json({ error: 'Rental not found' });
    await pool.query("UPDATE equipment SET status = 'available' WHERE id = $1", [rental.rows[0].equipment_id]);
    await pool.query('DELETE FROM rentals WHERE id = $1', [req.params.id]);
    res.json({ message: 'Rental deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
