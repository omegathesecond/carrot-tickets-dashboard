import type { GrowthAsset } from "@/types/growthWallet";
import { formatMoney } from "@/lib/currency";
export function rewardAmount(amount: number, asset: GrowthAsset) {
  if (asset === "points") return `${amount.toLocaleString("en-US")} pts`;
  const [bucket, currency] = asset.split(":");
  if (currency !== "SZL" && currency !== "ZAR")
    throw new Error("Unknown reward currency");
  return `${formatMoney(amount / 100, currency, { decimals: 2 })} ${bucket}`;
}
