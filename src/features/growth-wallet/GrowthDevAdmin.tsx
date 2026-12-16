import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api";
import { Button } from "@/components/ui/button";
import type { GrowthWalletData, GrowthAsset } from "@/types/growthWallet";
import { Panel } from "./WalletUI";
import { rewardAmount } from "./rewardAmount";
type AdminData = {
  events: Array<{
    id: string;
    name: string;
    currency: "SZL" | "ZAR";
    vendorId: string;
  }>;
  requests: Array<{
    _id: string;
    vendorId: string;
    offerName: string;
    eventName: string;
    asset: GrowthAsset;
    amount: number;
  }>;
  settlements: Array<{
    _id: string;
    reference: string;
    spendCents: number;
    refundedCents: number;
    currency: "SZL" | "ZAR";
  }>;
  partnerships: Array<{
    _id: string;
    vendorId: string;
    kind: string;
    status: string;
  }>;
};
export function GrowthDevAdmin({ data }: { data: GrowthWalletData }) {
  const cache = useQueryClient();
  const [open, setOpen] = useState(false);
  const [eventId, setEventId] = useState("");
  const [buyerId, setBuyerId] = useState("");
  const [reference, setReference] = useState("");
  const [category, setCategory] = useState("accommodation");
  const [spend, setSpend] = useState("2000");
  const [margin, setMargin] = useState("400");
  const [evidence, setEvidence] = useState("");
  const [completion, setCompletion] = useState("");
  const query = useQuery({
    queryKey: ["growth-wallet", "admin"],
    queryFn: () => apiClient.growthWallet.admin<AdminData>(),
    enabled: open,
  });
  const action = useMutation({
    mutationFn: (input: { path: string; body: unknown }) =>
      apiClient.growthWallet.admin(input.path, input.body),
    onSuccess: () => cache.invalidateQueries({ queryKey: ["growth-wallet"] }),
  });
  const fulfil = useMutation({
    mutationFn: (r: AdminData["requests"][number]) =>
      apiClient.growthWallet.fulfil(r.vendorId, r._id, completion),
    onSuccess: () => cache.invalidateQueries({ queryKey: ["growth-wallet"] }),
  });
  function submit() {
    const event = query.data?.events.find((e) => e.id === eventId);
    if (!event) throw new Error("Choose your test event");
    action.mutate({
      path: "/settlements",
      body: {
        reference,
        eventId,
        buyerId,
        category,
        currency: event.currency,
        spendCents: Math.round(Number(spend) * 100),
        marginCents: Math.round(Number(margin) * 100),
        purchasedAt: new Date().toISOString(),
        evidence,
      },
    });
  }
  return (
    <Panel
      title="Dev staff review"
      action={
        <Button variant="outline" onClick={() => setOpen((v) => !v)}>
          {open ? "Hide dev controls" : "Open dev controls"}
        </Button>
      }
    >
      {open ? (
        <>
          <p className="gw-note">
            Platform administrators only. Record a verified dev settlement or
            test fulfilment; this does not contact a supplier or collect money.
          </p>
          {query.isError ? <p role="alert">{query.error.message}</p> : null}
          {action.isError ? <p role="alert">{action.error.message}</p> : null}
          {fulfil.isError ? <p role="alert">{fulfil.error.message}</p> : null}
          <Button
            onClick={() =>
              action.mutate({
                path: "/pause",
                body: { paused: !data.policy.paused },
              })
            }
            disabled={action.isPending}
          >
            {data.policy.paused ? "Resume dev rewards" : "Pause dev rewards"}
          </Button>
          <form
            className="gw-ledger-tools"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <label>
              Event
              <select
                aria-label="Settlement event"
                required
                value={eventId}
                onChange={(e) => setEventId(e.target.value)}
              >
                <option value="">Choose a dev event</option>
                {query.data?.events.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name} · {e.currency}
                  </option>
                ))}
              </select>
            </label>
            <input
              aria-label="Verified buyer ID"
              placeholder="Verified buyer ID"
              required
              pattern="[a-fA-F0-9]{24}"
              value={buyerId}
              onChange={(e) => setBuyerId(e.target.value)}
            />
            <input
              aria-label="Settlement reference"
              required
              minLength={8}
              placeholder="Unique test reference"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
            />
            <select
              aria-label="Settlement category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {[
                "accommodation",
                "transport",
                "experience",
                "restaurant",
                "supplier",
              ].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <label>
              Paid amount
              <input
                aria-label="Settlement paid amount"
                required
                type="number"
                min="0.01"
                step="0.01"
                value={spend}
                onChange={(e) => setSpend(e.target.value)}
              />
            </label>
            <label>
              Retained test margin
              <input
                aria-label="Settlement retained margin"
                required
                type="number"
                min="0"
                step="0.01"
                value={margin}
                onChange={(e) => setMargin(e.target.value)}
              />
            </label>
            <input
              aria-label="Settlement evidence"
              required
              minLength={10}
              placeholder="Evidence / test proof reference"
              value={evidence}
              onChange={(e) => setEvidence(e.target.value)}
            />
            <Button disabled={action.isPending}>Record dev settlement</Button>
          </form>
          <h3>Dev settlement refunds</h3>
          <ul className="gw-requests">
            {query.data?.settlements.map((s) => (
              <li key={s._id}>
                <span>
                  {s.reference} · {s.currency}{" "}
                  {(s.spendCents - s.refundedCents) / 100} remaining
                </span>
                <Button
                  variant="outline"
                  disabled={
                    action.isPending || s.refundedCents === s.spendCents
                  }
                  onClick={() =>
                    action.mutate({
                      path: `/settlements/${s._id}/refund`,
                      body: { refundedCents: s.spendCents },
                    })
                  }
                >
                  Record full dev refund
                </Button>
              </li>
            ))}
          </ul>
          <h3>Pending service requests</h3>
          <input
            aria-label="Fulfilment evidence reference"
            placeholder="Evidence reference (at least 10 characters)"
            minLength={10}
            value={completion}
            onChange={(e) => setCompletion(e.target.value)}
          />
          <ul className="gw-requests">
            {query.data?.requests.map((r) => (
              <li key={r._id}>
                <div>
                  <b>{r.offerName}</b>
                  <small>
                    {r.eventName} · {rewardAmount(r.amount, r.asset)}
                  </small>
                </div>
                <Button
                  disabled={fulfil.isPending || completion.trim().length < 10}
                  onClick={() => fulfil.mutate(r)}
                >
                  Record dev fulfilment
                </Button>
              </li>
            ))}
          </ul>
          <h3>Partnership applications</h3>
          <ul className="gw-requests">
            {query.data?.partnerships.map((p) => (
              <li key={p._id}>
                <span>
                  {p.vendorId} · {p.kind} · {p.status}
                </span>
                {p.status === "submitted" ? (
                  <>
                    <Button
                      disabled={action.isPending}
                      onClick={() =>
                        action.mutate({
                          path: `/partnerships/${p._id}/review`,
                          body: { status: "approved" },
                        })
                      }
                    >
                      Approve dev test
                    </Button>
                    <Button
                      variant="outline"
                      disabled={action.isPending}
                      onClick={() =>
                        action.mutate({
                          path: `/partnerships/${p._id}/review`,
                          body: { status: "declined" },
                        })
                      }
                    >
                      Decline
                    </Button>
                  </>
                ) : null}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </Panel>
  );
}
