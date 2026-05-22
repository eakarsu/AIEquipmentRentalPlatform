const express = require('express');

const router = express.Router();

let rows = [
  { id: 1, rental_id: 'RNT-1042', equipment_name: 'CAT 308 Excavator', customer: 'Mason Civil', meter_hours_in: 1248, damage_status: 'minor', cleaning_required: 'yes', deposit_hold: 450, status: 'review' },
  { id: 2, rental_id: 'RNT-1051', equipment_name: 'Genie S-65 Boom Lift', customer: 'Skyline Electric', meter_hours_in: 832, damage_status: 'none', cleaning_required: 'no', deposit_hold: 0, status: 'cleared' },
];
const nextId = () => rows.reduce((max, row) => Math.max(max, row.id), 0) + 1;

router.get('/', (req, res) => res.json(rows));
router.post('/', (req, res) => {
  const row = { id: nextId(), ...req.body };
  rows.unshift(row);
  res.status(201).json(row);
});
router.put('/:id', (req, res) => {
  const id = Number(req.params.id);
  const idx = rows.findIndex((row) => row.id === id);
  if (idx === -1) return res.status(404).json({ error: 'not found' });
  rows[idx] = { ...rows[idx], ...req.body, id };
  res.json(rows[idx]);
});
router.delete('/:id', (req, res) => {
  rows = rows.filter((row) => row.id !== Number(req.params.id));
  res.json({ message: 'deleted' });
});

module.exports = router;
