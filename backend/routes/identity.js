/**
 * Renter Identity Verification (KYC) — pluggable stub.
 *
 * - POST /api/identity/start          — start a KYC session (returns mock URL)
 * - POST /api/identity/webhook        — provider webhook (HMAC-protected)
 * - GET  /api/identity/me             — current verification status
 *
 * Combined with the AI trust-score, the rentals service can require
 * `kyc_status === 'verified'` before allowing high-value rentals (>$200/day).
 */
const express = require('express');
const crypto = require('crypto');
const pool = require('../db');
const auth = require('../middleware/auth');
const router = express.Router();

let schemaReady = false;
async function ensureSchema() {
  if (schemaReady) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS identity_verifications (
      id SERIAL PRIMARY KEY,
      user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      provider VARCHAR(50) DEFAULT 'mock',
      session_id VARCHAR(128),
      status VARCHAR(30) DEFAULT 'pending',
      details JSONB,
      verified_at TIMESTAMP,
      created_at TIMESTAMP DEFAULT NOW()
    )
  `).catch(() => {});
  schemaReady = true;
}
ensureSchema().catch(() => {});

router.post('/start', auth, async (req, res) => {
  try {
    await ensureSchema();
    const sessionId = crypto.randomBytes(16).toString('hex');
    await pool.query(
      `INSERT INTO identity_verifications (user_id, session_id, status)
       VALUES ($1, $2, 'pending')
       ON CONFLICT (user_id) DO UPDATE SET session_id = EXCLUDED.session_id, status = 'pending'`,
      [req.user.id, sessionId]
    );
    // Mock provider — in real life return a hosted URL from Stripe Identity / SumSub.
    res.json({
      session_id: sessionId,
      verification_url: `${process.env.IDENTITY_PROVIDER_URL || 'https://kyc.example.com/verify'}?session=${sessionId}`,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/webhook', express.json({ verify: (req, _r, buf) => { req.rawBody = buf; } }), async (req, res) => {
  try {
    const secret = process.env.IDENTITY_WEBHOOK_SECRET;
    if (!secret) return res.status(503).json({ error: 'Webhook disabled' });
    const sig = String(req.header('x-signature') || '');
    const expected = crypto.createHmac('sha256', secret).update(req.rawBody || Buffer.from('')).digest('hex');
    try {
      if (!crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(sig, 'hex'))) {
        return res.status(401).json({ error: 'Invalid signature' });
      }
    } catch {
      return res.status(401).json({ error: 'Invalid signature' });
    }

    const { session_id, status, details } = req.body || {};
    if (!session_id) return res.status(400).json({ error: 'session_id required' });

    const ok = ['verified', 'failed', 'pending'].includes(status) ? status : 'pending';
    await pool.query(
      `UPDATE identity_verifications SET status = $1, details = $2::jsonb,
         verified_at = CASE WHEN $1 = 'verified' THEN NOW() ELSE verified_at END
       WHERE session_id = $3`,
      [ok, JSON.stringify(details || {}), session_id]
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/me', auth, async (req, res) => {
  try {
    await ensureSchema();
    const r = await pool.query('SELECT * FROM identity_verifications WHERE user_id = $1', [req.user.id]);
    res.json(r.rows[0] || { status: 'not_started' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Helper exported for use by rentals to gate high-value rentals.
async function isUserVerified(userId) {
  try {
    const r = await pool.query('SELECT status FROM identity_verifications WHERE user_id = $1', [userId]);
    return r.rows[0]?.status === 'verified';
  } catch {
    return false;
  }
}

module.exports = router;
module.exports.isUserVerified = isUserVerified;
