// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GrowthEventSelector } from "../GrowthEventSelector";

afterEach(cleanup);
const searchEvents = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api", () => ({ apiClient: { growthWallet: { searchEvents } } }));
const event = { _id: "123", eventId: "EV-1", name: "Summer Show", vendorId: { _id: "v1", businessName: "Example Organizer" }, eventDate: "2026-07-01T12:00:00Z", venue: "Main Hall", status: "completed", currency: "SZL", posterUrl: "https://example.com/poster.jpg" };
function renderSelector(selected: typeof event | null = null) {
  const onSelect = vi.fn();
  render(<QueryClientProvider client={new QueryClient({defaultOptions: {queries: {retry: false}}})}><GrowthEventSelector selected={selected} onSelect={onSelect} /></QueryClientProvider>);
  return onSelect;
}
describe("GrowthEventSelector", () => {
  it("searches the admin endpoint and selects an event without changing it", async () => {
    searchEvents.mockResolvedValue({events: [event], page: 1, hasMore: false});
    const onSelect = renderSelector();
    expect(screen.getByText("All Events")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", {name: "Choose event"}));
    fireEvent.change(screen.getByLabelText("Search events"), {target: {value: "EV-1"}});
    await waitFor(() => expect(searchEvents).toHaveBeenCalledWith("EV-1", 1));
    expect(await screen.findByText("Example Organizer · EV-1")).toBeTruthy();
    expect(screen.getByText("completed · SZL")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", {name: /Summer Show/}));
    expect(onSelect).toHaveBeenCalledWith(event);
  });
  it("resets the selection and reports search failures", async () => {
    searchEvents.mockRejectedValue(new Error("Unavailable"));
    const onSelect = renderSelector(event);
    fireEvent.click(screen.getByRole("button", {name: "Choose event"}));
    expect((await screen.findByRole("alert")).textContent).toContain("Unavailable");
    fireEvent.click(screen.getByRole("button", {name: "Reset to All Events"}));
    expect(onSelect).toHaveBeenCalledWith(null);
  });
});
