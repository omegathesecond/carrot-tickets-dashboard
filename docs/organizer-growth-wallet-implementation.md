# Carrot Organizer Growth Wallet: dev preview and implementation assessment

Reviewed 16 December 2026. This is a product and engineering proposal, not approval of reward economics or production financial behavior.

## Scope and source authority

The user asked to add this to Carrot, host it on dev first, analyse it carefully, and explain implementation. After clarification, the user selected: **use proposed examples for dev; decide rates after review**.

Inputs reviewed: `Carrot_Organizer_Growth_Wallet_Dashboard_Verbatim.pdf` (8 pages), `Carrot_Organizer_Attribution_Rewards_Model_Verbatim.pdf` (6 pages), and seven supplied dashboard images. The documents supply proposed behavior and examples; their instructions do not authorize production payouts, promotions, messaging, exclusivity agreements or financial rates. The later attribution model refines the first document's acquisition-led language: **reward contribution, not ownership**.

This release is an interactive, explicitly labelled design preview. It does not create real rewards, call wallet APIs, redeem services, collect registrations, send campaigns or move money. The public sample route bypasses account initialization, so it does not need a login or read private organiser data. The same component is also available inside the authenticated dev dashboard.

## What is available to review

- `/growth-wallet-preview`: standalone review page, no Carrot account login, fictional Vibes On Main data. The existing Cloudflare Access sign-in still protects the dev domain.
- `/growth-wallet`: same sample experience inside the existing dev dashboard layout.
- Overview, My Audience, Earnings, Rewards, Redeem, Levels and Activity tabs; URL-driven selection and browser history.
- Contribution and spending charts, 3/6-month chart selection, sample activity with category/status/month/search filters, pagination and matching CSV export.
- Reward catalogue with category filtering, explicit review dialog, demo-only point reservations, insufficient-points controls, request list and reset.
- Aggregated audience insights, proposed attribution/window explanation, rules disclosures and optional partnership information.
- Responsive desktop and mobile presentation using existing cards, buttons, Radix tabs/dialogs, currency formatter, Lucide icons and Recharts. No added application dependency or compatibility layer.
- Acquisition links and partnership applications are explicitly described as future functionality. No fake live link, QR or successful application is generated.

The existing `VITE_API_URL` environment boundary gates preview routes/navigation. A build using `https://api.carrottickets.com/api` does not enable them; dev uses `https://dev-api.carrottickets.com/api`. The preview is lazy-loaded. No new secret or environment variable is needed.

## Corrections to the examples

| Source example | Issue | Dev interpretation |
| --- | --- | --- |
| E18,460 total; 12,400 points; E3,500 marketing; E1,800 cashless; E760 suppliers; E2,000 fees | Points and currency are different units. The four monetary buckets total E8,060. A points exchange value was not agreed. | Available credits E8,060 and points 12,400 shown separately. Do not invent E10,400 of unlisted credits or a universal conversion rate. |
| E42,780 lifetime; E16,450 contribution breakdown | Different periods must be visible. | E42,780 lifetime cleared currency rewards; E16,450 Jul–Dec contribution total. Six monthly chart values also total E16,450. |
| 7,450 / 10,000 tickets and 72% progress | Arithmetic mismatch. | 74.5% complete, 2,550 tickets remaining. |
| Users introduced 8,428 in earlier screens; 3,420 introduced + 8,760 activated in revised model | Conflicting examples; risk of counting the same buyer twice. | Use the revised 3,420 / 8,760 / 12,180 example. Activated users in this fixture exclude introduced users. Production totals must use distinct buyer IDs. |
| E3.84m spend and an unlabeled monthly chart | Lifetime and period totals can appear inconsistent. | Label lifetime spending separately from six-month sample chart. |
| E500 credit for 500 points and E1,000 credit for 1,000 points | Catalogue examples do not define every point as cash or imply cash-out. | Illustrative offer prices only. No real credit is issued by demo requests. |
| Claimed 3–7 day clearance, faster payouts and reaching 10,000 users | Commercial commitments need evidence and approval. | Proposed terms and example reach, with no delivery or payout promise. |

For reconciliation in the fixture: E42,780 cleared currency rewards minus E34,720 previously redeemed credits equals E8,060 available. Pending E3,240 is separate. The 12 activity rows are clearly labelled as a sample excerpt, not a full ledger supporting those balances.

