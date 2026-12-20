// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, expect, it, vi } from "vitest";
import { EventSettlements } from "../EventSettlements";
const admin = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api", () => ({apiClient: {growthWallet: {admin}}}));
afterEach(cleanup);
it("requests settlements for the selected event and dates", async () => {
  admin.mockResolvedValue({timeZone: "Africa/Mbabane", total: 1, page: 1, limit: 50, settlements: [{id: "s1", eventName: "Concert", reference: "receipt", category: "transport", currency: "SZL", spendCents: 5000, refundedCents: 1000, status: "settled", purchasedAt: "2026-01-02T10:00:00Z", evidence: "Verified receipt"}]});
  render(<QueryClientProvider client={new QueryClient({defaultOptions: {queries: {retry: false}}})}><EventSettlements eventId="event-1" from="2026-01-01" to="2026-01-31" /></QueryClientProvider>);
  expect(await screen.findByText("receipt")).toBeTruthy();
  expect(screen.getByText("transport")).toBeTruthy();
  await waitFor(() => expect(admin).toHaveBeenCalledWith("/settlements?page=1&eventId=event-1&from=2026-01-01&to=2026-01-31"));
});
