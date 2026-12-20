// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, expect, it, vi } from "vitest";
import { EventEarnings } from "../EventEarnings";
const adminEarnings = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api", () => ({apiClient: {growthWallet: {adminEarnings}}}));
vi.mock("../EventSettlements", () => ({EventSettlements: () => <p>Settlements</p>}));
vi.mock("../LiveActivityLedger", () => ({LiveActivityLedger: ({dateRange}: {dateRange: {from: string; to: string}}) => <p>Ledger dates: {dateRange.from} to {dateRange.to}</p>}));
vi.mock("../WalletCharts", () => ({TrendChart: () => <div>Event earnings chart</div>}));
afterEach(cleanup);
it("applies the same event dates to the summary and ledger without inventing a balance", async () => {
  adminEarnings.mockResolvedValue({timeZone: "Africa/Mbabane", balances: null, totals: [{asset: "points", gross: 20, net: 15, pending: 5, reversed: 5, thisMonth: 15}], sources: [{asset: "points", category: "ticket", net: 15}], months: [{month: "2026-12", asset: "points", net: 15}]});
  render(<QueryClientProvider client={new QueryClient({defaultOptions: {queries: {retry: false}}})}><EventEarnings adminId="admin" eventId="event-1" /></QueryClientProvider>);
  expect(await screen.findByText(/cannot be attributed to an individual event/)).toBeTruthy();
  fireEvent.change(screen.getByLabelText("From"), {target: {value: "2026-01-01"}});
  await waitFor(() => expect(adminEarnings).toHaveBeenLastCalledWith("event-1", {from: "2026-01-01", to: undefined}));
  expect(screen.getByText("Ledger dates: 2026-01-01 to")).toBeTruthy();
});
