# Governed rental lifecycle

`/api/governed-rentals` creates idempotent quotes in integer cents, locks overlapping equipment intervals, enforces a state machine from request through inspection/closure, and records append-only custody evidence. Identity verification, maintenance clearance, a signed contract, and optimistic version checks gate reservation/dispatch. Provider adapter outcomes are durable and idempotent; payment credentials and card data are never accepted here.

Fleet/IoT, payment/accounting, identity, e-signature, maps/logistics, and maintenance integrations still require real provider credentials, contracts, webhook signature verification, reconciliation jobs, and operational testing. No provider call or equipment safety certification is claimed.

Use `scripts/bootstrap.sh`, explicit `scripts/migrate.sh`, and non-mutating `start.sh`. Demo seed is separately guarded.
