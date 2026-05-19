const express = require('express');
const pool = require('../db');
const auth = require('../middleware/auth');
const { isUserVerified } = require('./identity');
const router = express.Router();

// Get all rentals (with pagination)
router.get('/', auth, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const offset = (page - 1) * limit;

    const countResult = await pool.query('SELECT COUNT(*) FROM rentals r JOIN equipment e ON r.equipment_id = e.id');
    const total = parseInt(countResult.rows[0].count);

    const result = await pool.query(
      `SELECT r.*, e.name as equipment_name, e.category, e.image_url, e.daily_rate,
              u1.name as renter_name, u2.name as owner_name
       FROM rentals r
       JOIN equipment e ON r.equipment_id = e.id
       JOIN users u1 ON r.renter_id = u1.id
       JOIN users u2 ON e.owner_id = u2.id
       ORDER BY r.created_at DESC LIMIT $1 OFFSET $2`,
      [limit, offset]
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

// Create rental (with conflict checking)
router.post('/', auth, async (req, res) => {
  try {
    const { equipment_id, start_date, end_date, total_cost, notes } = req.body;

    // Input validation
    const errors = [];
    if (!equipment_id) errors.push('equipment_id is required');
    if (!start_date) errors.push('start_date is required');
    if (!end_date) errors.push('end_date is required');
    if (total_cost === undefined || total_cost === null || isNaN(Number(total_cost))) errors.push('total_cost is required and must be a number');
    if (errors.length > 0) return res.status(400).json({ error: 'Validation failed', details: errors });

    // High-value rentals require KYC: equipment with daily_rate > $200 forces a verified identity.
    const equip = await pool.query('SELECT daily_rate FROM equipment WHERE id = $1', [equipment_id]);
    if (equip.rows.length === 0) return res.status(404).json({ error: 'Equipment not found' });
    const dailyRate = Number(equip.rows[0].daily_rate || 0);
    if (dailyRate > 200) {
      const verified = await isUserVerified(req.user.id);
      if (!verified) {
        return res.status(403).json({
          error: 'Identity verification required for rentals over $200/day. Visit /identity to verify.',
          code: 'KYC_REQUIRED',
        });
      }
    }

    // Conflict checking: check for date overlap with existing active rentals
    const conflict = await pool.query(
      `SELECT r.*, e.name as equipment_name FROM rentals r
       JOIN equipment e ON r.equipment_id = e.id
       WHERE r.equipment_id = $1
         AND r.status NOT IN ('completed', 'cancelled')
         AND r.start_date <= $2
         AND r.end_date >= $3`,
      [equipment_id, end_date, start_date]
    );

    if (conflict.rows.length > 0) {
      const blocking = conflict.rows[0];
      return res.status(409).json({
        error: 'Rental conflict: equipment is already booked for this period',
        conflict: {
          rental_id: blocking.id,
          equipment_name: blocking.equipment_name,
          start_date: blocking.start_date,
          end_date: blocking.end_date,
          status: blocking.status
        }
      });
    }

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

// Authorization helper: rental can be updated by renter, the equipment owner, or admin.
async function authorizeRentalAccess(rentalId, user) {
  const r = await pool.query(
    `SELECT r.*, e.owner_id FROM rentals r JOIN equipment e ON r.equipment_id = e.id WHERE r.id = $1`,
    [rentalId]
  );
  if (r.rows.length === 0) return { error: 'Rental not found', status: 404 };
  const row = r.rows[0];
  const isRenter = row.renter_id === user.id;
  const isOwner = row.owner_id === user.id;
  const isAdmin = user.role === 'admin';
  if (!isRenter && !isOwner && !isAdmin) return { error: 'Forbidden', status: 403 };
  return { rental: row, isRenter, isOwner, isAdmin };
}

// Update rental status
router.put('/:id', auth, async (req, res) => {
  try {
    const authz = await authorizeRentalAccess(req.params.id, req.user);
    if (authz.error) return res.status(authz.status).json({ error: authz.error });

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
    const authz = await authorizeRentalAccess(req.params.id, req.user);
    if (authz.error) return res.status(authz.status).json({ error: authz.error });
    await pool.query("UPDATE equipment SET status = 'available' WHERE id = $1", [authz.rental.equipment_id]);
    await pool.query('DELETE FROM rentals WHERE id = $1', [req.params.id]);
    res.json({ message: 'Rental deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