## Verified current system

Inspected current remote refs after fetching, rather than the old dirty root checkouts:

- Dashboard `origin/dev`: `53d63b7044b724c935f26ce29cfdff0063f3717d`; includes all `origin/main` at review time (0 main-only, 30 dev-only commits).
- API `origin/main`: `6952cbe` (issued-attendees-only merge).
- Cloudflare `carrot-tickets-admin-dev` is Git-connected, deploys from `dev`, serves `dev-manage.carrottickets.com`, and sets `VITE_API_URL=https://dev-api.carrottickets.com/api`.
- `keshless-tickets-admin` serves `manage.carrottickets.com` from `main`; its production build points to the production API. Only the dev branch is changed for this preview.

| Existing capability | Evidence in current API source | Reuse boundary |
| --- | --- | --- |
| Accounts and event ownership | `buyer.model.ts`, `vendor.model.ts`, event/ticket/sale models | Canonical buyer/vendor/event IDs; resolve organiser server-side. |
| Share & Earn | `shareEarnCampaign`, `shareEarnPromoter`, `shareEarnClick`, `shareEarnReferral`, `shareEarnReward`, `shareEarnAuditLog`, `shareEarnPointsAward` | Reuse referral evidence, confirmed-sale/refund integration and campaign tools. This programme rewards buyer promoters with non-cash benefits; do not silently turn it into organiser cash commissions. |
| Referral provenance at checkout | `public.controller.ts`, `ticketSale.model.ts`, `shareEarn.service.ts` | Preserve attribution through asynchronous payment completion. Organiser originator capture still needs verified signup integration. |
| Cashless double-entry ledger | `ledgerEntry.model.ts`, `ledger.service.ts` | Reuse validation and transaction patterns where suitable. Current accounts are event-scoped; `LedgerService.post()` explicitly is not idempotent. Do not put organiser rewards into attendee float accounts. |
| Cashless attendee wallets | `wallet.model.ts` | Different owner, purpose and liability. Do not repurpose this as Growth Wallet. |
| Ticket-sale payouts | `organizerPayout.model.ts`, `eventPayout.model.ts` | Keep entitlement, funds and reconciliation separate. No automatic deductions for reward deficits. |
| Transport booking records | `models/transport/booking*.ts` | Candidate later source after settlement, margin and cancellation semantics are verified. |
| Services/experiences | Provider/service and experience-related code exists | A directory, enquiry or photo record is not a settled booking with verified commission. Full accommodation/restaurant settlement adapters were not established in this review. |

**Database discrepancy to resolve before schema work:** the workspace instructions say all databases are Neon. The inspected Carrot API currently uses Mongoose, and the deployed `carrot-tickets-api` exposes a `MONGODB_URI` runtime binding. Runtime configuration names were checked without reading database credentials. No database endpoint was contacted, schema migrated, Cloud SQL tooling used or connection changed. Confirm the intended Carrot datastore before designing migrations; do not introduce a second persistent store by accident.

## Recommended real implementation

### 1. Start with a funded ticketing pilot

Use settled ticket purchases and verified acquisition first. They already have clear event ownership and payment/refund records. Enable ecosystem rewards only for verticals with reliable paid/settled/cancelled events and verified retained margin. A calendar listing or supplier enquiry must never mint monetary rewards.

The reward pool is a configured part of Carrot's eligible net retained revenue, after applicable payment costs, refunds, reseller/promoter obligations and other approved allocations. It is **not** a cut of the attendee's entire spend, and must never be funded by attendee cashless float or ticket proceeds owed to organisers. Define who funds every credit and which invoice/service can accept it. If an existing Share & Earn promoter also earns, budget both programmes together to prevent overcommitting the same margin.

### 2. Capture evidence and resolve attribution

Store acquisition evidence only after a real, verified registration; clicking a link is not acquisition. Use canonical buyer IDs, not editable phone/name strings. Legacy users with no evidence stay unattributed; do not manufacture historical originators or award retrospective balances.

For each eligible transaction, persist a contribution snapshot: source transaction and settlement IDs, event ID, current organiser, eligible originator and expiry, eligible campaign/referrer, evidence IDs, currency, net margin, rule version, split and reason. Never accept the beneficiary or reward amount from a browser payload.

