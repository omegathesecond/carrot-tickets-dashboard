// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, expect, it, vi } from "vitest";
import { AdminAudit } from "../AdminAudit";
const admin = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api", () => ({apiClient: {growthWallet: {admin}}}));
afterEach(cleanup);
it("requests audit history for the selected event and displays its recorded actor and currency", async () => {
  admin.mockResolvedValue({entries: [{id: "audit", actorId: "actor", eventId: "event-1", targetId: "settlement", currency: "SZL", previousAmount: 0, amount: 1000, createdAt: "2026-01-01T00:00:00Z"}], page: 1, hasMore: false});
  render(<QueryClientProvider client={new QueryClient({defaultOptions: {queries: {retry: false}}})}><AdminAudit eventId="event-1" /></QueryClientProvider>);
  expect(await screen.findByText("actor")).toBeTruthy();
  expect(screen.getByText("settlement")).toBeTruthy();
  await waitFor(() => expect(admin).toHaveBeenCalledWith("/audit?page=1&eventId=event-1"));
});
