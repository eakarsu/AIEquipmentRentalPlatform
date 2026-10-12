const express = require('express');
const pool = require('../db');
const auth = require('../middleware/auth');
const { callOpenRouter, parseAIJson } = require('../openrouter');
const { aiRateLimiter } = require('../middleware/rateLimiter');
const router = express.Router();

// Helper: persist AI result to ai_insights table (with JSONB parse via parseAIJson)
async function persistInsight(insightType, entityId, entityType, resultText, userId) {
  try {
    const parsed = parseAIJson(resultText);
    if (parsed?.status === 'unavailable') return;
    await pool.query(
      `INSERT INTO ai_insights (insight_type, entity_id, entity_type, result_text, result_json, model_used, user_id)
       VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7)`,
      [
        insightType,
        entityId || null,
        entityType || null,
        resultText,
        parsed ? JSON.stringify(parsed) : null,
        process.env.OPENROUTER_MODEL || 'anthropic/claude-3-5-sonnet-20241022',
        userId || null,
      ]
    );
  } catch (err) {
    console.error('Failed to persist AI insight:', err.message);
  }
}

// POST /api/ai/trust-score
// Accepts { user_id }, fetches rental history, reviews, and fraud detection history,
// returns a trust score (0-100) with breakdown
router.post('/trust-score', auth, aiRateLimiter, async (req, res) => {
  try {
    const { user_id } = req.body;
    if (!user_id) return res.status(400).json({ error: 'user_id is required' });

    // Fetch user info
    const userResult = await pool.query('SELECT id, name, email, created_at FROM users WHERE id = $1', [user_id]);
    if (userResult.rows.length === 0) return res.status(404).json({ error: 'User not found' });
    const user = userResult.rows[0];

    // Fetch rental history
    const rentals = await pool.query(
      `SELECT r.*, e.name as equipment_name, e.daily_rate
       FROM rentals r JOIN equipment e ON r.equipment_id = e.id
       WHERE r.renter_id = $1 ORDER BY r.created_at DESC`,
      [user_id]
    );

    // Fetch reviews left about this renter's rentals
    const reviews = await pool.query(
      `SELECT rv.rating, rv.comment, e.name as equipment_name
       FROM reviews rv
       JOIN rentals r ON rv.rental_id = r.id
       JOIN equipment e ON r.equipment_id = e.id
       WHERE r.renter_id = $1`,
      [user_id]
    );

    // Fetch fraud detection history for this user
    const fraudInsights = await pool.query(
      `SELECT result_text, created_at FROM ai_insights
       WHERE user_id = $1 AND insight_type = 'fraud-detection'
       ORDER BY created_at DESC LIMIT 5`,
      [user_id]
    );

    const totalRentals = rentals.rows.length;
    const completedRentals = rentals.rows.filter(r => r.status === 'completed').length;
    const cancelledRentals = rentals.rows.filter(r => r.status === 'cancelled').length;
    const avgRating = reviews.rows.length > 0
      ? (reviews.rows.reduce((sum, r) => sum + parseFloat(r.rating), 0) / reviews.rows.length).toFixed(2)
      : 'No reviews yet';

    const prompt = `Generate a comprehensive trust score for this platform user based on their history:

User: ${user.name} (member since ${new Date(user.created_at).toLocaleDateString()})

Rental History:
- Total rentals: ${totalRentals}
- Completed: ${completedRentals}
- Cancelled: ${cancelledRentals}
- Active/Pending: ${totalRentals - completedRentals - cancelledRentals}
Recent rentals: ${rentals.rows.slice(0, 5).map(r => `${r.equipment_name} (${r.status}, $${r.total_cost})`).join(', ') || 'None'}

Review Ratings: Average ${avgRating} from ${reviews.rows.length} reviews
Recent reviews: ${reviews.rows.slice(0, 3).map(r => `[${r.rating}/5] ${r.equipment_name}: "${r.comment}"`).join('\n') || 'None'}

Fraud Detection History: ${fraudInsights.rows.length} flags recorded
${fraudInsights.rows.length > 0 ? 'Recent fraud analysis summary: ' + fraudInsights.rows[0].result_text.substring(0, 200) : 'No fraud flags'}

Calculate and provide:
1. Overall Trust Score (0-100)
2. Component scores:
   - Rental completion rate score (0-100)
   - Review rating score (0-100)
   - Account longevity score (0-100)
   - Fraud risk score (0-100, where 100 = no fraud risk)
3. Trust level classification (Low/Medium/High/Excellent)
4. Key positive factors
5. Risk factors or areas of concern
6. Recommended rental deposit multiplier based on trust score

Format as structured JSON with these exact keys: overall_score, components, trust_level, positive_factors, risk_factors, deposit_multiplier, summary`;

    const result = await callOpenRouter(
      'You are an AI trust and reputation scoring specialist for equipment rental platforms. Generate objective, data-driven trust scores.',
      prompt
    );

    await persistInsight('trust-score', String(user_id), 'user', result, req.user.id);

    res.json({
      user_id,
      user_name: user.name,
      trust_analysis: result,
      type: 'trust-score',
      generated_at: new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/ai/maintenance-scheduler
// Accepts { equipment_id }, fetches maintenance predictor result + rental schedule,
// creates maintenance record, sets equipment status to 'maintenance_scheduled'
router.post('/maintenance-scheduler', auth, aiRateLimiter, async (req, res) => {
  try {
    const { equipment_id, apply } = req.body;
    if (!equipment_id) return res.status(400).json({ error: 'equipment_id is required' });

    // Fetch equipment details
    const equipResult = await pool.query('SELECT * FROM equipment WHERE id = $1', [equipment_id]);
    if (equipResult.rows.length === 0) return res.status(404).json({ error: 'Equipment not found' });
    const equipment = equipResult.rows[0];

    // Authorization: only owner or admin may schedule maintenance.
    if (equipment.owner_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only the owner can schedule maintenance for this equipment' });
    }

    // Fetch upcoming/active rentals for this equipment
    const upcomingRentals = await pool.query(
      `SELECT start_date, end_date, status FROM rentals
       WHERE equipment_id = $1 AND status NOT IN ('completed', 'cancelled')
         AND end_date >= NOW()
       ORDER BY start_date ASC`,
      [equipment_id]
    );

    // Fetch latest maintenance predictor insight for this equipment
    const latestInsight = await pool.query(
      `SELECT result_text, created_at FROM ai_insights
       WHERE entity_id = $1 AND entity_type = 'equipment' AND insight_type = 'maintenance-predictor'
       ORDER BY created_at DESC LIMIT 1`,
      [String(equipment_id)]
    );

    const bookedPeriods = upcomingRentals.rows.map(r =>
      `${r.start_date} to ${r.end_date} (${r.status})`
    ).join('\n') || 'No upcoming bookings';

    const prompt = `Schedule optimal maintenance for this equipment:

Equipment: ${equipment.name} (ID: ${equipment.id})
Category: ${equipment.category}
Current Status: ${equipment.status}
Condition Rating: ${equipment.condition_rating}/10
Location: ${equipment.location || 'Not specified'}

Booked periods (avoid scheduling maintenance during these):
${bookedPeriods}

Latest AI Maintenance Prediction:
${latestInsight.rows.length > 0 ? latestInsight.rows[0].result_text.substring(0, 500) : 'No previous maintenance prediction available'}

Provide:
1. Optimal maintenance date (specific date, avoiding booked periods)
2. Maintenance type recommended (preventive/corrective/inspection)
3. Estimated duration of maintenance (in days)
4. Priority level (low/medium/high/urgent)
5. Estimated cost range
6. Brief maintenance checklist (5-7 items)
7. Next maintenance date after this one

Format as JSON with keys: optimal_date, maintenance_type, duration_days, priority, estimated_cost_range, checklist, next_maintenance_date, notes`;

    const result = await callOpenRouter(
      'You are an AI maintenance scheduling specialist for equipment rental operations. Schedule maintenance intelligently to minimize downtime and revenue loss.',
      prompt
    );

    await persistInsight('maintenance-scheduler', String(equipment_id), 'equipment', result, req.user.id);

    // Status is only mutated when the caller explicitly opts in via { apply: true }.
    // Default behaviour returns the AI suggestion for human review.
    let statusUpdated = null;
    if (apply === true) {
      await pool.query(
        "UPDATE equipment SET status = 'maintenance_scheduled', updated_at = NOW() WHERE id = $1",
        [equipment_id]
      );
      statusUpdated = 'maintenance_scheduled';
    }

    res.json({
      equipment_id,
      equipment_name: equipment.name,
      schedule: result,
      status_updated_to: statusUpdated,
      requires_apply: statusUpdated === null,
      type: 'maintenance-scheduler',
      generated_at: new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/ai/bundle-suggest
// Accepts { equipment_ids: [] }, fetches all equipment details,
// suggests optimal bundle packages with discount reasoning
router.post('/bundle-suggest', auth, aiRateLimiter, async (req, res) => {
  try {
    const { equipment_ids } = req.body;
    if (!equipment_ids || !Array.isArray(equipment_ids) || equipment_ids.length === 0) {
      return res.status(400).json({ error: 'equipment_ids array is required and must not be empty' });
    }

    // Fetch details for all requested equipment
    const placeholders = equipment_ids.map((_, i) => `$${i + 1}`).join(', ');
    const equipmentResult = await pool.query(
      `SELECT e.*, u.name as owner_name FROM equipment e
       JOIN users u ON e.owner_id = u.id
       WHERE e.id IN (${placeholders})`,
      equipment_ids
    );

    if (equipmentResult.rows.length === 0) {
      return res.status(404).json({ error: 'No equipment found for provided IDs' });
    }

    const equipmentList = equipmentResult.rows.map(e =>
      `- ${e.name} (${e.category}): $${e.daily_rate}/day, Condition: ${e.condition_rating}/10, Status: ${e.status}`
    ).join('\n');

    const totalDailyRate = equipmentResult.rows.reduce((sum, e) => sum + parseFloat(e.daily_rate || 0), 0);

    const prompt = `Create optimal bundle packages for these equipment items:

Selected Equipment:
${equipmentList}

Combined daily rate if rented separately: $${totalDailyRate.toFixed(2)}/day

Create bundle recommendations:
1. Short-term bundle (1-7 days): suggested bundle name, included items, bundle price, discount %, savings amount
2. Weekly bundle (7-30 days): suggested bundle name, included items, bundle price, discount %, savings amount
3. Monthly bundle (30+ days): suggested bundle name, included items, bundle price, discount %, savings amount
4. Best value recommendation (which bundle gives the best value and why)
5. Upsell suggestion: what additional equipment would complement this bundle and why
6. Marketing description for this bundle (2-3 sentences, catchy and professional)
7. Ideal customer profile for this bundle

Format as JSON with keys: short_term_bundle, weekly_bundle, monthly_bundle, best_value_recommendation, upsell_suggestion, marketing_description, ideal_customer_profile`;

    const result = await callOpenRouter(
      'You are an AI pricing and bundle strategy specialist for equipment rental platforms. Create attractive, profitable bundle packages that deliver value to customers.',
      prompt
    );

    await persistInsight('bundle-suggest', null, 'platform', result, req.user.id);

    res.json({
      equipment_ids,
      equipment_count: equipmentResult.rows.length,
      combined_daily_rate: totalDailyRate.toFixed(2),
      bundle_suggestions: result,
      type: 'bundle-suggest',
      generated_at: new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/ai/fleet-analytics
// Returns AI-generated utilization / idle-time analytics across an owner's fleet.
router.post('/fleet-analytics', auth, aiRateLimiter, async (req, res) => {
  try {
    if (!process.env.OPENROUTER_API_KEY) {
      return res.status(503).json({ error: 'AI service unavailable: OPENROUTER_API_KEY not configured' });
    }
    const { owner_id, window_days } = req.body || {};
    const ownerId = owner_id ? parseInt(owner_id, 10) : req.user.id;
    const days = Math.max(1, Math.min(365, parseInt(window_days, 10) || 90));

    const equip = await pool.query(
      `SELECT id, name, category, daily_rate, status, condition_rating, location
       FROM equipment WHERE owner_id = $1 ORDER BY id ASC`,
      [ownerId]
    );

    if (equip.rows.length === 0) {
      return res.json({ analytics: { status: 'unavailable', summary: 'No equipment is listed for this owner. Select an owner with equipment before requesting fleet analytics.' } });
    }

    const rentals = await pool.query(
      `SELECT r.equipment_id, r.start_date, r.end_date, r.status, r.total_cost
       FROM rentals r
       JOIN equipment e ON r.equipment_id = e.id
       WHERE e.owner_id = $1
         AND r.start_date >= NOW() - ($2 || ' days')::interval`,
      [ownerId, String(days)]
    );

    const utilByEquip = {};
    for (const e of equip.rows) {
      utilByEquip[e.id] = { name: e.name, rented_days: 0, total_revenue: 0, rental_count: 0 };
    }
    for (const r of rentals.rows) {
      const u = utilByEquip[r.equipment_id];
      if (!u) continue;
      const start = new Date(r.start_date);
      const end = new Date(r.end_date);
      const diff = Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)));
      u.rented_days += diff;
      u.total_revenue += parseFloat(r.total_cost || 0);
      u.rental_count += 1;
    }
    const summary = Object.entries(utilByEquip).map(([id, u]) => {
      const utilization = ((u.rented_days / days) * 100).toFixed(1);
      return `- [${id}] ${u.name}: ${u.rented_days} rented days / ${days} (${utilization}% util), ${u.rental_count} rentals, $${u.total_revenue.toFixed(2)} revenue`;
    }).join('\n');

    const prompt = `Analyze fleet utilization for an equipment rental owner over the last ${days} days.

Fleet (${equip.rows.length} items):
${summary}

Provide:
1. Top utilized items (with utilization %).
2. Idle/underused items (utilization < 25%) and likely reasons.
3. Revenue concentration (which items drive most revenue).
4. Re-pricing or re-listing recommendations for idle items.
5. Suggested fleet expansion targets (categories to add).
6. Three actionable next steps the owner should take this month.

Format as JSON with keys: top_utilized, underused, revenue_concentration, repricing_recommendations, expansion_targets, next_steps, summary`;

    const result = await callOpenRouter(
      'You are an AI fleet analytics specialist for equipment rental businesses. Produce concrete, owner-actionable insights.',
      prompt
    );

    await persistInsight('fleet-analytics', String(ownerId), 'owner', result, req.user.id);

    res.json({
      owner_id: ownerId,
      window_days: days,
      equipment_count: equip.rows.length,
      analytics: result,
      type: 'fleet-analytics',
      generated_at: new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/ai/insurance-claim-assist
// Accepts { damage_report_id }, returns a structured insurance claim narrative.
router.post('/insurance-claim-assist', auth, aiRateLimiter, async (req, res) => {
  try {
    if (!process.env.OPENROUTER_API_KEY) {
      return res.status(503).json({ error: 'AI service unavailable: OPENROUTER_API_KEY not configured' });
    }
    const { damage_report_id } = req.body || {};
    if (!damage_report_id) return res.status(400).json({ error: 'damage_report_id is required' });

    let report;
    try {
      const r = await pool.query(
        `SELECT d.*, r.equipment_id, r.renter_id, r.start_date, r.end_date,
                e.name AS equipment_name, e.category, e.owner_id, e.daily_rate
         FROM damage_reports d
         JOIN rentals r ON d.rental_id = r.id
         JOIN equipment e ON r.equipment_id = e.id
         WHERE d.id = $1`,
        [damage_report_id]
      );
      if (r.rows.length === 0) return res.json({ claim: { status: 'unavailable', summary: 'No damage report matches this selection. Submit or select an existing damage report before drafting a claim.' } });
      report = r.rows[0];
    } catch (err) {
      return res.json({ claim: { status: 'unavailable', summary: 'Damage reports are unavailable. Submit a damage report before drafting a claim.' } });
    }

    if (report.owner_id !== req.user.id && report.renter_id !== req.user.id && report.submitted_by !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'You are not authorized to view this damage report' });
    }

    const photos = Array.isArray(report.photo_urls) ? report.photo_urls : [];
    const aiAssessment = report.ai_assessment ? JSON.stringify(report.ai_assessment) : 'None on file';

    const prompt = `Draft a structured insurance claim package for the following equipment-rental damage report.

Equipment: ${report.equipment_name} (category: ${report.category})
Rental window: ${report.start_date} to ${report.end_date}
Damage severity (on file): ${report.severity || 'unspecified'}
Estimated repair cost (on file): $${report.estimated_cost_usd || 'unspecified'}
Renter description: ${report.description || '(none)'}
Photos referenced: ${photos.length} photo URL(s)
Prior AI damage assessment: ${aiAssessment.substring(0, 800)}

Produce:
1. Claim summary paragraph (suitable for an adjuster).
2. Policyholder statement (1st-person on behalf of the equipment owner).
3. Itemized damage list with cost estimates.
4. Required supporting documents checklist.
5. Suggested fault attribution (renter / owner / third party / unclear) with rationale.
6. Recommended next actions for owner and renter.
7. Severity rating (minor / moderate / severe / total-loss).

Format as JSON with keys: claim_summary, policyholder_statement, itemized_damage, supporting_documents, fault_attribution, next_actions, severity_rating`;

    const result = await callOpenRouter(
      'You are an AI insurance claim assistant for equipment rental disputes. Produce neutral, well-structured claim documentation.',
      prompt
    );

    await persistInsight('insurance-claim-assist', String(damage_report_id), 'damage_report', result, req.user.id);

    res.json({
      damage_report_id,
      equipment_name: report.equipment_name,
      severity_on_file: report.severity,
      estimated_cost_on_file: report.estimated_cost_usd,
      claim: result,
      type: 'insurance-claim-assist',
      generated_at: new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/ai/dynamic-seasonal-pricing
// Returns seasonally-adjusted price recommendations for an equipment item or category.
//
// Env vars:
//   OPENROUTER_API_KEY (required) — gates endpoint, returns 503 if unset.
//   OPENROUTER_MODEL   (optional) — falls back to anthropic/claude-3-5-sonnet-20241022.
//
// PRODUCT-DECISION: Default season segmentation is the four meteorological
// seasons (winter Dec-Feb, spring Mar-May, summer Jun-Aug, fall Sep-Nov).
// Callers can override via `seasons` payload (array of {name, months}).
router.post('/dynamic-seasonal-pricing', auth, aiRateLimiter, async (req, res) => {
  try {
    if (!process.env.OPENROUTER_API_KEY) {
      return res.status(503).json({ error: 'AI service unavailable: OPENROUTER_API_KEY not configured', missing: 'OPENROUTER_API_KEY' });
    }
    const { equipment_id, category, region, seasons } = req.body || {};
    if (!equipment_id && !category) {
      return res.status(400).json({ error: 'Either equipment_id or category is required' });
    }

    // PRODUCT-DECISION: meteorological seasons in northern hemisphere.
    const defaultSeasons = [
      { name: 'winter', months: [12, 1, 2] },
      { name: 'spring', months: [3, 4, 5] },
      { name: 'summer', months: [6, 7, 8] },
      { name: 'fall',   months: [9, 10, 11] },
    ];
    const useSeasons = Array.isArray(seasons) && seasons.length > 0 ? seasons : defaultSeasons;

    let equipmentRows = [];
    if (equipment_id) {
      const r = await pool.query('SELECT id, name, category, daily_rate, location FROM equipment WHERE id = $1', [equipment_id]);
      if (r.rows.length === 0) return res.status(404).json({ error: 'Equipment not found' });
      equipmentRows = r.rows;
    } else {
      const r = await pool.query('SELECT id, name, category, daily_rate, location FROM equipment WHERE category = $1 LIMIT 30', [category]);
      equipmentRows = r.rows;
    }

    // Pull rentals for the past 12 months bucketed by month for context.
    const ids = equipmentRows.map(e => e.id);
    let monthBuckets = [];
    if (ids.length > 0) {
      const placeholders = ids.map((_, i) => `$${i + 1}`).join(', ');
      const monthly = await pool.query(
        `SELECT EXTRACT(MONTH FROM start_date)::int AS month, COUNT(*)::int AS rentals,
                COALESCE(SUM(total_cost), 0)::float AS revenue
         FROM rentals
         WHERE equipment_id IN (${placeholders})
           AND start_date >= NOW() - INTERVAL '365 days'
         GROUP BY 1 ORDER BY 1 ASC`,
        ids
      );
      monthBuckets = monthly.rows;
    }

    const context = equipmentRows.map(e => `- [${e.id}] ${e.name} (${e.category}) base $${e.daily_rate}/day, region: ${e.location || 'n/a'}`).join('\n');
    const seasonalUsage = useSeasons.map(s => {
      const months = (s.months || []).map(Number);
      const matching = monthBuckets.filter(b => months.includes(b.month));
      const rentals = matching.reduce((a, b) => a + b.rentals, 0);
      const revenue = matching.reduce((a, b) => a + b.revenue, 0);
      return `- ${s.name}: ${rentals} rentals, $${revenue.toFixed(2)} revenue`;
    }).join('\n');

    const prompt = `Recommend dynamic seasonal pricing adjustments.

Region: ${region || 'unspecified'}
Equipment in scope (${equipmentRows.length} item${equipmentRows.length === 1 ? '' : 's'}):
${context || '(no inventory rows)'}

12-month rental volume by season (default = meteorological NH):
${seasonalUsage || '(no rental history)'}

Return JSON with keys:
{
  "recommendations": [{ "season": "", "months": [int], "multiplier": number, "rationale": string, "min_rate": number, "max_rate": number }],
  "promotions": [{ "season": "", "campaign": "", "discount_pct": number }],
  "risks": [string],
  "summary": string
}`;

    const result = await callOpenRouter(
      'You are an AI dynamic-pricing strategist for equipment rental businesses. Produce defensible, demand-aware seasonal multipliers.',
      prompt
    );

    await persistInsight('dynamic-seasonal-pricing', equipment_id ? String(equipment_id) : (category || 'all'), equipment_id ? 'equipment' : 'category', result, req.user.id);

    res.json({
      equipment_count: equipmentRows.length,
      seasons_used: useSeasons,
      analysis: result,
      type: 'dynamic-seasonal-pricing',
      generated_at: new Date().toISOString(),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/ai/agentic-marketplace-search
// Agentic search: takes a free-text need + budget + window, recommends ranked listings + a negotiation strategy.
//
// Env vars:
//   OPENROUTER_API_KEY (required) — gates endpoint, returns 503 if unset.
//
// PRODUCT-DECISION: When the caller does not supply `max_results`, default
// is 10 ranked candidates. When `radius_km` is omitted, default is "no
// geographic filter" (rank globally) since the platform stores location as
// free text rather than coordinates.
router.post('/agentic-marketplace-search', auth, aiRateLimiter, async (req, res) => {
  try {
    if (!process.env.OPENROUTER_API_KEY) {
      return res.status(503).json({ error: 'AI service unavailable: OPENROUTER_API_KEY not configured', missing: 'OPENROUTER_API_KEY' });
    }
    const { query, budget_per_day, window_days, location, max_results } = req.body || {};
    if (!query || typeof query !== 'string') {
      return res.status(400).json({ error: 'query (free-text description of need) is required' });
    }
    // PRODUCT-DECISION: cap candidate set at 10 items by default.
    const limit = Math.max(1, Math.min(25, parseInt(max_results, 10) || 10));

    // Pull a candidate pool. Use a simple ILIKE filter on name/category, plus optional location filter.
    const params = [`%${query}%`];
    let sql = `SELECT id, name, category, daily_rate, location, condition_rating, status
               FROM equipment
               WHERE (name ILIKE $1 OR category ILIKE $1 OR description ILIKE $1)
                 AND status IN ('available', 'active', 'listed')`;
    if (location) {
      params.push(`%${location}%`);
      sql += ` AND location ILIKE $${params.length}`;
    }
    if (budget_per_day) {
      params.push(parseFloat(budget_per_day));
      sql += ` AND daily_rate <= $${params.length}`;
    }
    sql += ` ORDER BY condition_rating DESC NULLS LAST, daily_rate ASC LIMIT $${params.length + 1}`;
    params.push(limit);

    let candidates = [];
    try {
      const r = await pool.query(sql, params);
      candidates = r.rows;
    } catch (e) {
      // Fall back to category-agnostic listing if status filter or columns differ.
      try {
        const r = await pool.query('SELECT id, name, category, daily_rate, location FROM equipment LIMIT $1', [limit]);
        candidates = r.rows;
      } catch {
        candidates = [];
      }
    }

    const candidateText = candidates.map((c, i) =>
      `${i + 1}. [${c.id}] ${c.name} (${c.category}) — $${c.daily_rate}/day, location: ${c.location || 'n/a'}, condition: ${c.condition_rating || 'n/a'}/10`
    ).join('\n');

    const prompt = `An equipment renter described their need. Rank the candidate listings, recommend a primary pick, and draft a negotiation message.

Renter need: ${query}
Budget per day: ${budget_per_day || 'flexible'}
Rental window (days): ${window_days || 'flexible'}
Preferred location: ${location || 'no preference'}

Candidate listings (already filtered):
${candidateText || '(no matches)'}

Return JSON with keys:
{
  "ranked": [{ "rank": int, "equipment_id": int, "fit_score_0_100": int, "rationale": string, "concerns": [string] }],
  "primary_pick": { "equipment_id": int, "why": string },
  "negotiation_strategy": { "opening_offer_per_day": number, "talking_points": [string], "draft_message_to_owner": string },
  "alternative_categories_to_consider": [string],
  "summary": string
}`;

    const result = await callOpenRouter(
      'You are an agentic equipment-rental procurement assistant. Rank concrete candidates, never invent equipment IDs that are not in the list, and draft a polite negotiation message.',
      prompt
    );

    await persistInsight('agentic-marketplace-search', null, 'platform', result, req.user.id);

    res.json({
      query,
      candidate_count: candidates.length,
      candidates,
      analysis: result,
      type: 'agentic-marketplace-search',
      generated_at: new Date().toISOString(),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
