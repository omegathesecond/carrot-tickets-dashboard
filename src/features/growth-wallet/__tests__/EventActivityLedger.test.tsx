// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LiveActivityLedger } from "../LiveActivityLedger";
const api = vi.hoisted(() => ({adminActivity: vi.fn(), exportAdminActivity: vi.fn(), activity: vi.fn(), export: vi.fn(), getReportingPreferences: vi.fn()}));
vi.mock("@/lib/api", () => ({apiClient: {growthWallet: api}}));
afterEach(cleanup);
describe("event activity ledger", () => {
  it("loads and exports only the selected event with the active filters", async () => {
    api.adminActivity.mockResolvedValue({entries: [], total: 0, page: 1, limit: 10, timeZone: "Africa/Mbabane"});
    api.exportAdminActivity.mockResolvedValue(undefined);
    render(<QueryClientProvider client={new QueryClient({defaultOptions: {queries: {retry: false}}})}><LiveActivityLedger ownerId="admin" admin eventId="event-1" /></QueryClientProvider>);
    expect(await screen.findByText("No qualifying rewards yet.")).toBeTruthy();
    expect(api.activity).not.toHaveBeenCalled();
    expect(api.getReportingPreferences).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText("Ledger from date"), {target: {value: "2026-01-01"}});
    await waitFor(() => expect(api.adminActivity).toHaveBeenLastCalledWith("event-1", expect.objectContaining({from: "2026-01-01"})));
    fireEvent.click(screen.getByRole("button", {name: /Export CSV/}));
    await waitFor(() => expect(api.exportAdminActivity).toHaveBeenCalledWith("event-1", expect.objectContaining({from: "2026-01-01"})));
    expect(api.export).not.toHaveBeenCalled();
  });
});
it("loads and exports all-event history through the Super Admin scope", async () => {
  api.adminActivity.mockResolvedValue({entries: [], total: 0, page: 1, limit: 10, timeZone: "UTC"});
  api.exportAdminActivity.mockResolvedValue(undefined);
  api.activity.mockClear(); api.getReportingPreferences.mockClear(); api.exportAdminActivity.mockClear();
  render(<QueryClientProvider client={new QueryClient({defaultOptions: {queries: {retry: false}}})}><LiveActivityLedger ownerId="admin" admin /></QueryClientProvider>);
  expect(await screen.findByText("No qualifying rewards yet.")).toBeTruthy();
  expect(api.adminActivity).toHaveBeenLastCalledWith(undefined, expect.objectContaining({page: 1}));
  expect(api.activity).not.toHaveBeenCalled();
  expect(api.getReportingPreferences).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", {name: /Export CSV/}));
  await waitFor(() => expect(api.exportAdminActivity).toHaveBeenCalledWith(undefined, expect.objectContaining({page: 1})));
});