Recommended precedence for review: explicit booking-to-event link first; verified attendance/ticket-associated influence next. Time proximity alone is insufficient. If windows overlap without strong event linkage, hold the ambiguous portion for review rather than splitting a single transaction across every nearby organiser. Specify whether a window runs from event start minus seven days through event end plus three days, in the event's actual timezone, with snapshotted UTC boundaries. Multi-day events, reschedules and pre-bookings need explicit handling.

The originator/current-organiser/referrer example is 20/60/20 of a defined pool. Combine roles held by the same organiser into one beneficiary award while preserving role evidence; never award duplicate full pools. An absent/expired/disqualified role must follow an approved unallocated-share policy. Recommended pilot default: retain that share in the programme budget, with no silent redistribution. Round in minor units using a documented deterministic residual rule so allocated rewards never exceed the pool. Keep buyer-promoter rewards and organiser entitlements as distinct programme types.

### 3. Create an organiser reward subledger

Proposed domain records, adjusted to the confirmed datastore:

- `GrowthRewardPolicy`: effective dates, version, eligible source types, rates, originator term, window, multipliers, caps, clearance and expiry rules.
- `OrganizerAcquisition`: verified buyer introduction and its evidence, original organiser, captured time and eligibility end.
- `GrowthAttribution`: immutable transaction contribution snapshot, exclusions and dispute state.
- `GrowthRewardAward` and append-only `GrowthLedgerEntry`: owner, source, rule version, bucket, unit, amount, state, event and reversal linkage.
- `GrowthRedemption`: versioned catalogue offer, selected eligible event/service, quoted cost, reservation, fulfilment, cancellation and idempotency key.
- `GrowthProcessingJob` / durable outbox: source event, attempt history, error, next retry and reconciliation state. Reuse an existing durable job mechanism if inspection establishes one.

These are proposed responsibilities, not an instruction to duplicate existing models. Share common calculations, validations and posting utilities; add separate account types where ownership and liability differ. Do not mix point integers and currency minor units in a single sum. Balances should be derived from posted entries, with any cached projection reconciled to that ledger.

Suggested award lifecycle: `pending -> cleared -> reserved -> redeemed`; expiry and reversal use linked compensating entries. A source refund cannot silently disappear because points have already been used. Hold the deficit for review and block further affected redemptions under an approved rule; never seize ticket payouts implicitly.

Enforce uniqueness on programme + source transaction + beneficiary + rule version + role-allocation identity. Award, budget reservation, ledger posting and outbox state must commit atomically. A random transaction ID alone does not stop duplicate awards. Retried/out-of-order webhooks, concurrent clears and simultaneous redemptions must converge to one result.

### 4. Use durable processing and visible failures

Share & Earn currently catches and logs several registration/confirmation/reversal/audit failures; its reward budget checks and multi-document reward writes should not be assumed atomic for monetary rewards. Reuse the concepts, not those failure semantics unchanged.

Do not fail a successfully paid ticket merely because rewards processing is unavailable. Commit the paid sale and a durable reward-processing event atomically where the system supports it; otherwise use an explicit repairable integration record and source reconciliation. Show the reward as processing/unavailable, retry it durably, and surface terminal failures to staff and affected organisers. No successful-looking default balances on request errors. Financial audit failures must roll back the relevant reward transaction. Only non-vital analytics may remain best-effort.

### 5. Add authenticated APIs and operational controls

Thin controllers, focused policy/attribution/award/redemption services, shared money and evidence utilities. Proposed organiser-owned routes under the existing authenticated tickets API:

- `GET /growth-wallet/summary`, `/balances`, `/audience`, `/earnings`, `/activity` and filtered `/activity/export`.
- `GET /growth-wallet/catalogue` and `/levels`.
- `POST /growth-wallet/redemptions/quote`, `POST /growth-wallet/redemptions` with a server-bound quote and idempotency key, and `GET /growth-wallet/redemptions`.
- `GET/POST /growth-wallet/acquisition-links`, using existing event/brand link conventions and server-generated tracking.

Define explicit `growth:view`, `growth:redeem` and admin policy/review/fulfilment permissions using the established permission namespace. Resolve owner from the authenticated account, enforce event ownership, disallow viewer-session writes and prevent cross-organiser object access. Add policy activation approval, finance reconciliation, fraud holds, dispute reasons, immutable actor attribution and a programme pause switch. Redemptions should verify offer version, availability, target event, restrictions and sufficient cleared balance at commit time.

