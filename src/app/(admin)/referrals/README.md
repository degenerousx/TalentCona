# Referrals

- **Route:** `/referrals`
- **Status:** Migrated to the Next.js App Router; the sidebar route is enabled.

The page includes the overview dashboard, referral ledger, withdrawal queue, commission
settings, and referrer details. Ledger and withdrawal records remain in route-local UI
state because there is no connected persistent backend. Processing a withdrawal only
marks the demo request as processed; it does not transfer funds.
