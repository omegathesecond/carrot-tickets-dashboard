// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { apiClient } from "@/lib/api";
import { LiveAudience } from "../LiveAudience";
import type { GrowthAudienceReport, GrowthWalletData } from "@/types/growthWallet";
vi.mock("@/lib/api", () => ({apiClient: {growthWallet: {audience: vi.fn(), adminAudience: vi.fn(), getReportingPreferences: vi.fn(), saveReportingPreferences: vi.fn()}}}));
vi.mock("../GrowthBenefits", () => ({GrowthAttribution: () => <div>Existing audience links</div>}));
vi.mock("../WalletCharts", () => ({Breakdown: ({ data }: {data: {name: string; value: number}[]}) => <div>Spending chart{data.map(row => <span key={row.name}>{row.name}: {row.value}</span>)}</div>, TrendChart: () => <div>Trend chart</div>}));
afterEach(cleanup);
beforeEach(() => vi.mocked(apiClient.growthWallet.getReportingPreferences).mockResolvedValue({preferences: {currency: "SZL", timeZone: "Africa/Mbabane"}}));
const report: GrowthAudienceReport = {currency: "SZL",timeZone: "Africa/Mbabane", asOf: "2026-12-18T12:00:00Z", activeSince: "2026-11-18T12:00:00Z", activeAudience: 2, introducedUsers: 5, newThisMonth: 3, newLastMonth: 2, cohortMinimum: 5, spendDetailVisible: true, rewardAssets: [{asset: "points", amount: 90}], spending: [{month: "2026-12", currency: "SZL", category: "ticketing", cents: 7500, count: 1}, {month: "2026-12", currency: "SZL", category: "accommodation", cents: 15000, count: 1}, {month: "2026-12", currency: "ZAR", category: "ticketing", cents: 20000, count: 2}]};
function open() { render(<QueryClientProvider client={new QueryClient({defaultOptions: {queries: {retry: false}}})}><LiveAudience ownerId="owner" data={{} as GrowthWalletData} /></QueryClientProvider>); }
it("shows real audience metrics and changes currency without mixing totals", async () => {
  vi.mocked(apiClient.growthWallet.audience).mockResolvedValue(report);
  open();
  await screen.findByRole("heading", {name: "Key Takeaways"});
  expect(screen.getByText(/2 active people \(40.0%\)/)).toBeTruthy();
  expect(screen.getByText(/Accommodation accounts for the largest share: 66.7%/)).toBeTruthy();
  const activity = screen.getByText("Tickets Purchased").parentElement!;
  expect(activity.textContent).toContain("3");
  fireEvent.change(screen.getByLabelText("Audience report currency"), {target: {value: "ZAR"}});
  expect(activity.textContent).toContain("3");
  expect(screen.getByText(/Ticketing accounts for the largest share: 100.0%/)).toBeTruthy();
  expect(screen.queryByText("Existing audience links")).toBeNull();
  fireEvent.click(screen.getByRole("button", {name: "View Audience Insights"}));
  expect(screen.getByText("Existing audience links")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", {name: "Back to My Audience"}));
  expect(screen.getByRole("heading", {name: "My Carrot Audience"})).toBeTruthy();
});
it("hides spending for a small cohort and surfaces report outages", async () => {
  vi.mocked(apiClient.growthWallet.audience).mockResolvedValue({...report, introducedUsers: 1, spending: null, spendDetailVisible: false});
  open();
  await screen.findByText(/Spending details become available/);
  expect(screen.queryByText("Spending chart")).toBeNull();
  cleanup();
  vi.mocked(apiClient.growthWallet.audience).mockRejectedValue(new Error("Audience reporting unavailable"));
  open();
  await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("Audience reporting unavailable"), {timeout: 4000});
  expect(screen.queryByText("Total Carrot Spend")).toBeNull();
});

it("defaults to the saved ZAR account currency and timezone across devices", async () => {
  vi.mocked(apiClient.growthWallet.getReportingPreferences).mockResolvedValue({preferences: {currency: "ZAR", timeZone: "America/New_York"}});
  vi.mocked(apiClient.growthWallet.audience).mockResolvedValue({...report, currency: "ZAR", timeZone: "America/New_York"});
  open();
  await screen.findByRole("heading", {name: "Key Takeaways"});
  expect((screen.getByLabelText("Audience report currency") as HTMLSelectElement).value).toBe("ZAR");
  expect(apiClient.growthWallet.audience).toHaveBeenCalledWith();
  expect(screen.getAllByText(/America\/New_York/).length).toBeGreaterThan(0);
});
it("surfaces unavailable defaults instead of inventing account settings", async () => {
  vi.mocked(apiClient.growthWallet.getReportingPreferences).mockResolvedValue({preferences: null});
  vi.mocked(apiClient.growthWallet.audience).mockClear();
  open();
  await screen.findByText(/Reporting defaults are unavailable/);
  expect(screen.queryByRole("button", {name: "Save reporting preferences"})).toBeNull();
  expect(apiClient.growthWallet.audience).not.toHaveBeenCalled();
  expect(screen.queryByText("Total Carrot Spend")).toBeNull();
});

