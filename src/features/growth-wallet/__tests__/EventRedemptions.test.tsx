// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, expect, it, vi } from "vitest";
import { EventRedemptions } from "../EventRedemptions";
const eventRedemptions = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api", () => ({apiClient: {growthWallet: {eventRedemptions}}}));
afterEach(cleanup);
it("shows only event requests and reports the organizer-wide balance limitation", async () => {
  eventRedemptions.mockResolvedValue({timeZone: "Africa/Mbabane", availableBalance: null, requests: [], total: 0, page: 1, limit: 10, totals: []});
  render(<QueryClientProvider client={new QueryClient({defaultOptions: {queries: {retry: false}}})}><EventRedemptions eventId="event-1" /></QueryClientProvider>);
  expect(await screen.findByText("No matching redemption requests for this event.")).toBeTruthy();
  expect(screen.getByText(/cannot be attributed to an individual event/)).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Status"), {target: {value: "reserved"}});
  await waitFor(() => expect(eventRedemptions).toHaveBeenLastCalledWith("event-1", expect.objectContaining({status: "reserved"})));
});
