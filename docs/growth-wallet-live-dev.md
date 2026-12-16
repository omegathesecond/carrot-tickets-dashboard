# Growth Wallet live dev dashboard

The authenticated `/growth-wallet` page now reads the dev API and persistent ledger. The separate `/growth-wallet-preview` route is the original labelled sample design.

Dev was first aligned with the exact current production source (dashboard `93e0d32`, API `6952cbe`) and deployed before the wallet changes were reapplied. The feature diff excludes the previous unrelated dev changes. Dev credentials and data stay separate from production.

Active dev rule: 10 points per qualifying paid ticket created after the persisted pilot activation time, with a 60-second test hold. These are test economics, not production rates. Free tickets and reseller allocations are excluded; partial refunds and cancelled events append reversals.

The seven tabs display real ticket-point balances, aggregated audience activity, earnings, ledger movements, persisted redemption requests and ticket-level progress. Currency credits, acquisition pools and tier multipliers are explicitly inactive. No network failure substitutes sample data.

Use Sync ticket rewards for an immediate reconciliation. The dev scheduler also runs every minute, including when no browser is open. Processing failures and refund shortfalls remain visible and block new redemptions.

A reward request requires review, a published/ongoing event owned by the organiser and enough cleared points. Confirmation reserves points in the backend. Reloading retains the request. Cancellation releases the points. A platform administrator must confirm fulfilment with a completion reference; no service or campaign is automatically dispatched by the pilot.

Detailed backend operations and test-data safeguards: `carrot-tickets-api/docs/growth-wallet-dev.md` on the dev branch. Synthetic fixture credentials are stored only in a private local receipt, never in the repository or frontend bundle.

## v2 dev programme

The existing sidebar and seven tabs are retained. Invitations and attribution are on My Audience; separate currency credits are on Overview/Rewards; source allocations are on Earnings; points exchanges and restricted credit requests are on Redeem; earned multipliers, milestone credits and partnership applications are on Levels. Activity supports asset filters and matching CSV. The normal error channel reports failed source, credit and referral requests.

Platform administrators additionally have a dev staff review panel for evidenced synthetic settlements, refunds, programme pause, service fulfilment and partnership decisions. These are dev records; the UI does not claim that an external provider, campaign or cash transfer completed.

Current proposed rules and explicit datastore migration: API `docs/growth-wallet-v2-dev.md`. These supersede the earlier ticket-only scope above. Production remains disabled.
