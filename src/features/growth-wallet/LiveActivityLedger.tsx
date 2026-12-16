import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Search,
} from "lucide-react";
import { apiClient } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Panel } from "./WalletUI";
import { rewardAmount } from "./rewardAmount";
import type { GrowthKind, GrowthAsset } from "@/types/growthWallet";

const growthKinds: Record<GrowthKind, string> = {
  award: "Awarded",
  clear: "Cleared",
  reversal: "Reversed",
  reserve: "Reserved",
  release: "Released",
  fulfil: "Redeemed",
};
export function LiveActivityLedger({ ownerId }: { ownerId: string }) {
  const [page, setPage] = useState(1);
  const [asset, setAsset] = useState<GrowthAsset | "">("");
  const [kind, setKind] = useState<GrowthKind | "">("");
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [exportError, setExportError] = useState("");
  const [exporting, setExporting] = useState(false);
  const params = {
    page,
    asset: asset || undefined,
    limit: 10,
    kind: kind || undefined,
    search,
    from: from || undefined,
    to: to || undefined,
  };
  const invalidDates = Boolean(from && to && from > to);
  const query = useQuery({
    queryKey: ["growth-wallet", ownerId, "activity", params],
    queryFn: () => apiClient.growthWallet.activity(params),
    enabled: !invalidDates,
    refetchInterval: 30000,
  });
  async function download() {
    setExportError("");
    setExporting(true);
    try {
      await apiClient.growthWallet.export(params);
    } catch (e) {
      setExportError(e instanceof Error ? e.message : "Ledger export failed");
    } finally {
      setExporting(false);
    }
  }
  return (
    <Panel
      title="Rewards ledger"
      eyebrow="Persisted journal · dates and filters use UTC"
      action={
        <Button
          variant="outline"
          disabled={exporting || invalidDates}
          onClick={download}
        >
          <Download size={14} />
          {exporting ? "Exporting…" : "Export CSV"}
        </Button>
      }
    >
      <div className="gw-chips" aria-label="Filter journal entries">
        {[["", "All"], ...Object.entries(growthKinds)].map(([value, label]) => (
          <button
            key={value}
            aria-pressed={kind === value}
            onClick={() => {
              setKind(value as GrowthKind | "");
              setPage(1);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <label>
        Reward asset{" "}
        <select
          aria-label="Ledger reward asset"
          value={asset}
          onChange={(e) => {
            setAsset(e.target.value as GrowthAsset | "");
            setPage(1);
          }}
        >
          <option value="">All assets</option>
          <option value="points">Carrot Points</option>
          {(
            ["marketing", "cashless", "supplier", "ticket-fee"] as const
          ).flatMap((b) =>
            (["SZL", "ZAR"] as const).map((c) => (
              <option key={`${b}:${c}`} value={`${b}:${c}`}>
                {b} · {c}
              </option>
            )),
          )}
        </select>
      </label>
      <div className="gw-ledger-tools">
        <label className="gw-search">
          <Search size={15} />
          <input
            aria-label="Search rewards ledger"
            placeholder="Search event, sale or note…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <label>
          From{" "}
          <input
            aria-label="Ledger from date"
            type="date"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <label>
          To{" "}
          <input
            aria-label="Ledger to date"
            type="date"
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setPage(1);
            }}
          />
        </label>
      </div>
      {invalidDates ? (
        <p role="alert">The start date must be on or before the end date.</p>
      ) : query.isError ? (
        <div role="alert" className="gw-error">
          <p>{query.error.message}</p>
          <Button variant="outline" onClick={() => query.refetch()}>
            Retry ledger
          </Button>
        </div>
      ) : query.isPending ? (
        <p role="status">Loading rewards ledger…</p>
      ) : (
        <>
          <div className="gw-table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Date UTC</th>
                  <th>Activity</th>
                  <th>Movement</th>
                  <th>Reward amount</th>
                  <th>Account changes</th>
                </tr>
              </thead>
              <tbody>
                {query.data.entries.map((e) => (
                  <tr key={e.id}>
                    <td>
                      {new Date(e.createdAt).toLocaleString("en-GB", {
                        timeZone: "UTC",
                      })}
                      <small>{e.id}</small>
                    </td>
                    <td>
                      <div className="gw-cell-activity">
                        <Check size={15} />
                        <div>
                          <b>{e.eventName}</b>
                          <p>{e.note}</p>
                          <small>
                            {e.saleRef} {e.roles?.join(", ")}
                          </small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span
                        className={`gw-status ${e.kind === "reversal" ? "gw-reversed" : e.kind === "reserve" || e.kind === "award" ? "gw-pending" : "gw-cleared"}`}
                      >
                        {growthKinds[e.kind]}
                      </span>
                    </td>
                    <td
                      className={
                        e.kind === "reversal" ? "gw-negative" : "gw-positive"
                      }
                    >
                      {e.kind === "reversal" ? "−" : ""}
                      {rewardAmount(e.amount, e.asset)}
                    </td>
                    <td>
                      {e.postings
                        .filter((p) => p.account !== "programme")
                        .map((p) => (
                          <small key={p.account}>
                            {p.account}: {p.delta > 0 ? "+" : ""}
                            {p.delta < 0 ? "−" : ""}
                            {rewardAmount(Math.abs(p.delta), e.asset)}
                          </small>
                        ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {query.data.total === 0 && (
            <div className="gw-empty">
              <h3>No reward entries yet</h3>
              <p>
                Qualifying paid tickets created after the pilot starts will
                appear here. Try another filter if entries already exist.
              </p>
            </div>
          )}
          <div className="gw-pagination">
            <span>
              {query.data.total} entries · page {page} of{" "}
              {Math.max(1, Math.ceil(query.data.total / 10))}
            </span>
            <div>
              <Button
                variant="outline"
                size="icon"
                aria-label="Previous ledger page"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
              >
                <ChevronLeft size={15} />
              </Button>
              <Button
                variant="outline"
                size="icon"
                aria-label="Next ledger page"
                disabled={page * 10 >= query.data.total}
                onClick={() => setPage(page + 1)}
              >
                <ChevronRight size={15} />
              </Button>
            </div>
          </div>
        </>
      )}
      {exportError && <p role="alert">{exportError}</p>}
      <p className="gw-note">
        Clearing and redemption move points between accounts; they are not
        additional earnings. Every entry is append-only.
      </p>
    </Panel>
  );
}
