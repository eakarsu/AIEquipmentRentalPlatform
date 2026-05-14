/**
 * AI Pricing Auto-Tune Cron.
 *
 * Periodically scans equipment with low utilization (<30%) and asks the
 * `price-optimization` AI for an updated daily rate. The suggested rate is
 * persisted into `ai_insights` so the owner can see + apply it from the UI;
 * actual `daily_rate` mutation requires explicit confirmation via the
 * existing equipment PUT endpoint.
 *
 * Disabled when `PRICING_CRON_ENABLED=false`.
 */
const pool = require('../db');
const { callOpenRouter, parseAIJson } = require('../openrouter');

let started = false;
let timer = null;

async function utilizationFor(equipmentId) {
  // Crude utilization: rented days in last 30 / 30.
  const r = await pool.query(
    `SELECT COALESCE(SUM(LEAST(end_date, NOW()::date) - GREATEST(start_date, (NOW() - INTERVAL '30 days')::date)), 0) AS days
     FROM rentals
     WHERE equipment_id = $1
       AND status NOT IN ('cancelled')
       AND end_date >= (NOW() - INTERVAL '30 days')::date
       AND start_date <= NOW()::date`,
    [equipmentId]
  ).catch(() => ({ rows: [{ days: 0 }] }));
  return Number(r.rows[0]?.days || 0) / 30;
}

async function scan() {
  try {
    const equipment = await pool.query(`SELECT id, name, category, daily_rate, condition_rating, location, owner_id FROM equipment LIMIT 200`);
    for (const e of equipment.rows) {
      const u = await utilizationFor(e.id);
      if (u >= 0.3) continue;

      const prompt = `Equipment "${e.name}" (${e.category}) is under-utilised at ${(u * 100).toFixed(1)}%.
Current daily rate: $${e.daily_rate}. Condition: ${e.condition_rating}/10. Location: ${e.location || 'n/a'}.
Suggest a revised daily rate to improve utilisation. Return STRICT JSON:
{ "suggested_daily_rate": number, "delta_pct": number, "rationale": string, "confidence": number }`;

      const text = await callOpenRouter('You are a rental pricing AI. Output only JSON.', prompt);
      const parsed = parseAIJson(text) || {};
      await pool.query(
        `INSERT INTO ai_insights (insight_type, entity_id, entity_type, result_text, result_json, model_used, user_id)
         VALUES ('price-autotune', $1, 'equipment', $2, $3::jsonb, $4, $5)`,
        [
          String(e.id),
          text,
          JSON.stringify({ utilization_pct: u * 100, ...parsed }),
          process.env.OPENROUTER_MODEL || 'anthropic/claude-3-5-sonnet-20241022',
          e.owner_id,
        ]
      ).catch(err => console.error('[pricingCron] insert failed:', err.message));
    }
  } catch (err) {
    console.error('[pricingCron] scan failed:', err.message);
  }
}

function startPricingCron() {
  if (started) return;
  if (process.env.PRICING_CRON_ENABLED === 'false') return;
  started = true;
  const intervalMs = parseInt(process.env.PRICING_CRON_INTERVAL_MS || '86400000', 10); // daily
  timer = setInterval(() => { scan().catch(() => {}); }, intervalMs);
  setTimeout(() => { scan().catch(() => {}); }, 60_000);
  console.log(`[pricingCron] started (interval=${intervalMs}ms)`);
}

function stopPricingCron() {
  if (timer) clearInterval(timer);
  timer = null;
  started = false;
}

module.exports = { startPricingCron, stopPricingCron };
