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

// Routes
app.use('/api/auth', authLimiter, require('./routes/auth'));
app.use('/api/equipment', require('./routes/equipmentNearby')); // mount /nearby before /api/equipment to avoid :id capture
app.use('/api/equipment', require('./routes/equipment'));
app.use('/api/rentals', require('./routes/rentals'));
app.use('/api/reviews', require('./routes/reviews'));
app.use('/api/ai', require('./routes/ai'));
app.use('/api/ai', require('./routes/aiNew'));
app.use('/api', require('./routes/batch03Gaps'));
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
app.use('/api/governed-rentals', require('./routes/governedRentals'));
app.use('/api/feature-pack', require('./routes/featurePack').default);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});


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
