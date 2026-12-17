import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api";
import { Button } from "@/components/ui/button";
import type { GrowthWalletData } from "@/types/growthWallet";
import { Panel } from "./WalletUI";
import { rewardAmount } from "./rewardAmount";
export function GrowthCredits({ data }: { data: GrowthWalletData }) {
  return (
    <Panel
      title="Currency credits"
      eyebrow="Restricted credits · never added to points or payouts"
    >
      <div className="gw-mini-stats">
        {data.credits.map((c) => (
          <div key={c.asset}>
            <strong>{rewardAmount(c.available, c.asset)}</strong>
            <span>Pending {rewardAmount(c.pending, c.asset)}</span>
            <span>
              Reserved {rewardAmount(c.reserved, c.asset)} · Used{" "}
              {rewardAmount(c.redeemed, c.asset)}
            </span>
            {c.debt > 0 ? (
              <span role="alert">
                Refund shortfall: {rewardAmount(c.debt, c.asset)}
              </span>
            ) : null}
          </div>
        ))}
      </div>
      <p className="gw-note">
        Credits are restricted by service and currency. Exchanges and service
        requests have explicit review screens. No cash-out or cross-currency
        conversion.
      </p>
    </Panel>
  );
}
export function GrowthAttribution({ data }: { data: GrowthWalletData }) {
  const [eventId, setEventId] = useState("");
  const [name, setName] = useState("");
  const cache = useQueryClient();
  const toggle = useMutation({
    mutationFn: (l: { id: string; active: boolean }) =>
      apiClient.growthWallet.setLinkActive(l.id, !l.active),
    onSuccess: () => cache.invalidateQueries({ queryKey: ["growth-wallet"] }),
  });
  const create = useMutation({
    mutationFn: () => apiClient.growthWallet.createLink(eventId, name),
    onSuccess: async () => {
      setName("");
      await cache.invalidateQueries({ queryKey: ["growth-wallet"] });
    },
  });
  return (
    <>
      <Panel
        title="Attribution at a glance"
        eyebrow="Reward contribution, not ownership"
      >
        <div className="gw-mini-stats">
          <div>
            <strong>{data.introducedUsers.toLocaleString()}</strong>
            <span>Verified introductions</span>
          </div>
          <div>
            <strong>{data.audience.usersInfluenced.toLocaleString()}</strong>
            <span>Distinct buyers influenced across reward sources</span>
          </div>
        </div>
        <p className="gw-subtitle">
          Current split: originator {data.policy.terms.originatorBps / 100}%, current event {data.policy.terms.eventBps / 100}%, current referrer {data.policy.terms.referrerBps / 100}%. Missing originator/referrer shares go to the event only when it
          qualifies. Matching roles are combined into one organiser award.
        </p>
        <p className="gw-note">
          Originator term {data.policy.terms.originDays} days; latest accepted
          referral {data.policy.terms.referralDays} days. Event influence:{" "}
          {data.policy.terms.beforeEventDays} days before through{" "}
          {data.policy.terms.afterEventDays} days after. Service details require
          at least {data.audience.cohortMinimum} buyers; individual buyer
          purchases are never shown.
        </p>
        <div className="gw-mini-stats">
          {data.audience.roleTransactions.map((r) => (
            <div key={r.role}>
              <strong>{r.count}</strong>
              <span>{r.role} contributions</span>
            </div>
          ))}
        </div>
      </Panel>
      <Panel title="Your organiser invitation links">
        <p className="gw-subtitle">
          Choose an owned event. Buyers accept the invitation and sign in or
          complete verified registration. Existing users can activate rewards;
          their originator is never overwritten.
        </p>
        <form
          className="gw-ledger-tools"
          onSubmit={(e) => {
            e.preventDefault();
            create.mutate();
          }}
        >
          <label>
            Event
            <select
              aria-label="Invitation event"
              required
              value={eventId}
              onChange={(e) => setEventId(e.target.value)}
            >
              <option value="">Choose your event</option>
              {data.events.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Link name
            <input
              aria-label="Invitation link name"
              required
              minLength={2}
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <Button disabled={create.isPending || data.policy.paused}>
            Create invitation link
          </Button>
        </form>
        {create.isError ? <p role="alert">{create.error.message}</p> : null}
        {toggle.isError ? <p role="alert">{toggle.error.message}</p> : null}
        <ul className="gw-requests">
          {data.links.map((l) => (
            <li key={l.id}>
              <div>
                <b>{l.name}</b>
                <a href={l.url} target="_blank" rel="noreferrer">
                  {l.url}
                </a>
                <small>{l.active ? "Active" : "Disabled"}</small>
              </div>
              <Button
                variant="outline"
                disabled={toggle.isPending}
                onClick={() => toggle.mutate(l)}
              >
                {l.active ? "Disable link" : "Enable link"}
              </Button>
            </li>
          ))}
        </ul>
      </Panel>
    </>
  );
}
export function GrowthPartnerships({ data }: { data: GrowthWalletData }) {
  const [kind, setKind] = useState<"preferred" | "exclusive">("preferred");
  const [note, setNote] = useState("");
  const cache = useQueryClient();
  const apply = useMutation({
    mutationFn: () => apiClient.growthWallet.applyPartnership(kind, note),
    onSuccess: () => cache.invalidateQueries({ queryKey: ["growth-wallet"] }),
  });
  return (
    <Panel title="Benefits and partnerships">
      <div className="gw-table-scroll">
        <table>
          <thead>
            <tr>
              <th>Level</th>
              <th>Paid tickets</th>
              <th>Points multiplier</th>
              <th>One-time marketing credit</th>
              <th>Dev cashless credit discount</th>
            </tr>
          </thead>
          <tbody>
            {data.level.tiers.map((t) => (
              <tr key={t.name}>
                <td>{t.name}</td>
                <td>{t.tickets.toLocaleString()}</td>
                <td>{t.multiplierBps / 10000}×</td>
                <td>
                  {t.marketingCreditCents / 100} in the qualifying event
                  currency
                </td>
                <td>{t.cashlessDiscountBps / 100}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="gw-note">
        Multipliers are snapshotted when each ticket award is created. Refunds
        can lower the current level and reverse affected milestone credit.
        Preferred ({data.policy.terms.preferredMultiplierBps / 10000}×) and Exclusive ({data.policy.terms.exclusiveMultiplierBps / 10000}×) require a separate staff
        review. These approvals create no commercial contract and do not
        change ticket payout timing.
      </p>
      <form
        className="gw-ledger-tools"
        onSubmit={(e) => {
          e.preventDefault();
          apply.mutate();
        }}
      >
        <select
          aria-label="Partnership type"
          value={kind}
          onChange={(e) => setKind(e.target.value as "preferred" | "exclusive")}
        >
          <option value="preferred">Preferred</option>
          <option value="exclusive">Exclusive</option>
        </select>
        <input
          aria-label="Partnership application note"
          required
          minLength={10}
          maxLength={500}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Describe your partnership request…"
        />
        <Button disabled={apply.isPending || data.policy.paused}>
          Submit for staff review
        </Button>
      </form>
      {apply.isError ? <p role="alert">{apply.error.message}</p> : null}
      <ul>
        {data.partnerships.map((p) => (
          <li key={p._id}>
            {p.kind}: {p.status}
          </li>
        ))}
      </ul>
    </Panel>
  );
}
