// ============================================================
// Custom Views (Rental Views) - 4 endpoints
// VIZ: utilization line chart, availability calendar heatmap
// NON-VIZ: rental agreement PDF, pricing/category rules CRUD
// ============================================================
const express = require('express');
const router = express.Router();
const pool = require('../db');

// --- In-memory pricing-rules store (CRUD) -------------------
// Persisted in pricing_rules table when DB available; otherwise memory-only.
let _pricingReady = false;
let _memRules = [];
let _memSeq = 1;

async function ensurePricingTable() {
  if (_pricingReady) return;
  try {
    await pool.query(`CREATE TABLE IF NOT EXISTS pricing_rules (
      id SERIAL PRIMARY KEY,
      category VARCHAR(120) NOT NULL,
      day_rate NUMERIC(10,2) NOT NULL DEFAULT 0,
      week_rate NUMERIC(10,2) NOT NULL DEFAULT 0,
      month_rate NUMERIC(10,2) NOT NULL DEFAULT 0,
      notes TEXT DEFAULT '',
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    )`);
    const c = await pool.query('SELECT COUNT(*)::int AS n FROM pricing_rules');
    if (c.rows[0].n === 0) {
      await pool.query(`INSERT INTO pricing_rules (category, day_rate, week_rate, month_rate, notes) VALUES
        ('Construction', 350, 2100, 7000, 'Heavy equipment tier'),
        ('Landscaping', 175, 1050, 3500, 'Grounds & turf tier'),
        ('Industrial', 150, 900, 3000, 'Warehouse & lift tier')`);
    }
    _pricingReady = true;
  } catch (_) {
    // DB unavailable - fall back to memory store
    if (_memRules.length === 0) {
      _memRules = [
        { id: _memSeq++, category: 'Construction', day_rate: 350, week_rate: 2100, month_rate: 7000, notes: 'Heavy equipment tier' },
        { id: _memSeq++, category: 'Landscaping', day_rate: 175, week_rate: 1050, month_rate: 3500, notes: 'Grounds & turf tier' },
        { id: _memSeq++, category: 'Industrial', day_rate: 150, week_rate: 900, month_rate: 3000, notes: 'Warehouse & lift tier' },
      ];
    }
  }
}

// ============================================================
// 1) VIZ - Equipment utilization line chart
// GET /api/custom-views/utilization?days=30
// Returns { points: [{date, utilization_pct, active_rentals, total_equipment}] }
// ============================================================
router.get('/utilization', async (req, res) => {
  const days = Math.max(7, Math.min(parseInt(req.query.days || '30', 10) || 30, 90));
  try {
    let totalEq = 12;
    try {
      const t = await pool.query('SELECT COUNT(*)::int AS n FROM equipment');
      totalEq = Math.max(1, t.rows[0].n || 12);
    } catch (_) {}

    const today = new Date();
    const points = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      let active = 0;
      try {
        const q = await pool.query(
          `SELECT COUNT(*)::int AS n FROM rentals
           WHERE start_date <= $1::date AND end_date >= $1::date
             AND status NOT IN ('cancelled','rejected')`,
          [iso]
        );
        active = q.rows[0].n || 0;
      } catch (_) {
        // deterministic synthetic curve
        const base = Math.sin((i / days) * Math.PI * 2) * 3 + 6;
        active = Math.max(0, Math.round(base + (i % 4)));
      }
      const utilization_pct = Math.min(100, Math.round((active / totalEq) * 1000) / 10);
      points.push({ date: iso, utilization_pct, active_rentals: active, total_equipment: totalEq });
    }
    res.json({ days, total_equipment: totalEq, points });
  } catch (err) {
    res.status(500).json({ error: 'utilization failed', detail: String(err.message || err) });
  }
});

