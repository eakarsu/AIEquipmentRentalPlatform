# Audit Notes — AIEquipmentRentalPlatform

Audit source: `_AUDIT/reports/batch_03.md` § 16 (substantive, 17 AI endpoints).

## Original audit recommendations

### Missing AI counterparts
- `/competitor-pricing` — real-time competitor price tracking.
- `/fleet-analytics` — utilization trends, idle time.
- `/insurance-claim-assist` — damage photos → claim recs.

### Missing non-AI features
- Payment processing.
- Renter-owner messaging.
- Calendar / availability.
- Insurance integration.
- Compliance documentation.

### Custom feature suggestions
- Agentic marketplace (search + negotiate + paperwork).
- Computer-vision damage assessment.
- Dynamic seasonal pricing.
- Peer-to-peer insurance pool.
- White-label franchise platform.
- Job-board integration.
- Maintenance marketplace.

## Implementations applied this pass

None — already 17 AI endpoints across pricing, matching, demand-forecast,
maintenance, contracts, fraud, market analysis, valuation, review-analysis,
inventory, route, risk, description, insurance, insights. Adding more AI
endpoints would yield diminishing returns.

## Prioritized backlog

1. **MECHANICAL** — Add `/api/ai/fleet-analytics` reading the `equipment` +
   `rentals` tables and returning utilization / idle-time analytics.
2. **MECHANICAL** — Add `/api/ai/insurance-claim-assist` taking a
   `damage_report_id` and returning a structured claim narrative.
3. **NEEDS-CREDS** — Payment processing (Stripe Connect) requires
   per-tenant onboarding.
4. **NEEDS-CREDS** — Real competitor-pricing scrape requires data sources
   and legal review of ToS.
5. **TOO-RISKY** — Peer-to-peer insurance is a regulated activity in most
   jurisdictions.

## Apply pass 3 (frontend)

Verified: frontend already wired. Each AI capability has a dedicated page
under `frontend/src/pages/ai/AI*.jsx` (15 pages) plus aggregate
`AICenter.jsx` and `AIInsights.jsx`, all registered as routes in `App.jsx`
(`/ai/price-optimization`, `/ai/equipment-matching`, `/ai/demand-forecast`,
`/ai/maintenance-predictor`, `/ai/contract-generator`, `/ai/chatbot`,
`/ai/fraud-detection`, `/ai/market-analysis`, `/ai/equipment-valuation`,
`/ai/review-analyzer`, `/ai/inventory-optimizer`, `/ai/route-planner`,
`/ai/risk-assessment`, `/ai/description-generator`, `/ai/insurance-advisor`,
plus `/ai-center`). All hit the existing 17 backend AI endpoints with JWT
auth from localStorage. Action: LEFT-AS-IS (no FE changes).

## Apply pass 4 (mechanical backlog)

Implemented two MECHANICAL backlog items.

Backend (`backend/routes/aiNew.js`):
- `POST /api/ai/fleet-analytics` — owner-scoped utilization / idle-time / revenue concentration analysis over a configurable window. Reads `equipment` + `rentals`, calls `callOpenRouter`, persists insight via existing `persistInsight`. Returns 503 when `OPENROUTER_API_KEY` is unset.
- `POST /api/ai/insurance-claim-assist` — accepts `damage_report_id`, joins `damage_reports` + `rentals` + `equipment`, generates a structured claim narrative (summary, policyholder statement, itemised damage, supporting documents, fault attribution, severity). Returns 503 when key unset; returns 403 unless caller is owner / renter / submitter / admin; returns a friendly 404 if the `damage_reports` table is missing.

Frontend:
- `frontend/src/pages/ai/AIFleetAnalytics.jsx` (route `/ai/fleet-analytics`).
- `frontend/src/pages/ai/AIInsuranceClaimAssist.jsx` (route `/ai/insurance-claim-assist`).
- Both registered in `App.jsx` and added as cards in `AICenter.jsx`. Use shared axios `api` (JWT bearer auto-attached) and surface 503 with a clear toast.

Smoke test: project not started this pass; backend file passes `node -c` syntax check, FE files reuse existing `AIResponseDisplay` component, axios `api` instance, and Tailwind classes already used by sibling AI pages.

## Apply pass 5 (all backlog)

Picked two more items from the audit's "Custom feature suggestions"
(agentic marketplace, dynamic seasonal pricing) — items that fit the
pass-5 envelope (additive AI-text endpoints, no creds, no heavy deps,
documented PRODUCT-DECISIONs for defaults).

Backend (`backend/routes/aiNew.js`):
- `POST /api/ai/dynamic-seasonal-pricing` — recommends seasonal price
  multipliers for an equipment item or category. Reads `equipment` and
  the past 12 months of `rentals`, buckets rentals by month, and asks
  the model for per-season multipliers, promotions, and risks.
  PRODUCT-DECISION: defaults to four meteorological NH seasons unless
  caller supplies a `seasons` array. 503 when `OPENROUTER_API_KEY`
  unset (`missing: OPENROUTER_API_KEY`).
- `POST /api/ai/agentic-marketplace-search` — agentic procurement: free
  text need + budget + window + location → ranked candidate list +
  primary pick + negotiation strategy + draft message to owner.
  PRODUCT-DECISION: defaults to 10 candidates; falls back to a simple
  category-agnostic listing when the schema-aware filter fails. 503
  when `OPENROUTER_API_KEY` unset (`missing: OPENROUTER_API_KEY`).

Frontend:
- `frontend/src/pages/ai/AIDynamicSeasonalPricing.jsx` (route
  `/ai/dynamic-seasonal-pricing`).
- `frontend/src/pages/ai/AIAgenticMarketplaceSearch.jsx` (route
  `/ai/agentic-marketplace-search`).
- Both registered in `App.jsx` and added as cards in `AICenter.jsx`
  (count 15 → 19). Use shared axios `api` (JWT auto-attached) and
  surface 503 via toast.

Smoke test (port 7803, `OPENROUTER_API_KEY=""`):
- `POST /api/auth/login demo@rental.com/password123` → HTTP 200.
- `POST /api/ai/dynamic-seasonal-pricing` → HTTP 503
  `{"missing":"OPENROUTER_API_KEY"}`.
- `POST /api/ai/agentic-marketplace-search` → HTTP 503
  `{"missing":"OPENROUTER_API_KEY"}`.

Backlog still untouched: real competitor-pricing scrape (NEEDS-CREDS +
ToS review), Stripe Connect payments (NEEDS-CREDS), peer-to-peer
insurance (TOO-RISKY — regulated activity).