it("keeps every spending category visible when there is no spend", async () => {
  vi.mocked(apiClient.growthWallet.audience).mockResolvedValue({...report, spending: []});
  open();
  await screen.findByRole("heading", {name: "Key Takeaways"});
  for (const name of ["Ticketing", "Accommodation", "Transport", "Experiences", "Restaurants", "Services", "Other"]) {
    expect(screen.getByText(`${name}: 0`)).toBeTruthy();
  }
  expect(screen.queryByText(/accounts for the largest share/)).toBeNull();
  expect(screen.getByText(/No completed audience spending in SZL yet/)).toBeTruthy();
});

it("shows the complete zero-audience report even when spend details are private", async () => {
  vi.mocked(apiClient.growthWallet.audience).mockResolvedValue({...report, introducedUsers: 0, activeAudience: 0, newThisMonth: 0, newLastMonth: 0, rewardAssets: [], spending: null, spendDetailVisible: false});
  open();
  await screen.findByRole("heading", {name: "Audience Spending Breakdown"});
  expect(screen.getByRole("heading", {name: "Audience Spend Trend"})).toBeTruthy();
  expect(screen.getByText("Tickets Purchased")).toBeTruthy();
  expect(screen.getByText("0% vs last month")).toBeTruthy();
  expect(screen.getByText(/Audience insights will appear when people join/)).toBeTruthy();
  for (const name of ["Ticketing", "Accommodation", "Transport", "Experiences", "Restaurants", "Services", "Other"]) expect(screen.getByText(`${name}: 0`)).toBeTruthy();
});

it("loads only the selected event audience and does not expose organizer-wide attribution", async () => {
  vi.mocked(apiClient.growthWallet.adminAudience).mockResolvedValue({...report, uniqueAudience: 5, unidentifiedSpending: [], attribution: {roles: [{role: "originator", count: 2}], links: [{id: "l1", name: "Summer link", active: true, eventId: "event-1", introduced: null, touches: null}], page: 1, hasMore: false}});
  vi.mocked(apiClient.growthWallet.audience).mockClear();
  vi.mocked(apiClient.growthWallet.getReportingPreferences).mockClear();
  render(<QueryClientProvider client={new QueryClient({defaultOptions: {queries: {retry: false}}})}><LiveAudience ownerId="admin" admin eventId="event-1" /></QueryClientProvider>);
  await screen.findByRole("heading", {name: "Key Takeaways"});
  expect(apiClient.growthWallet.adminAudience).toHaveBeenCalledWith("event-1", 1, {from: "", to: "", currency: undefined});
  expect(apiClient.growthWallet.audience).not.toHaveBeenCalled();
  expect(apiClient.growthWallet.getReportingPreferences).not.toHaveBeenCalled();
  expect(screen.queryByRole("button", {name: "View Audience Insights"})).toBeNull();
  expect(screen.getByText("Summer link")).toBeTruthy();
  expect(screen.getAllByText("Private cohort").length).toBeGreaterThan(0);
  expect(screen.getByText(/originator: 2 reward contributions/)).toBeTruthy();
});
it("shows deduplicated All Events audience separately from introductions", async () => {
  vi.mocked(apiClient.growthWallet.adminAudience).mockResolvedValue({...report, uniqueAudience: 8, unidentifiedSpending: [], introducedUsers: 5, activeAudience: 2, attribution: {roles: [], links: [], page: 1, hasMore: false}});
  render(<QueryClientProvider client={new QueryClient({defaultOptions: {queries: {retry: false}}})}><LiveAudience ownerId="admin" admin /></QueryClientProvider>);
  await screen.findByText("Combined Audience");
  expect(screen.getByText(/2 active people \(25.0%\)/)).toBeTruthy();
  expect(screen.getByText(/Guest purchases are reported separately/)).toBeTruthy();
  expect(apiClient.growthWallet.adminAudience).toHaveBeenLastCalledWith(undefined, 1, {from: "", to: "", currency: undefined});
});
it("keeps unidentified guest spending separate and masks small cohorts", async () => {
  vi.mocked(apiClient.growthWallet.adminAudience).mockResolvedValue({...report, uniqueAudience: 5, unidentifiedSpending: null, attribution: {roles: [], links: [], page: 1, hasMore: false}});
  render(<QueryClientProvider client={new QueryClient({defaultOptions: {queries: {retry: false}}})}><LiveAudience ownerId="admin" admin /></QueryClientProvider>);
  expect(await screen.findByText("Guest spending is hidden for small cohorts.")).toBeTruthy();
});

it("shows the distinct selected-event audience separately from introductions", async () => {
  vi.mocked(apiClient.growthWallet.adminAudience).mockResolvedValue({...report, uniqueAudience: 8, unidentifiedSpending: [], introducedUsers: 5, activeAudience: 2, attribution: {roles: [], links: [], page: 1, hasMore: false}});
  render(<QueryClientProvider client={new QueryClient({defaultOptions: {queries: {retry: false}}})}><LiveAudience ownerId="admin" admin eventId="event-1" /></QueryClientProvider>);
  expect(await screen.findByText("Combined Audience")).toBeTruthy();
  expect(screen.getByText(/2 active people \(25.0%\)/)).toBeTruthy();
  expect(apiClient.growthWallet.adminAudience).toHaveBeenLastCalledWith("event-1", 1, {from: "", to: "", currency: undefined});
});

