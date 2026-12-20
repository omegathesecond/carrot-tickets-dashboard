const prefix = "growth-wallet-event:";
export const growthEventSelectionKey = (adminId: string) => `${prefix}${adminId}`;
export function clearGrowthEventSelections() {
  if (typeof sessionStorage === "undefined") return;
  for (const key of Object.keys(sessionStorage)) if (key.startsWith(prefix)) sessionStorage.removeItem(key);
}