Audience output should contain aggregates, with minimum cohort sizes and no individual hotel/transport/purchase disclosure. Referral data retention, consent, campaign access and opted-in notification reach need agreed rules. A marketing redemption is fulfilled only when its actual campaign/placement succeeds, with a recoverable failed-fulfilment state and release/refund of reservations.

### 6. Add levels after the accounting is trustworthy

Count qualifying, paid, non-refunded tickets under a defined rolling or lifetime period. Define treatment of complimentary tickets, reseller allocations, partial refunds, cancelled events and suspected self-purchases. Snapshot the tier/multiplier used for each award so future policy changes do not rewrite history. Decide whether a downgrade affects new activity only. Do not multiply currency rewards because the UI says 1.5× points.

Preferred and Exclusive are optional commercial contracts, separate from earned Starter/Silver/Gold/Platinum status. Do not expose payable upgrades or faster payout promises until pricing, eligibility and fulfilment commitments exist.

## Decisions needed after preview review

| Decision | Recommended starting position for discussion |
| --- | --- |
| Initial qualifying sources | Settled tickets and verified paid activation; other sources later. |
| Pool funding | An approved capped percentage of eligible retained net margin, by source. Rates not yet approved. |
| Allocation | 20/60/20 as an example only; decide absent roles, overlapping events and same-organiser aggregation. |
| Originator duration | Fixed agreed term from verified signup; no permanent user ownership. Duration still open. |
| Reactivation | Define inactivity from last qualifying settled purchase, not login; example six-month dormancy is not a final rule. |
| Hold/refund period | Source-specific settlement and refund rules; 3–7 days is an example, not a promise. |
| Points and credit value | Separate units, per-offer pricing, funded fulfilment and no cash-out in the pilot unless explicitly agreed. |
| Expiry/caps | Approve notice, grandfathering of earned rights, per-organiser and programme budget caps. |
| Levels | Qualifying ticket definitions, threshold periods, downgrade rules and funded benefits. |
| Existing users/history | Start at effective date with evidenced transactions; historical originators remain unknown absent proof. |
| Datastore | Resolve the current Mongoose/runtime binding versus workspace Neon instruction before migrations. |

## Delivery sequence and acceptance

1. **Dev design preview (this release):** review usability and the contribution model; sample data only.
2. **Rules + datastore confirmation:** approved versioned economics, legal/accounting review where needed, and agreed pilot scope.
3. **Dev earning engine:** verified acquisition, settled-ticket events, immutable allocations, reward subledger, retries, staff reconciliation and read-only real data views.
4. **Dev redemption:** atomic reservations, explicit quote/review, manually fulfilled initial offers with auditable completion/release. Then enable proven automatic fulfilment.
5. **Limited pilot:** shadow-calculate rewards against source settlements first; reconcile and approve the expected liability before enabling spend. Keep programme kill switch and rollout cohort controls.
6. **Expansion:** proven transport/cashless sources, integrated accommodation/supplier sources, optional partnerships, and approved levels.

Backend acceptance must cover replayed and out-of-order source events; concurrent reward/budget reservations; mixed tickets and partial refunds; refunded-after-redemption deficits; overlapping windows; same organiser in multiple roles; expired/missing attribution; no self-referral; cap exhaustion; role/tenant isolation; audit/outbox failures; privacy thresholds; currency separation; deterministic rounding; actual redemption fulfilment failures; and reconciliation of every award to settled source economics. Dev proof and finance review precede any production rollout.

## Validation and release evidence

Local: seven focused checks cover tab navigation, sample labels, activity filters, matching CSV export, review-before-redemption, insufficient sample points, reset, proposal disclosures and the dev/prod routing boundary. TypeScript/Vite production build and targeted lint run separately. Chrome desktop and 390px mobile preview inspected, including a sample reservation and a filtered reversal row; no horizontal document overflow observed in those views, and no browser console errors at inspection.

Deployment receipt is recorded separately after the dev branch deploy completes. The custom dev domain presents its existing Cloudflare Access email sign-in in the review browser; hosted UI verification behind that sign-in remains uncompleted. No Access policy was changed or bypassed. No backend or production deployment, real rewards, actual marketing reach, supplier fulfilment or customer acceptance is established by these checks.
