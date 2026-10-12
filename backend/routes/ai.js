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

// 1. AI Price Optimization
router.post('/price-optimization', auth, aiRateLimiter, async (req, res) => {
  try {
    const { equipment_name, category, condition, location, current_rate } = req.body;
    const prompt = `Analyze the optimal rental pricing for this equipment:
    - Equipment: ${equipment_name}
    - Category: ${category}
    - Condition: ${condition}/10
    - Location: ${location}
    - Current Daily Rate: $${current_rate}

    Provide a detailed pricing analysis with:
    1. Recommended daily rate
    2. Recommended weekly rate (with discount)
    3. Recommended monthly rate (with discount)
    4. Market comparison insights
    5. Seasonal pricing adjustments
    6. Competitive positioning strategy

    Format the response in a structured way with clear sections and specific dollar amounts.`;

    const result = await callOpenRouter(
      'You are an expert equipment rental pricing analyst. Provide specific, actionable pricing recommendations with exact dollar amounts.',
      prompt
    );
    await persistInsight('price-optimization', null, 'equipment', result, req.user.id);
    res.json({ analysis: result, type: 'price-optimization' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. AI Equipment Matching
router.post('/equipment-matching', auth, aiRateLimiter, async (req, res) => {
  try {
    const { project_description, budget, duration, location } = req.body;
    const equipment = await pool.query("SELECT * FROM equipment WHERE status = 'available' LIMIT 20");
    const equipmentList = equipment.rows.map(e => `- ${e.name} (${e.category}): $${e.daily_rate}/day, ${e.location}, Condition: ${e.condition_rating}/10`).join('\n');

    const prompt = `A customer needs equipment for their project. Match them with the best equipment options.

    Project: ${project_description}
    Budget: $${budget}
    Duration: ${duration} days
    Location: ${location}

    Available Equipment:
    ${equipmentList}

    Provide:
    1. Top 3 recommended equipment matches with reasons
    2. Total estimated cost for each option
    3. Compatibility score (1-100) for each
    4. Alternative suggestions if budget is tight
    5. Bundle recommendations for savings`;

    const result = await callOpenRouter(
      'You are an AI equipment rental consultant. Match customers with the perfect equipment based on their project needs, budget, and location.',
      prompt
    );
    await persistInsight('equipment-matching', null, 'platform', result, req.user.id);
    res.json({ analysis: result, type: 'equipment-matching' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. AI Demand Forecasting
router.post('/demand-forecast', auth, aiRateLimiter, async (req, res) => {
  try {
    const { category, location, time_period } = req.body;
    const rentals = await pool.query(
      'SELECT r.*, e.category, e.name FROM rentals r JOIN equipment e ON r.equipment_id = e.id ORDER BY r.created_at DESC LIMIT 50'
    );
    const rentalHistory = rentals.rows.map(r => `${r.name} (${r.category}): ${r.start_date} to ${r.end_date} - $${r.total_cost}`).join('\n');

    const prompt = `Analyze equipment rental demand and provide forecasting:

    Category Focus: ${category || 'All categories'}
    Location: ${location || 'All locations'}
    Forecast Period: ${time_period || 'Next 3 months'}

    Recent Rental History:
    ${rentalHistory || 'Limited history available'}

    Provide:
    1. Demand forecast for the specified period
    2. Peak demand periods and reasons
    3. Trending equipment categories
    4. Recommended inventory adjustments
    5. Revenue projections
    6. Market opportunity insights`;

    const result = await callOpenRouter(
      'You are an AI demand forecasting specialist for the equipment rental industry. Provide data-driven forecasts and actionable insights.',
      prompt
    );

    await persistInsight('demand-forecast', null, 'platform', result, req.user.id);

    res.json({ analysis: result, type: 'demand-forecast' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. AI Maintenance Predictor
router.post('/maintenance-predictor', auth, aiRateLimiter, async (req, res) => {
  try {
    const { equipment_id, equipment_name, category, age_months, usage_hours, last_maintenance, condition_rating } = req.body;
    const prompt = `Predict maintenance needs for this equipment:

    - Equipment: ${equipment_name}
    - Category: ${category}
    - Age: ${age_months} months
    - Usage Hours: ${usage_hours}
    - Last Maintenance: ${last_maintenance}
    - Current Condition: ${condition_rating}/10

    Provide:
    1. Next maintenance prediction (date and type)
    2. Risk assessment for component failures
    3. Recommended preventive maintenance schedule
    4. Estimated maintenance costs
    5. Equipment lifespan prediction
    6. Recommendations to extend equipment life`;

    const result = await callOpenRouter(
      'You are an AI equipment maintenance specialist. Provide predictive maintenance analysis based on equipment data.',
      prompt
    );

    await persistInsight('maintenance-predictor', equipment_id || null, 'equipment', result, req.user.id);

    res.json({ analysis: result, type: 'maintenance-predictor' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. AI Contract Generator
router.post('/contract-generator', auth, aiRateLimiter, async (req, res) => {
  try {
    const { equipment_name, renter_name, owner_name, daily_rate, start_date, end_date, terms } = req.body;
    const prompt = `Generate a professional equipment rental contract:

    Equipment: ${equipment_name}
    Renter: ${renter_name}
    Owner: ${owner_name}
    Daily Rate: $${daily_rate}
    Start Date: ${start_date}
    End Date: ${end_date}
    Special Terms: ${terms || 'None'}

    Generate a comprehensive rental agreement including:
    1. Parties involved
    2. Equipment description and condition
    3. Rental period and rates
    4. Payment terms
    5. Insurance and liability
    6. Damage and repair responsibilities
    7. Return conditions
    8. Cancellation policy
    9. Dispute resolution
    10. Signatures section`;

    const result = await callOpenRouter(
      'You are a legal contract specialist for equipment rentals. Generate professional, comprehensive rental agreements.',
      prompt
    );
    await persistInsight('contract-generator', null, 'rental', result, req.user.id);
    res.json({ analysis: result, type: 'contract-generator' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 6. AI Customer Support Chatbot
router.post('/chatbot', auth, aiRateLimiter, async (req, res) => {
  try {
    const { message, context } = req.body;
    const equipment = await pool.query('SELECT name, category, daily_rate, status FROM equipment LIMIT 10');
    const catalogInfo = equipment.rows.map(e => `${e.name} (${e.category}): $${e.daily_rate}/day - ${e.status}`).join('\n');

    const prompt = `Customer message: "${message}"

    ${context ? `Previous context: ${context}` : ''}

    Available equipment catalog:
    ${catalogInfo}

    Respond helpfully as a customer support agent for an equipment rental platform. Be friendly, informative, and try to guide them toward renting equipment.`;

    const result = await callOpenRouter(
      'You are a friendly and knowledgeable customer support AI for an equipment rental platform. Help customers find equipment, answer questions about rentals, and resolve issues.',
      prompt
    );
    await persistInsight('chatbot', null, 'conversation', result, req.user.id);
    res.json({ response: result, type: 'chatbot' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 7. AI Fraud Detection
router.post('/fraud-detection', auth, aiRateLimiter, async (req, res) => {
  try {
    const { rental_id, renter_name, rental_amount, equipment_value, rental_duration, location, payment_method } = req.body;
    const prompt = `Analyze this rental transaction for potential fraud:

    Renter: ${renter_name}
    Rental Amount: $${rental_amount}
    Equipment Value: $${equipment_value}
    Duration: ${rental_duration} days
    Location: ${location}
    Payment Method: ${payment_method}

    Assess:
    1. Overall fraud risk score (1-100)
    2. Red flags identified
    3. Risk factors analysis
    4. Recommended verification steps
    5. Comparison with typical rental patterns
    6. Suggested security measures`;

    const result = await callOpenRouter(
      'You are an AI fraud detection specialist for equipment rentals. Analyze transactions for suspicious patterns and provide risk assessments.',
      prompt
    );

    await persistInsight('fraud-detection', rental_id || null, 'rental', result, req.user.id);

    res.json({ analysis: result, type: 'fraud-detection' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 8. AI Market Analysis
router.post('/market-analysis', auth, aiRateLimiter, async (req, res) => {
  try {
    const { category, region, analysis_type } = req.body;
    const equipment = await pool.query('SELECT category, COUNT(*) as count, AVG(daily_rate) as avg_rate FROM equipment GROUP BY category');
    const marketData = equipment.rows.map(e => `${e.category}: ${e.count} listings, Avg $${parseFloat(e.avg_rate).toFixed(2)}/day`).join('\n');

    const prompt = `Provide a comprehensive market analysis for equipment rental:

    Focus Category: ${category || 'All'}
    Region: ${region || 'General'}
    Analysis Type: ${analysis_type || 'Comprehensive'}

    Current Platform Data:
    ${marketData}

    Analyze:
    1. Market size and growth trends
    2. Competitive landscape
    3. Supply vs demand dynamics
    4. Pricing benchmarks
    5. Emerging opportunities
    6. Strategic recommendations
    7. Risk factors and challenges`;

    const result = await callOpenRouter(
      'You are a market research analyst specializing in the equipment rental industry. Provide data-driven market insights and strategic recommendations.',
      prompt
    );
    await persistInsight('market-analysis', null, 'platform', result, req.user.id);
    res.json({ analysis: result, type: 'market-analysis' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 9. AI Equipment Valuation
router.post('/equipment-valuation', auth, aiRateLimiter, async (req, res) => {
  try {
    const { equipment_name, category, age_years, condition, original_price, usage_level } = req.body;
    const prompt = `Provide a professional valuation for this equipment:

    Equipment: ${equipment_name}
    Category: ${category}
    Age: ${age_years} years
    Condition: ${condition}/10
    Original Purchase Price: $${original_price}
    Usage Level: ${usage_level}

    Provide:
    1. Current market value estimate
    2. Fair rental value (daily/weekly/monthly)
    3. Depreciation analysis
    4. Value comparison with similar equipment
    5. Recommended selling price
    6. Investment return analysis
    7. Factors affecting value`;

    const result = await callOpenRouter(
      'You are an AI equipment valuation expert. Provide accurate, market-based equipment valuations with detailed analysis.',
      prompt
    );
    await persistInsight('equipment-valuation', null, 'equipment', result, req.user.id);
    res.json({ analysis: result, type: 'equipment-valuation' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 10. AI Review Analyzer
router.post('/review-analyzer', auth, aiRateLimiter, async (req, res) => {
  try {
    const { reviews } = req.body;
    const reviews_list = await pool.query('SELECT r.*, e.name as equipment_name FROM reviews r JOIN equipment e ON r.equipment_id = e.id ORDER BY r.created_at DESC LIMIT 20');
    const reviewData = reviews_list.rows.length > 0
      ? reviews_list.rows.map(r => `[${r.rating}/5] ${r.equipment_name}: "${r.comment}"`).join('\n')
      : reviews || 'No reviews available yet';

    const prompt = `Analyze these equipment rental reviews:

    ${reviewData}

    Provide:
    1. Overall sentiment analysis
    2. Key themes and patterns
    3. Top positive aspects
    4. Areas for improvement
    5. Customer satisfaction score
    6. Actionable recommendations
    7. Trending concerns`;

    const result = await callOpenRouter(
      'You are an AI review analyst. Analyze customer reviews to extract insights, patterns, and actionable recommendations for an equipment rental platform.',
      prompt
    );
    await persistInsight('review-analyzer', null, 'platform', result, req.user.id);
    res.json({ analysis: result, type: 'review-analyzer' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 11. AI Inventory Optimizer
router.post('/inventory-optimizer', auth, aiRateLimiter, async (req, res) => {
  try {
    const { focus = '' } = req.body || {};
    const equipment = await pool.query(`
      SELECT e.category, e.status, COUNT(*) as count, AVG(e.daily_rate) as avg_rate,
             COUNT(r.id) as rental_count
      FROM equipment e
      LEFT JOIN rentals r ON e.id = r.equipment_id
      GROUP BY e.category, e.status
    `);
    const inventoryData = equipment.rows.map(e =>
      `${e.category} (${e.status}): ${e.count} items, Avg $${parseFloat(e.avg_rate).toFixed(2)}/day, ${e.rental_count} rentals`
    ).join('\n');

    const prompt = `Optimize equipment rental inventory based on this data:

    Current Inventory:
    ${inventoryData}

    Operator focus:
    ${String(focus).trim() || 'Balance utilization, idle inventory, acquisition needs, and revenue opportunities.'}

    Provide:
    1. Inventory optimization recommendations
    2. Overstock/understock analysis
    3. Category performance rankings
    4. Recommended acquisitions
    5. Equipment to retire/sell
    6. Utilization rate analysis
    7. Revenue optimization strategies`;

    const result = await callOpenRouter(
      'You are an AI inventory optimization specialist for equipment rental. Provide data-driven recommendations to maximize inventory utilization and revenue.',
      prompt
    );
    await persistInsight('inventory-optimizer', null, 'platform', result, req.user.id);
    res.json({ analysis: result, type: 'inventory-optimizer' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 12. AI Route Planner
router.post('/route-planner', auth, aiRateLimiter, async (req, res) => {
  try {
    const { deliveries } = req.body;
    const prompt = `Plan optimal delivery routes for equipment rentals:

    Deliveries to plan:
    ${deliveries ? deliveries.map((d, i) => `${i + 1}. ${d.equipment} → ${d.destination} (${d.priority || 'normal'} priority)`).join('\n') : 'No specific deliveries - provide general routing advice'}

    Provide:
    1. Optimized delivery sequence
    2. Estimated time for each delivery
    3. Total route time and distance
    4. Fuel cost estimate
    5. Alternative routes for traffic
    6. Loading/unloading recommendations
    7. Schedule optimization tips`;

    const result = await callOpenRouter(
      'You are an AI logistics and route planning specialist for equipment deliveries. Optimize delivery routes for efficiency and cost savings.',
      prompt
    );
    await persistInsight('route-planner', null, 'platform', result, req.user.id);
    res.json({ analysis: result, type: 'route-planner' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 13. AI Risk Assessment
router.post('/risk-assessment', auth, aiRateLimiter, async (req, res) => {
  try {
    const { equipment_name, rental_value, renter_history, project_type, duration } = req.body;
    const prompt = `Assess rental risk for this transaction:

    Equipment: ${equipment_name}
    Rental Value: $${rental_value}
    Renter History: ${renter_history || 'New customer'}
    Project Type: ${project_type}
    Duration: ${duration} days

    Assess:
    1. Overall risk score (1-100)
    2. Equipment damage risk
    3. Payment default risk
    4. Theft/loss risk
    5. Insurance recommendations
    6. Deposit recommendations
    7. Mitigation strategies
    8. Contract clauses to include`;

    const result = await callOpenRouter(
      'You are an AI risk assessment specialist for equipment rentals. Evaluate rental risks and provide mitigation strategies.',
      prompt
    );
    await persistInsight('risk-assessment', null, 'rental', result, req.user.id);
    res.json({ analysis: result, type: 'risk-assessment' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 14. AI Description Generator
router.post('/description-generator', auth, aiRateLimiter, async (req, res) => {
  try {
    const { equipment_name, category, features, condition } = req.body;
    const prompt = `Generate a compelling, professional rental listing description:

    Equipment: ${equipment_name}
    Category: ${category}
    Key Features: ${features || 'Standard features'}
    Condition: ${condition}/10

    Generate:
    1. Attention-grabbing title
    2. Detailed description (2-3 paragraphs)
    3. Key features bullet points
    4. Ideal use cases
    5. SEO-optimized keywords
    6. Professional tone that builds trust`;

    const result = await callOpenRouter(
      'You are a professional copywriter specializing in equipment rental listings. Create compelling, accurate descriptions that drive rentals.',
      prompt
    );
    await persistInsight('description-generator', null, 'equipment', result, req.user.id);
    res.json({ analysis: result, type: 'description-generator' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 15. AI Insurance Advisor
router.post('/insurance-advisor', auth, aiRateLimiter, async (req, res) => {
  try {
    const { equipment_name, equipment_value, rental_duration, usage_type } = req.body;
    const prompt = `Provide insurance advice for this equipment rental:

    Equipment: ${equipment_name}
    Equipment Value: $${equipment_value}
    Rental Duration: ${rental_duration} days
    Usage Type: ${usage_type}

    Advise on:
    1. Recommended insurance coverage types
    2. Estimated insurance costs
    3. Coverage amount recommendations
    4. Deductible suggestions
    5. Liability considerations
    6. Exclusions to be aware of
    7. Claims process guidance
    8. Cost-saving tips`;

    const result = await callOpenRouter(
      'You are an insurance advisor specializing in equipment rentals. Provide comprehensive insurance recommendations.',
      prompt
    );
    await persistInsight('insurance-advisor', null, 'rental', result, req.user.id);
    res.json({ analysis: result, type: 'insurance-advisor' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/ai-insights - list with pagination, filter by insight_type
router.get('/insights', auth, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const offset = (page - 1) * limit;
    const { insight_type } = req.query;

    let whereClause = 'WHERE user_id = $1';
    const params = [req.user.id];

    if (insight_type) {
      params.push(insight_type);
      whereClause += ` AND insight_type = $${params.length}`;
    }

    const countResult = await pool.query(
      `SELECT COUNT(*) FROM ai_insights ${whereClause}`,
      params
    );
    const total = parseInt(countResult.rows[0].count);

    params.push(limit, offset);
    const result = await pool.query(
      `SELECT * FROM ai_insights ${whereClause} ORDER BY created_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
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

// GET /api/ai-insights/:entity_type/:entity_id - history for specific entity
router.get('/insights/:entity_type/:entity_id', auth, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const offset = (page - 1) * limit;
    const { entity_type, entity_id } = req.params;

    const countResult = await pool.query(
      'SELECT COUNT(*) FROM ai_insights WHERE user_id = $1 AND entity_type = $2 AND entity_id = $3',
      [req.user.id, entity_type, entity_id]
    );
    const total = parseInt(countResult.rows[0].count);

    const result = await pool.query(
      `SELECT * FROM ai_insights WHERE user_id = $1 AND entity_type = $2 AND entity_id = $3
       ORDER BY created_at DESC LIMIT $4 OFFSET $5`,
      [req.user.id, entity_type, entity_id, limit, offset]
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

module.exports = router;
