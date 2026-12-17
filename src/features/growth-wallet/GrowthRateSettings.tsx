import {useState} from "react";
import {useMutation, useQueryClient} from "@tanstack/react-query";
import {apiClient} from "@/lib/api";
import {Button} from "@/components/ui/button";
import type {GrowthRates} from "@/types/growthWallet";
export interface RateVersion { key: string; startsAt: string; pointsPerTicket: number; holdSeconds: number; rates: GrowthRates; reason: string; createdBy?: string; }
export interface ProgrammeControl {active: boolean; actorId?: string; reason: string; effectiveAt: string;}
const fields: Array<[keyof Omit<GrowthRates, "levels" | "manualSettlementsEnabled">, string, number]> = [
  ["poolBps", "Retained margin used for rewards (%)",100], ["poolCapCents", "Maximum shared credit per transaction (currency units)",100],
  ["originatorBps", "Originator share (%)",100], ["eventBps", "Current event share (%)",100], ["referrerBps", "Current referrer share (%)",100],
  ["acquisitionPoints", "First paid customer bonus (points)",1], ["activationPoints", "Activation / reactivation bonus (points)",1], ["repeatEventPoints", "Repeat event bonus (points)",1],
  ["originDays", "Originator duration (days)",1], ["referralDays", "Referral duration (days)",1], ["beforeEventDays", "Influence before event (days)",1], ["afterEventDays", "Influence after event (days)",1], ["dormancyDays", "Dormant customer threshold (days)",1],
  ["preferredMultiplierBps", "Preferred multiplier",10000], ["exclusiveMultiplierBps", "Exclusive multiplier",10000],
  ["exchangePoints", "Credit exchange cost (points)",1], ["exchangeCreditCents", "Credit exchange value (currency units)",100], ["creditRequestCents", "Service credit request value (currency units)",100],
  ["homepagePoints", "Homepage request (points)",1], ["pushPoints", "Notification request (points)",1], ["cashlessPoints", "Cashless request (points)",1], ["featuredPoints", "Featured request (points)",1], ["supplierPoints", "Supplier request (points)",1],
];
export function GrowthRateSettings({policy, active, history, controls}: {policy: RateVersion; active: boolean; history: RateVersion[]; controls: ProgrammeControl[]}) {
  const cache = useQueryClient();
  const [rates, setRates] = useState(() => structuredClone(policy.rates));
  const [points, setPoints] = useState(policy.pointsPerTicket);
  const [holdHours, setHoldHours] = useState(policy.holdSeconds / 3600);
  const [reason, setReason] = useState("");
  const [controlReason, setControlReason] = useState("");
  const change = useMutation({mutationFn: (input: {path: string; body: unknown}) => apiClient.growthWallet.admin(input.path, input.body), onSuccess: () => cache.invalidateQueries({queryKey: ["growth-wallet"]})});
  const numeric = (label: string, value: number, update: (v: number) => void, step: number | "any" = 1) => <label key={label}>{label}<input aria-label={label} type="number" required min="0" step={step} value={value} onChange={e => update(Number(e.target.value))}/></label>;
  return <section className="gw-admin-settings" aria-label="Growth Wallet administration">
    <h3>Programme: {active ? "Active" : "Deactivated"}</h3>
    <p>Deactivation stops new rewards, exchanges and service fulfilment. Balances and history remain available. Refund reversals, clearing of existing rewards and cancellation of requests continue. Sales during deactivation never earn rewards later.</p>
    <form className="gw-ledger-tools" onSubmit={e => {e.preventDefault(); change.mutate({path: "/activation", body: {active: !active, reason: controlReason}});}}>
      <label>Reason for changing programme status<input aria-label="Programme status reason" required minLength={10} maxLength={500} value={controlReason} onChange={e => setControlReason(e.target.value)}/></label>
      <Button disabled={change.isPending}>{active ? "Deactivate Growth Wallet" : "Activate Growth Wallet"}</Button>
    </form>
    {change.isError && <p role="alert">{change.error.message}</p>}
    {change.isSuccess && <p role="status">Programme settings saved.</p>}
    <details><summary>Reward rates and levels</summary>
      <p>Current version: {policy.key}. Changes take effect when published and apply to new transactions. Previous earnings, refunds and reserved requests keep their original rates. Percentages must total 100%. Credits remain restricted and cannot be withdrawn.</p>
      <form onSubmit={e => {e.preventDefault(); change.mutate({path: "/rates", body: {expectedKey: policy.key, reason, pointsPerTicket: points, holdSeconds: Math.round(holdHours * 3600), rates}});}}>
        <div className="gw-ledger-tools">
          {numeric("Points per paid ticket", points, setPoints)}
          {numeric("Clearing hold (hours)", holdHours, setHoldHours, "any")}
          {fields.map(([key,label,scale]) => numeric(label, rates[key] / scale, v => setRates({...rates, [key]: Math.round(v * scale)}), 1/scale))}
          <label><input aria-label="Allow verified manual service settlements" type="checkbox" checked={rates.manualSettlementsEnabled} onChange={e => setRates({...rates, manualSettlementsEnabled: e.target.checked})}/>Allow verified manual service settlements</label>
        </div>
        {rates.levels.map((tier,i) => <fieldset key={tier.name}><legend>{tier.name}</legend><div className="gw-ledger-tools">
          {numeric(`${tier.name} ticket threshold`,tier.tickets,v => setRates({...rates, levels: rates.levels.map((t,n) => n === i ? {...t,tickets:v}: t)}))}
          {numeric(`${tier.name} points multiplier`,tier.multiplierBps/10000,v => setRates({...rates, levels: rates.levels.map((t,n) => n === i ? {...t,multiplierBps:Math.round(v*10000)}: t)}),0.0001)}
          {numeric(`${tier.name} milestone credit (currency units)`,tier.marketingCreditCents/100,v => setRates({...rates, levels: rates.levels.map((t,n) => n === i ? {...t,marketingCreditCents:Math.round(v*100)}: t)}),0.01)}
          {numeric(`${tier.name} cashless discount (%)`,tier.cashlessDiscountBps/100,v => setRates({...rates, levels: rates.levels.map((t,n) => n === i ? {...t,cashlessDiscountBps:Math.round(v*100)}: t)}),0.01)}
        </div></fieldset>)}
        <label>Reason for publishing these rates<input aria-label="Rate change reason" required minLength={10} maxLength={500} value={reason} onChange={e => setReason(e.target.value)}/></label>
        <Button disabled={change.isPending}>Publish rates for future transactions</Button>
      </form>
    </details>
    <details><summary>Rate and activation history</summary>
      <ul>{history.map(v => <li key={v.key}>{new Date(v.startsAt).toLocaleString()} · {v.pointsPerTicket} points/ticket · {v.holdSeconds/3600} hour hold · {v.reason} · {v.createdBy || "Initial programme setup"}</li>)}</ul>
      <ul>{controls.map((v,i) => <li key={i}>{new Date(v.effectiveAt).toLocaleString()} · {v.active ? "Activated" : "Deactivated"} · {v.reason} · {v.actorId || "Initial programme setup"}</li>)}</ul>
    </details>
  </section>;
}