// ============================================================
// 2) VIZ - Availability calendar heatmap (item x day matrix)
// GET /api/custom-views/availability-heatmap?days=14
// Returns { items: [{id, name}], days: [iso...], matrix: [[0|1|2]] }
// 0 = available, 1 = booked, 2 = maintenance
// ============================================================
router.get('/availability-heatmap', async (req, res) => {
  const days = Math.max(7, Math.min(parseInt(req.query.days || '14', 10) || 14, 30));
  try {
    let items = [];
    try {
      const r = await pool.query('SELECT id, name FROM equipment ORDER BY id LIMIT 12');
      items = r.rows;
    } catch (_) {
      items = Array.from({ length: 8 }, (_, i) => ({ id: i + 1, name: `Equipment #${i + 1}` }));
    }

    const today = new Date();
    const dayList = [];
    for (let i = 0; i < days; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      dayList.push(d.toISOString().slice(0, 10));
    }

    const matrix = [];
    for (const item of items) {
      const row = [];
      for (const iso of dayList) {
        let status = 0;
        try {
          const q = await pool.query(
            `SELECT 1 FROM rentals
             WHERE equipment_id = $1 AND start_date <= $2::date AND end_date >= $2::date
               AND status NOT IN ('cancelled','rejected') LIMIT 1`,
            [item.id, iso]
          );
          if (q.rows.length) status = 1;
        } catch (_) {
          // synthetic pattern
          const seed = (item.id * 13 + dayList.indexOf(iso) * 7) % 11;
          status = seed < 3 ? 1 : seed === 10 ? 2 : 0;
        }
        row.push(status);
      }
      matrix.push(row);
    }
    res.json({ days: dayList, items, matrix, legend: { 0: 'available', 1: 'booked', 2: 'maintenance' } });
  } catch (err) {
    res.status(500).json({ error: 'heatmap failed', detail: String(err.message || err) });
  }
});

// ============================================================
// 3) NON-VIZ - Rental Agreement PDF (text/plain printable doc)
// GET /api/custom-views/rental-agreement?rentalId=1&renter=Name&equipment=...
// Returns plain-text agreement (browser-printable; PDF-ready).
// ============================================================
router.get('/rental-agreement', async (req, res) => {
  const rentalId = req.query.rentalId || 'N/A';
  let renter = req.query.renter || 'Renter';
  let equipment = req.query.equipment || 'Equipment';
  let startDate = req.query.start || new Date().toISOString().slice(0, 10);
  let endDate = req.query.end || new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  let total = req.query.total || '0.00';

  if (rentalId && rentalId !== 'N/A') {
    try {
      const q = await pool.query(
        `SELECT r.id, r.start_date, r.end_date, r.total_cost,
                u.name AS renter_name, e.name AS equipment_name, e.daily_rate
           FROM rentals r
           LEFT JOIN users u ON r.renter_id = u.id
           LEFT JOIN equipment e ON r.equipment_id = e.id
          WHERE r.id = $1`,
        [rentalId]
      );
      if (q.rows.length) {
        const row = q.rows[0];
        renter = row.renter_name || renter;
        equipment = row.equipment_name || equipment;
        startDate = (row.start_date && row.start_date.toISOString) ? row.start_date.toISOString().slice(0, 10) : (row.start_date || startDate);
        endDate = (row.end_date && row.end_date.toISOString) ? row.end_date.toISOString().slice(0, 10) : (row.end_date || endDate);
        total = row.total_cost || total;
      }
    } catch (_) { /* tolerate missing DB */ }
  }

  const lines = [
    '================================================================',
    '            EQUIPMENT RENTAL AGREEMENT',
    '================================================================',
    '',
    `Agreement #: RA-${rentalId}-${Date.now().toString(36).toUpperCase()}`,
    `Issued:      ${new Date().toISOString().slice(0, 19).replace('T', ' ')} UTC`,
    '',
    '--- PARTIES ---------------------------------------------------',
    `Lessor:      AI Equipment Rental Platform`,
    `Lessee:      ${renter}`,
    '',
    '--- EQUIPMENT -------------------------------------------------',
    `Item:        ${equipment}`,
    `Rental ID:   ${rentalId}`,
    '',
    '--- TERM ------------------------------------------------------',
    `Start Date:  ${startDate}`,
    `End Date:    ${endDate}`,
    `Total Cost:  $${Number(total).toFixed ? Number(total).toFixed(2) : total}`,
    '',
    '--- TERMS & CONDITIONS ----------------------------------------',
    '1. Lessee accepts equipment in as-is condition at pickup.',
    '2. Lessee responsible for damage beyond normal wear & tear.',
    '3. Late returns charged at 1.5x daily rate per day.',
    '4. Lessor not liable for indirect or consequential damages.',
    '5. Either party may cancel with 24h written notice before start.',
    '6. Insurance coverage required for items over $1,000 daily.',
    '7. Equipment must be returned with same fuel level as pickup.',
    '8. Disputes governed by laws of the jurisdiction of rental.',
    '',
    '--- SIGNATURES ------------------------------------------------',
    '',
    `Lessee:  _________________________   Date: __________`,
    '',
    `Lessor:  _________________________   Date: __________`,
    '',
    '================================================================',
    'This document is machine-generated. Print to PDF via browser.',
    '================================================================',
  ];
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Content-Disposition', `inline; filename="rental-agreement-${rentalId}.txt"`);
  res.send(lines.join('\n'));
});

