// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LiveActivityLedger } from "../LiveActivityLedger";
const api = vi.hoisted(() => ({eventActivity: vi.fn(), exportEventActivity: vi.fn(), activity: vi.fn(), export: vi.fn(), getReportingPreferences: vi.fn()}));
vi.mock("@/lib/api", () => ({apiClient: {growthWallet: api}}));
afterEach(cleanup);
describe("event activity ledger", () => {
  it("loads and exports only the selected event with the active filters", async () => {
    api.eventActivity.mockResolvedValue({entries: [], total: 0, page: 1, limit: 10, timeZone: "Africa/Mbabane"});
    api.exportEventActivity.mockResolvedValue(undefined);
    render(<QueryClientProvider client={new QueryClient({defaultOptions: {queries: {retry: false}}})}><LiveActivityLedger ownerId="admin" eventId="event-1" /></QueryClientProvider>);
    expect(await screen.findByText("No qualifying rewards yet.")).toBeTruthy();
    expect(api.activity).not.toHaveBeenCalled();
    expect(api.getReportingPreferences).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText("Ledger from date"), {target: {value: "2026-01-01"}});
    await waitFor(() => expect(api.eventActivity).toHaveBeenLastCalledWith("event-1", expect.objectContaining({from: "2026-01-01"})));
    fireEvent.click(screen.getByRole("button", {name: /Export CSV/}));
    await waitFor(() => expect(api.exportEventActivity).toHaveBeenCalledWith("event-1", expect.objectContaining({from: "2026-01-01"})));
    expect(api.export).not.toHaveBeenCalled();
  });
});
