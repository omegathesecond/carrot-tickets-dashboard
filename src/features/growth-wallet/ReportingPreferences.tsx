import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Panel } from "./WalletUI";
import type { GrowthReportingPreferences } from "@/types/growthWallet";
export function useReportingPreferences(ownerId: string) {
  return useQuery({queryKey: ["growth-wallet", ownerId, "reporting-preferences"], queryFn: () => apiClient.growthWallet.getReportingPreferences(), retry: 1, refetchInterval: 30000});
}
export function ReportingPreferences({ownerId}: {ownerId: string}) {
  const query = useReportingPreferences(ownerId);
  const cache = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [currency, setCurrency] = useState<"" | "SZL" | "ZAR">("");
  const [timeZone, setTimeZone] = useState("");
  const preferences = query.data?.preferences;
  useEffect(() => { if (preferences) { setCurrency(preferences.currency); setTimeZone(preferences.timeZone); } }, [preferences?.currency, preferences?.timeZone]);
  const save = useMutation({mutationFn: (input: GrowthReportingPreferences) => apiClient.growthWallet.saveReportingPreferences(input), onSuccess: async result => {
    cache.setQueryData(["growth-wallet", ownerId, "reporting-preferences"], result);
    setEditing(false);
    await cache.invalidateQueries({queryKey: ["growth-wallet", ownerId]});
  }});
  if (query.isPending) return <p role="status">Loading reporting preferences…</p>;
  if (query.isError) return <div role="alert" className="gw-error"><p>{query.error.message}</p><Button onClick={() => query.refetch()}>Retry reporting preferences</Button></div>;
  if (preferences && !editing) return <div className="gw-reporting-preferences"><span>Reports: {preferences.currency} · {preferences.timeZone}</span><Button variant="outline" onClick={() => setEditing(true)}>Change reporting preferences</Button></div>;
  return <Panel title="Reporting preferences" eyebrow="Saved to your account, across devices"><p className="gw-subtitle">Choose the currency and timezone for your reports. Different currencies stay separate.</p><form className="gw-reporting-preferences" onSubmit={e => {e.preventDefault(); if (currency && timeZone) save.mutate({currency, timeZone});}}>
    <label>Currency <select aria-label="Reporting currency" value={currency} onChange={e => setCurrency(e.target.value as typeof currency)} required><option value="" disabled>Choose currency</option><option value="SZL">SZL · Emalangeni</option><option value="ZAR">ZAR · Rand</option></select></label>
    <label>Timezone <select aria-label="Reporting timezone" value={timeZone} onChange={e => setTimeZone(e.target.value)} required><option value="" disabled>Choose timezone</option>{[...new Set(["UTC", "Africa/Mbabane", ...Intl.supportedValuesOf("timeZone"), ...(preferences ? [preferences.timeZone] : [])])].sort().map(zone => <option key={zone} value={zone}>{zone}</option>)}</select></label>
    <Button type="submit" disabled={!currency || !timeZone || save.isPending}>{save.isPending ? "Saving…" : "Save reporting preferences"}</Button>{preferences && <Button type="button" variant="outline" onClick={() => setEditing(false)}>Cancel</Button>}
  </form>{save.isError && <p role="alert">{save.error.message}</p>}</Panel>;
}
