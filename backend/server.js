const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
require('dotenv').config({ path: '../.env' });
const pool = require('./db');
const { generalLimiter, authLimiter } = require('./middleware/rateLimiter');
const { startPricingCron } = require('./services/pricingCron');

const app = express();
const PORT = process.env.BACKEND_PORT || 3001;

// Security headers
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: false,
}));

// CORS - configurable via env (ALLOWED_ORIGINS comma-separated, fallback FRONTEND_URL, then localhost)
const allowedOrigins = (
  process.env.ALLOWED_ORIGINS ||
  process.env.FRONTEND_URL ||
  'http://localhost:3000,http://localhost:5173'
).split(',').map(o => o.trim()).filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
}));

app.use(express.json({ limit: '10mb' }));

// Apply general rate limiter to all /api/* routes.
app.use('/api/', generalLimiter);

// Create ai_insights table if it doesn't exist (with JSONB result column)
pool.query(`
  CREATE TABLE IF NOT EXISTS ai_insights (
    id SERIAL PRIMARY KEY,
    insight_type VARCHAR(100) NOT NULL,
    entity_id VARCHAR(100),
    entity_type VARCHAR(100),
    result_text TEXT NOT NULL,
    result_json JSONB,
    model_used VARCHAR(200) DEFAULT 'anthropic/claude-3-5-sonnet-20241022',
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT NOW()
  )
`).then(async () => {
  try {
    await pool.query(`ALTER TABLE ai_insights ADD COLUMN IF NOT EXISTS result_json JSONB`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_ai_insights_user ON ai_insights(user_id)`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_ai_insights_type ON ai_insights(insight_type)`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_ai_insights_created ON ai_insights(created_at DESC)`);
  } catch (e) { /* ignore */ }
}).catch(err => console.error('Failed to create ai_insights table:', err.message));

// Routes
app.use('/api/auth', authLimiter, require('./routes/auth'));
app.use('/api/equipment', require('./routes/equipmentNearby')); // mount /nearby before /api/equipment to avoid :id capture
app.use('/api/equipment', require('./routes/equipment'));
app.use('/api/rentals', require('./routes/rentals'));
app.use('/api/reviews', require('./routes/reviews'));
app.use('/api/ai', require('./routes/ai'));
app.use('/api/ai', require('./routes/aiNew'));
app.use('/api/bids', require('./routes/bids'));
app.use('/api/damage-reports', require('./routes/damageReports'));
app.use('/api/identity', require('./routes/identity'));
app.use('/api/agentic-marketplace', require('./routes/agenticMarketplace'));
app.use('/api/damage-assessment', require('./routes/damageAssessment'));
app.use('/api/seasonal-pricing', require('./routes/seasonalPricing'));
app.use('/api/p2p-insurance', require('./routes/p2pInsurance'));
app.use('/api/white-label', require('./routes/whiteLabel'));
app.use('/api/job-board-integration', require('./routes/jobBoardIntegration'));
app.use('/api/maintenance-marketplace', require('./routes/maintenanceMarketplace'));
app.use('/api/return-inspection', require('./routes/returnInspection'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});


// === Batch 03 Gaps & Frontend Mounts ===
try {
  const _batch03 = require('./routes/batch03Gaps');
  if (typeof authenticateToken === 'function') app.use('/api', authenticateToken, _batch03);
  else app.use('/api', _batch03);
} catch (_e) { /* batch03 gap routes optional */ }

// === Custom Views (Rental Views) - mounted BEFORE 404 handler ===
try {
  app.use('/api/custom-views', require('./routes/customViews'));
} catch (_e) { console.error('[customViews] mount failed:', _e.message); }

// 404 fallback for unmatched /api routes (after all real routes)
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found', path: req.path }));

app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
  // Background AI pricing autotune.
  startPricingCron();
});