it("applies selected event date and currency to the report", async () => {
  vi.mocked(apiClient.growthWallet.adminAudience).mockResolvedValue({...report, uniqueAudience: 5, unidentifiedSpending: [], attribution: {roles: [], links: [], page: 1, hasMore: false}});
  render(<QueryClientProvider client={new QueryClient({defaultOptions: {queries: {retry: false}}})}><LiveAudience ownerId="admin" admin eventId="event-1" /></QueryClientProvider>);
  await screen.findByRole("heading", {name: "Key Takeaways"});
  fireEvent.change(screen.getByLabelText("From"), {target: {value: "2026-12-01"}});
  fireEvent.change(screen.getByLabelText("To"), {target: {value: "2026-12-05"}});
  await waitFor(() => expect(apiClient.growthWallet.adminAudience).toHaveBeenLastCalledWith("event-1", 1, {from: "2026-12-01", to: "2026-12-05", currency: undefined}));
  fireEvent.change(screen.getByLabelText("Audience report currency"), {target: {value: "ZAR"}});
  await waitFor(() => expect(apiClient.growthWallet.adminAudience).toHaveBeenLastCalledWith("event-1", 1, {from: "2026-12-01", to: "2026-12-05", currency: "ZAR"}));
});

it("exports selected-event totals with the applied currency and dates", async () => {
  vi.mocked(apiClient.growthWallet.adminAudience).mockResolvedValue({...report, uniqueAudience: 5, unidentifiedSpending: [], attribution: {roles: [], links: [], page: 1, hasMore: false}});
  const blobs: BlobPart[][] = [];
  const OriginalBlob = globalThis.Blob;
  vi.stubGlobal("Blob", class extends OriginalBlob { constructor(parts: BlobPart[], options?: BlobPropertyBag) { super(parts, options); blobs.push(parts); } });
  vi.stubGlobal("URL", Object.assign(URL, {createObjectURL: vi.fn(() => "blob:test"), revokeObjectURL: vi.fn()}));
  const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  render(<QueryClientProvider client={new QueryClient({defaultOptions: {queries: {retry: false}}})}><LiveAudience ownerId="admin" admin eventId="event-1" eventName="Summer" organizerName="Owner" /></QueryClientProvider>);
  await screen.findByRole("heading", {name: "Key Takeaways"});
  fireEvent.change(screen.getByLabelText("From"), {target: {value: "2026-12-01"}});
  fireEvent.change(screen.getByLabelText("Audience report currency"), {target: {value: "ZAR"}});
  await waitFor(() => expect(screen.getByRole("button", {name: "Export CSV"})).not.toHaveProperty("disabled", true));
  fireEvent.click(screen.getByRole("button", {name: "Export CSV"}));
  await waitFor(() => expect(click).toHaveBeenCalled());
  const csv = String(blobs[0][0]);
  expect(csv).toContain('"Event","Summer"');
  expect(csv).toContain('"Organizer","Owner"');
  expect(csv).toContain('"From","2026-12-01"');
  expect(csv).toContain('"Audience spending","200","ZAR"');
  click.mockRestore(); vi.unstubAllGlobals();
});

for (const eventId of ["event-1", undefined]) {
  it(`keeps currency filtering available for a private cohort in ${eventId ?? "All Events"}`, async () => {
    vi.mocked(apiClient.growthWallet.adminAudience).mockImplementation(async (_event, _page, filters) => ({
      ...report, currency: filters?.currency === "ZAR" ? "ZAR" : "SZL", uniqueAudience: 2, introducedUsers: 2,
      activeAudience: filters?.currency === "ZAR" ? 1 : 2,
      rewardAssets: [{asset: "points", amount: filters?.currency === "ZAR" ? 30 : 90}],
      spending: null, spendDetailVisible: false, unidentifiedSpending: null,
      attribution: {roles: [], links: [], page: 1, hasMore: false},
    }));
    render(<QueryClientProvider client={new QueryClient({defaultOptions: {queries: {retry: false}}})}><LiveAudience ownerId="admin" admin eventId={eventId} /></QueryClientProvider>);
    await screen.findByText(/Spending details become available/);
    fireEvent.change(screen.getByLabelText("Audience report currency"), {target: {value: "ZAR"}});
    await waitFor(() => expect(apiClient.growthWallet.adminAudience).toHaveBeenLastCalledWith(eventId, 1, {from: "", to: "", currency: "ZAR"}));
    await waitFor(() => expect(screen.getByText("Active Users").parentElement?.textContent).toContain("1"));
    expect(screen.getByText("Rewards Generated").parentElement?.textContent).toContain("30");
    expect(screen.queryByText("Spending chart")).toBeNull();
    expect(screen.getAllByText("Private cohort").length).toBeGreaterThan(0);
  });
}
