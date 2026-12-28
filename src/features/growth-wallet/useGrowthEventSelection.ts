import { useState } from "react";
import { growthEventSelectionKey } from "@/lib/growthEventSelection";
import type { GrowthSearchEvent } from "@/types/growthWallet";

function readSelection(key: string): GrowthSearchEvent | null {
  const stored = sessionStorage.getItem(key);
  if (!stored) return null;
  try {
    const event: unknown = JSON.parse(stored);
    if (event && typeof event === "object" && "_id" in event && typeof event._id === "string" && "name" in event && typeof event.name === "string") return event as GrowthSearchEvent;
  } catch { /* Discard an invalid local selection; no server data is substituted. */ }
  sessionStorage.removeItem(key);
  return null;
}

/** Selection is local to this tab and scoped to the signed-in administrator. */
export function useGrowthEventSelection(adminId: string) {
  const key = growthEventSelectionKey(adminId);
  const [state, setState] = useState(() => ({ key, selected: readSelection(key) }));
  const selected = state.key === key ? state.selected : readSelection(key);
  function select(event: GrowthSearchEvent | null) {
    if (event) sessionStorage.setItem(key, JSON.stringify(event));
    else sessionStorage.removeItem(key);
    setState({ key, selected: event });
  }
  return [selected, select] as const;
}
