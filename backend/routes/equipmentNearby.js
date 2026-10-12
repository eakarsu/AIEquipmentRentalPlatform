/**
 * Geofenced Equipment Discovery
 * GET /api/equipment/nearby?lat=&lng=&radius_km=
 *
 * Ranks geocoded available equipment by Haversine distance.
 */
const express = require('express');
const pool = require('../db');
const router = express.Router();

router.get('/nearby', async (req, res) => {
  try {
    const lat = parseFloat(req.query.lat);
    const lng = parseFloat(req.query.lng);
    const radius = Math.min(500, Math.max(1, parseFloat(req.query.radius_km) || 50));
    if (!isFinite(lat) || !isFinite(lng)) {
      return res.status(400).json({ error: 'lat and lng query params required' });
    }
    const columns = await pool.query(
      `SELECT column_name FROM information_schema.columns
       WHERE table_name = 'equipment' AND column_name IN ('latitude', 'longitude')`
    );
    if (columns.rows.length < 2) {
      return res.json({
        data: [], center: { lat, lng }, radius_km: radius, count: 0,
        message: 'Nearby search requires geocoded equipment. Location coordinates are not configured for this catalog.',
      });
    }

    const wrapped = `
      SELECT * FROM (
        SELECT e.*, u.name AS owner_name,
          (
            6371 * acos(
              LEAST(1.0, GREATEST(-1.0,
                cos(radians($1)) * cos(radians(e.latitude)) *
                cos(radians(e.longitude) - radians($2)) +
                sin(radians($1)) * sin(radians(e.latitude))
              ))
            )
          ) AS distance_km
        FROM equipment e
        JOIN users u ON e.owner_id = u.id
        WHERE e.latitude IS NOT NULL AND e.longitude IS NOT NULL
          AND e.status = 'available'
      ) sub
      WHERE distance_km <= $3
      ORDER BY distance_km ASC
      LIMIT 50`;

    const r = await pool.query(wrapped, [lat, lng, radius]);
    res.json({ data: r.rows, center: { lat, lng }, radius_km: radius, count: r.rows.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
