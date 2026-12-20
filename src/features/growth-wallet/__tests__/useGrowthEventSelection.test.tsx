// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { useGrowthEventSelection } from "../useGrowthEventSelection";
const event = { _id: "event-1", name: "Concert", vendorId: { _id: "vendor-1", businessName: "Organizer" }, eventDate: "2026-01-01", venue: "Hall", status: "completed", currency: "SZL" };
afterEach(() => { cleanup(); sessionStorage.clear(); });
describe("useGrowthEventSelection", () => {
  it("persists for the same administrator and resets to all events", () => {
    const first = renderHook(() => useGrowthEventSelection("admin-1"));
    expect(first.result.current[0]).toBeNull();
    act(() => first.result.current[1](event));
    first.unmount();
    const restored = renderHook(() => useGrowthEventSelection("admin-1"));
    expect(restored.result.current[0]).toEqual(event);
    const switched = renderHook(({id}) => useGrowthEventSelection(id), {initialProps: {id: "admin-1"}});
    switched.rerender({id: "admin-2"});
    expect(switched.result.current[0]).toBeNull();
    act(() => restored.result.current[1](null));
    expect(sessionStorage.getItem("growth-wallet-event:admin-1")).toBeNull();
  });
});
