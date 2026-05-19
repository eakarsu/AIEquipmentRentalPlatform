// Computer-vision damage assessment: upload photos, auto-calculate repair
// costs.
const express = require('express');
const pool = require('../db');
const auth = require('../middleware/auth');
const { callOpenRouter, parseAIJson } = require('../openrouter');
const { aiRateLimiter } = require('../middleware/rateLimiter');
const router = express.Router();

async function describeImages(images) {
  // TODO: configure credentials — OPENAI_API_KEY (vision)
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  const content = [
    { type: 'text', text: 'Inspect images of rental equipment for damage. Output JSON {"damages":[{"location":"...","severity":"minor|moderate|severe","est_cost":number}],"total_est_cost":number}.' },
    ...images.slice(0, 5).map(img => img.url ? { type: 'image_url', image_url: { url: img.url } } : { type: 'image_url', image_url: { url: `data:image/png;base64,${img.base64}` } }),
  ];
  const r = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'gpt-4o-mini', messages: [{ role: 'user', content }], max_tokens: 800 }),
  });
  if (!r.ok) return null;
  const j = await r.json();
  return j.choices?.[0]?.message?.content;
}

// POST /api/damage-assessment/inspect { rental_id, images:[{url?, base64?}] }
router.post('/inspect', auth, aiRateLimiter, async (req, res) => {
  try {
    const { rental_id, images = [] } = req.body || {};
    if (!rental_id || !Array.isArray(images) || !images.length) return res.status(400).json({ error: 'rental_id + images[] required' });
    const raw = await describeImages(images);
    if (!raw) return res.status(503).json({ error: 'Vision API not configured (OPENAI_API_KEY)' });
    const parsed = parseAIJson(raw) || { raw };
    try {
      await pool.query(`INSERT INTO damage_reports (rental_id, report, estimated_cost, source, created_at) VALUES ($1,$2,$3,'cv',NOW())`, [rental_id, JSON.stringify(parsed), parsed.total_est_cost || null]);
    } catch {}
    return res.json({ rental_id, assessment: parsed });
  } catch (e) {
    return res.status(500).json({ error: 'inspect failed' });
  }
});

module.exports = router;
