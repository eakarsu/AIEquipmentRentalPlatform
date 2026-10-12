// ============================================================
// === Batch 03 Gaps & Frontend Mounts ===
// Auto-generated Gap-feature endpoints (lean v0).
// TODO: configure credentials (set OPENROUTER_API_KEY).
// ============================================================
const express = require('express');
const router = express.Router();

let _gfReady = false;
async function ensureGapTable(pool) {
  if (_gfReady || !pool) return;
  try {
    await pool.query(`CREATE TABLE IF NOT EXISTS gap_features (
      id SERIAL PRIMARY KEY,
      slug VARCHAR(120) NOT NULL,
      user_id INT,
      input JSONB,
      output JSONB,
      created_at TIMESTAMPTZ DEFAULT NOW()
    )`);
    _gfReady = true;
  } catch (_) { /* tolerant of missing DB */ }
}

async function callAI(prompt) {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) return { ok: false, status: 503, error: 'AI service unavailable. Set OPENROUTER_API_KEY (TODO: configure credentials).' };
  try {
    const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${key}` },
      body: JSON.stringify({
        model: process.env.OPENROUTER_MODEL || 'anthropic/claude-3.5-sonnet',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 800,
      }),
    });
    const data = await r.json();
    const text = data?.choices?.[0]?.message?.content || '';
    return { ok: r.ok, status: r.status, text, raw: data };
  } catch (e) {
    return { ok: false, status: 500, error: String(e.message || e) };
  }
}

function buildHandler(slug, label, hint) {
  return async (req, res) => {
    const body = req.body || {};
    const userId = req.user?.id || null;
    const prompt = `Feature: ${label}\nContext hint: ${hint}\nUser input:\n${JSON.stringify(body, null, 2)}\n\nProduce a concise, actionable response.`;
    const ai = await callAI(prompt);
    try {
      const pool = req.app.locals.pool || req.app.get('pool') || null;
      if (pool) {
        await ensureGapTable(pool);
        await pool.query('INSERT INTO gap_features(slug, user_id, input, output) VALUES ($1,$2,$3,$4)',
          [slug, userId, body, { text: ai.text || ai.error || null }]);
      }
    } catch (_) { /* tolerant */ }
    if (!ai.ok) return res.json({ slug, label, result: { status: 'unavailable', summary: 'AI analysis is unavailable right now. Your request was not analyzed; try again when the provider is configured and available.' } });
    res.json({ slug, label, result: ai.text });
  };
}

router.post('/gap-no-competitor-pricing-real-time-scraper', buildHandler('gap-ai-no-competitor-pricing-real-time-scraper', 'No competitor-pricing real-time scraper', 'No competitor-pricing real-time scraper'));
router.post('/gap-no-fleet-analytics-utilisation-idle-time', buildHandler('gap-ai-no-fleet-analytics-utilisation-idle-time', 'No fleet-analytics (utilisation/idle-time)', 'No fleet-analytics (utilisation/idle-time)'));
router.post('/gap-no-insurance-claim-photo-assistant-integrated-with-the-claim', buildHandler('gap-ai-no-insurance-claim-photo-assistant-integrated-with-the-claim', 'No insurance-claim photo assistant integrated with the claim', 'No insurance-claim photo assistant integrated with the claim flow'));
router.post('/gap-no-notifications-subsystem-no-in-app-messaging-surfaced', buildHandler('gap-non-no-notifications-subsystem-no-in-app-messaging-surfaced', 'No notifications subsystem (no in-app messaging surfaced)', 'No notifications subsystem (no in-app messaging surfaced)'));
router.post('/gap-no-calendar-availability-module', buildHandler('gap-non-no-calendar-availability-module', 'No calendar/availability module', 'No calendar/availability module'));
router.post('/gap-limited-insurance-integration-no-carrier-api', buildHandler('gap-non-limited-insurance-integration-no-carrier-api', 'Limited insurance integration (no carrier API)', 'Limited insurance integration (no carrier API)'));
router.post('/gap-no-compliance-document-module-safety-liability', buildHandler('gap-non-no-compliance-document-module-safety-liability', 'No compliance-document module (safety/liability)', 'No compliance-document module (safety/liability)'));
router.post('/gap-no-multi-currency-observed-despite-cross-border-potential', buildHandler('gap-non-no-multi-currency-observed-despite-cross-border-potential', 'No multi-currency observed despite cross-border potential', 'No multi-currency observed despite cross-border potential'));
router.post('/gap-no-messaging-between-renter-and-owner', buildHandler('gap-non-no-messaging-between-renter-and-owner', 'No messaging between renter and owner', 'No messaging between renter and owner'));

// These catalog suggestions have no implementation yet. Keep their documented
// UI routes explicit and return an honest, readable response without an AI call.
const suggestions = [
  ['cf-agentic-marketplace', 'Agentic marketplace'],
  ['cf-computer-vision-damage-assessment', 'Computer vision damage assessment'],
  ['cf-dynamic-pricing-by-season-demand', 'Dynamic pricing by season and demand'],
  ['cf-peer-to-peer-insurance', 'Peer-to-peer insurance'],
  ['cf-white-label-platform', 'White-label platform'],
  ['cf-integration-with-job-boards', 'Job-board integration'],
  ['cf-maintenance-marketplace', 'Maintenance marketplace'],
];
for (const [path, label] of suggestions) {
  router.post(`/${path}`, (_req, res) => res.json({
    label,
    result: {
      status: 'unavailable',
      summary: `${label} is a proposed feature and is not available in this deployment. No analysis or operational action was performed.`,
    },
  }));
}

module.exports = router;
