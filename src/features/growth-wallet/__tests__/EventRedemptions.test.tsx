// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, expect, it, vi } from "vitest";
import { EventRedemptions } from "../EventRedemptions";
const adminRedemptions = vi.hoisted(() => vi.fn());
const fulfil = vi.hoisted(() => vi.fn());
const searchEvents = vi.hoisted(() => vi.fn());
const adminEarnings = vi.hoisted(() => vi.fn().mockResolvedValue({balances: []}));
vi.mock("@/lib/api", () => ({apiClient: {growthWallet: {adminRedemptions, fulfil, searchEvents, adminEarnings}}}));
afterEach(cleanup);
it("shows event requests and the selected organizer’s overall balances", async () => {
  adminEarnings.mockResolvedValue({balances: [{asset: "points", available: 42, reserved: 13, debt: 0}]});
  adminRedemptions.mockResolvedValue({timeZone: "Africa/Mbabane", availableBalance: null, requests: [], total: 0, page: 1, limit: 10, totals: []});
  render(<QueryClientProvider client={new QueryClient({defaultOptions: {queries: {retry: false}}})}><EventRedemptions eventId="event-1" eventOrganizer={{id: "v1", name: "Organizer One"}} /></QueryClientProvider>);
  expect(await screen.findByText("No matching redemption requests.")).toBeTruthy();
  expect(await screen.findByText(/available 42 pts · reserved 13 pts/)).toBeTruthy();
  expect(screen.getByText("Overall balances for Organizer One")).toBeTruthy();
  expect(screen.getByText(/not amounts attributable to this event/)).toBeTruthy();
  expect(adminEarnings).toHaveBeenCalledWith(undefined, {organizerId: "v1"});
  fireEvent.change(screen.getByLabelText("Status"), {target: {value: "reserved"}});
  await waitFor(() => expect(adminRedemptions).toHaveBeenLastCalledWith("event-1", expect.objectContaining({status: "reserved"})));
});

it("fulfils only after an explicit reference and confirmation", async () => {
  adminRedemptions.mockResolvedValue({timeZone: "UTC", availableBalance: null, requests: [{id: "r1", organizer: {id: "v1", name: "Organizer"}, offerName: "Feature", asset: "points", amount: 10, status: "reserved", createdAt: "2026-01-01T00:00:00Z"}], total: 1, page: 1, limit: 10, totals: []});
  fulfil.mockResolvedValue({});
  render(<QueryClientProvider client={new QueryClient({defaultOptions: {queries: {retry: false}}})}><EventRedemptions eventId="event-1" /></QueryClientProvider>);
  expect(await screen.findByText("Feature")).toBeTruthy();
  expect(fulfil).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("Review fulfilment"));
  fireEvent.change(screen.getByLabelText("Fulfilment reference"), {target: {value: "fulfilled-reference"}});
  fireEvent.click(screen.getByRole("button", {name: "Confirm fulfilment"}));
  await waitFor(() => expect(fulfil).toHaveBeenCalledWith("v1", "r1", "fulfilled-reference"));
});

it("filters All Events redemption requests by organizer", async () => {
  adminRedemptions.mockResolvedValue({timeZone: "UTC", availableBalance: null, requests: [], total: 0, page: 1, limit: 10, totals: []});
  adminEarnings.mockImplementation(async (_event, params) => ({balances: [{asset: "points", available: params.organizerId ? 7 : 99, reserved: 0, debt: 0}]}));
  searchEvents.mockResolvedValue({events: [{_id: "e1", vendorId: {_id: "v1", businessName: "Organizer One"}}], page: 1, hasMore: false});
  render(<QueryClientProvider client={new QueryClient({defaultOptions: {queries: {retry: false}}})}><EventRedemptions /></QueryClientProvider>);
  expect(await screen.findByText(/available 99/)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", {name: "Filter by organizer"}));
  fireEvent.click(await screen.findByRole("button", {name: "Organizer One"}));
  await waitFor(() => expect(adminRedemptions).toHaveBeenLastCalledWith(undefined, expect.objectContaining({organizerId: "v1"})));
  expect(await screen.findByText(/available 7/)).toBeTruthy();
  expect(screen.queryByText(/available 99/)).toBeNull();
  expect(screen.getByText("Overall balances for Organizer One")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", {name: "All organizers"}));
  expect(await screen.findByText(/available 99/)).toBeTruthy();
});
