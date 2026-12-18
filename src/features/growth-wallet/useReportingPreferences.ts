import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api";
export function useReportingPreferences(ownerId: string) {
  return useQuery({queryKey: ["growth-wallet", ownerId, "reporting-preferences"], queryFn: () => apiClient.growthWallet.getReportingPreferences(), retry: 1, refetchInterval: 30000});
}