// ============================================================
// 4) NON-VIZ - Pricing/Category Rules editor (CRUD)
// GET    /api/custom-views/pricing-rules
// POST   /api/custom-views/pricing-rules        { category, day_rate, week_rate, month_rate, notes }
// PUT    /api/custom-views/pricing-rules/:id    { ... }
// DELETE /api/custom-views/pricing-rules/:id
// ============================================================
router.get('/pricing-rules', async (req, res) => {
  await ensurePricingTable();
  try {
    const r = await pool.query('SELECT * FROM pricing_rules ORDER BY id');
    return res.json({ rules: r.rows });
  } catch (_) {
    return res.json({ rules: _memRules });
  }
});

router.post('/pricing-rules', async (req, res) => {
  await ensurePricingTable();
  const { category, day_rate, week_rate, month_rate, notes } = req.body || {};
  if (!category || typeof category !== 'string') {
    return res.status(400).json({ error: 'category required' });
  }
  const dr = Number(day_rate) || 0, wr = Number(week_rate) || 0, mr = Number(month_rate) || 0;
  try {
    const r = await pool.query(
      `INSERT INTO pricing_rules (category, day_rate, week_rate, month_rate, notes)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [category, dr, wr, mr, notes || '']
    );
    return res.status(201).json({ rule: r.rows[0] });
  } catch (_) {
    const row = { id: _memSeq++, category, day_rate: dr, week_rate: wr, month_rate: mr, notes: notes || '' };
    _memRules.push(row);
    return res.status(201).json({ rule: row });
  }
});

router.put('/pricing-rules/:id', async (req, res) => {
  await ensurePricingTable();
  const id = parseInt(req.params.id, 10);
  const { category, day_rate, week_rate, month_rate, notes } = req.body || {};
  try {
    const r = await pool.query(
      `UPDATE pricing_rules
          SET category = COALESCE($2, category),
              day_rate = COALESCE($3, day_rate),
              week_rate = COALESCE($4, week_rate),
              month_rate = COALESCE($5, month_rate),
              notes = COALESCE($6, notes),
              updated_at = NOW()
        WHERE id = $1 RETURNING *`,
      [id, category, day_rate, week_rate, month_rate, notes]
    );
    if (!r.rows.length) return res.status(404).json({ error: 'rule not found' });
    return res.json({ rule: r.rows[0] });
  } catch (_) {
    const idx = _memRules.findIndex(x => x.id === id);
    if (idx === -1) return res.status(404).json({ error: 'rule not found' });
    _memRules[idx] = {
      ..._memRules[idx],
      ...(category !== undefined && { category }),
      ...(day_rate !== undefined && { day_rate: Number(day_rate) }),
      ...(week_rate !== undefined && { week_rate: Number(week_rate) }),
      ...(month_rate !== undefined && { month_rate: Number(month_rate) }),
      ...(notes !== undefined && { notes }),
    };
    return res.json({ rule: _memRules[idx] });
  }
});

router.delete('/pricing-rules/:id', async (req, res) => {
  await ensurePricingTable();
  const id = parseInt(req.params.id, 10);
  try {
    const r = await pool.query('DELETE FROM pricing_rules WHERE id = $1 RETURNING id', [id]);
    if (!r.rows.length) return res.status(404).json({ error: 'rule not found' });
    return res.json({ deleted: id });
  } catch (_) {
    const idx = _memRules.findIndex(x => x.id === id);
    if (idx === -1) return res.status(404).json({ error: 'rule not found' });
    _memRules.splice(idx, 1);
    return res.json({ deleted: id });
  }
});

module.exports = router;
