// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { apiClient } from "@/lib/api";
import { LiveGrowthWallet } from "../LiveGrowthWallet";
import type { GrowthWalletData } from "@/types/growthWallet";
vi.mock("@/lib/api", () => ({
  apiClient: {
    growthWallet: {
      getReportingPreferences: vi.fn(),
      saveReportingPreferences: vi.fn(),
      dashboard: vi.fn(),
      activity: vi.fn(),
      reserve: vi.fn(),
      cancel: vi.fn(),
      sync: vi.fn(),
      export: vi.fn(),
      admin: vi.fn(),
    },
  },
}));
vi.mock("recharts", () => {
  const box = ({ children }: { children?: React.ReactNode }) => (
    <div>{children}</div>
  );
  return Object.fromEntries(
    [
      "ResponsiveContainer",
      "AreaChart",
      "Area",
      "BarChart",
      "ComposedChart",
      "Line",
      "Bar",
      "CartesianGrid",
      "XAxis",
      "YAxis",
      "Tooltip",
      "PieChart",
      "Pie",
      "Cell",
    ].map((name) => [name, box]),
  );
});
const snapshot: GrowthWalletData = {
  reportingTimeZone: "Africa/Mbabane",
  policy: {
    key: "dev-paid-tickets-v1",
    startsAt: "2026-12-16T00:00:00Z",
    pointsPerTicket: 10,
    holdSeconds: 60,
    environment: "dev",
    currencyCreditsEnabled: false,
    acquisitionEnabled: false,
    tierMultipliersEnabled: true,
    paused: false,
    active: true,
    ticketStartsAt: "2026-12-16T00:00:00Z",
    terms: {
      originatorBps:2000,eventBps:6000,referrerBps:2000,preferredMultiplierBps:17500,exclusiveMultiplierBps:20000,
      exchangePoints:500,exchangeCreditCents:5000,creditRequestCents:1000,homepagePoints:1000,pushPoints:2500,cashlessPoints:500,featuredPoints:750,supplierPoints:1000,manualSettlementsEnabled:true,
      levels: [{name:"Starter",tickets:0,multiplierBps:10000,marketingCreditCents:0,cashlessDiscountBps:0}],
      originDays: 180,
      referralDays: 28,
      beforeEventDays: 7,
      afterEventDays: 3,
      poolBps: 2000,
      poolCapCents: 10000,
      acquisitionPoints: 50,
      activationPoints: 25,
      dormancyDays: 180,
      repeatEventPoints: 250,
    },
  },
  balance: { pending: 200, available: 1000, reserved: 0, redeemed: 0, debt: 0 },
  stats: {
    grossPoints: 1300,
    netPoints: 1200,
    reversedPoints: 100,
    qualifyingTickets: 120,
    qualifyingSales: 4,
    registeredCustomers: 2,
    guestSales: 1,
    lastProcessedAt: "2026-12-16T10:00:00Z",
  },
  months: [{ month: "2026-12", points: 1200, tickets: 120 }],
  spendByCurrency: [{ currency: "SZL", cents: 500000 }],
  nextClearAt: null,
  catalogue: [
    {
      id: "homepage",
      name: "Homepage feature request",
      category: "Promotion",
      amount: 1000,
      asset: "points",
      delivery: "review",
      description: "Manual staff fulfilment.",
    },
  ],
  events: [{ id: "event-1", name: "Dev Test Concert", currency: "SZL" }],
  credits: (
    [
      "marketing:SZL",
      "marketing:ZAR",
      "cashless:SZL",
      "cashless:ZAR",
      "supplier:SZL",
      "supplier:ZAR",
      "ticket-fee:SZL",
      "ticket-fee:ZAR",
    ] as const
  ).map((asset) => ({
    asset,
    available: 0,
    pending: 0,
    reserved: 0,
    redeemed: 0,
    debt: 0,
  })),
  hasDebt: false,
  contributionSources: [],
  links: [],
  introducedUsers: 0,
  audience: {
    usersInfluenced: 0,
    roleTransactions: [],
    cohortMinimum: 5,
    spendDetailVisible: false,
  },
  partnerships: [],
  level: {
    tickets: 120,
    current: "Starter",
    multiplierBps: 10000,
    earnedMultiplierBps: 10000,
    next: "Silver",
    nextTickets: 1000,
    progress: 12,
    benefits: {
      name: "Starter",
      tickets: 0,
      multiplierBps: 10000,
      marketingCreditCents: 0,
      cashlessDiscountBps: 0,
    },
    tiers: [
      {
        name: "Starter",
        tickets: 0,
        multiplierBps: 10000,
        marketingCreditCents: 0,
        cashlessDiscountBps: 0,
      },
    ],
  },
  redemptions: [],
  redemptionCount: 0,
  processing: { failedSales: 0, hasMoreToSync: false, issues: [] },
};
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(apiClient.growthWallet.getReportingPreferences).mockResolvedValue({preferences: {currency: "SZL", timeZone: "Africa/Mbabane"}});

  vi.mocked(apiClient.growthWallet.dashboard).mockResolvedValue(
    structuredClone(snapshot),
  );
  vi.mocked(apiClient.growthWallet.activity).mockResolvedValue({
    timeZone: "Africa/Mbabane",
    entries: [],
    total: 0,
    page: 1,
    limit: 10,
  });
});
afterEach(cleanup);
function open(tab?: string, isAdmin = false) {
  const cache = new QueryClient({
    defaultOptions: {
      queries: { retry: false, retryDelay: 0 },
      mutations: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={cache}>
      <MemoryRouter initialEntries={[tab ? `/growth-wallet?tab=${tab}` : "/growth-wallet"]}>
        <LiveGrowthWallet ownerId="owner-1" ownerName="Dev Test Organiser" isAdmin={isAdmin}/>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
it("loads persisted dev points without importing the sample balance", async () => {
  open();
  expect(await screen.findByText("1,000 pts")).toBeTruthy();
  expect(screen.queryByText("E8,060")).toBeNull();
  expect(screen.queryByText("Vibes On Main")).toBeNull();
});
it("surfaces API failure instead of rendering sample data", async () => {
  vi.mocked(apiClient.growthWallet.dashboard).mockRejectedValue(
    new Error("Database unavailable"),
  );
  open();
  expect(await screen.findByRole("alert")).toBeTruthy();
  expect(screen.getByText("Database unavailable")).toBeTruthy();
  expect(screen.queryByText("1,000 pts")).toBeNull();
  expect(
    screen.getByRole("button", { name: "Retry Growth Wallet" }),
  ).toBeTruthy();
});
it("requires review and an owned event; reuses the request key after a failed submission", async () => {
  open("redeem");
  fireEvent.click(await screen.findByRole("button", { name: /Review reward/ }));
  expect(apiClient.growthWallet.reserve).not.toHaveBeenCalled();
  const dialog = screen.getByRole("dialog");
  const confirm = within(dialog).getByRole("button", {
    name: /Confirm reward request/,
  });
  expect(confirm.hasAttribute("disabled")).toBe(true);
  fireEvent.change(
    within(dialog).getByRole("combobox", { name: "Reward event" }),
    { target: { value: "event-1" } },
  );
  vi.mocked(apiClient.growthWallet.reserve).mockRejectedValueOnce(
    new Error("Network failure"),
  );
  fireEvent.click(confirm);
  expect(await within(dialog).findByRole("alert")).toBeTruthy();
  const first = vi.mocked(apiClient.growthWallet.reserve).mock.calls[0]![0];
  expect(first).toMatchObject({
    eventId: "event-1",
    offerId: "homepage",
    amount: 1000,
    asset: "points",
  });
  vi.mocked(apiClient.growthWallet.reserve).mockResolvedValueOnce({});
  fireEvent.click(confirm);
  await waitFor(() =>
    expect(apiClient.growthWallet.reserve).toHaveBeenCalledTimes(2),
  );
  expect(
    vi.mocked(apiClient.growthWallet.reserve).mock.calls[1]![0].requestKey,
  ).toBe(first.requestKey);
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});
it("blocks spending when source processing has failed and shows the repair state", async () => {
  const data = structuredClone(snapshot);
  data.processing = {
    failedSales: 1,
    hasMoreToSync: true,
    issues: [
      {
        saleId: "sale-1",
        message: "Ticket fulfilment incomplete",
        attempts: 2,
      },
    ],
  };
  vi.mocked(apiClient.growthWallet.dashboard).mockResolvedValue(data);
  open("redeem");
  const review = await screen.findByRole("button", { name: /Review reward/ });
  expect(review.hasAttribute("disabled")).toBe(true);
  expect(screen.getByText(/Ticket fulfilment incomplete/)).toBeTruthy();
});
it("shows a refund shortfall and keeps existing payout funds separate", async () => {
  const data = structuredClone(snapshot);
  data.balance = { ...data.balance, available: 0, debt: 50 };
  vi.mocked(apiClient.growthWallet.dashboard).mockResolvedValue(data);
  open("redeem");
  expect(await screen.findByText("50 pts refund shortfall")).toBeTruthy();
  expect(
    screen
      .getByRole("button", { name: /Review reward/ })
      .hasAttribute("disabled"),
  ).toBe(true);
  expect(screen.getByText(/Ticket-sale payouts are unaffected/)).toBeTruthy();
});
it("opens Earnings and displays the requested tabs in order", async () => {
  open();
  await screen.findByText("1,000 pts");
  expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual([
    "Earnings", "My Audience", "Redeem", "Levels", "Settings",
  ]);
  expect(screen.getByRole("tab", { name: "Earnings" }).getAttribute("aria-selected")).toBe("true");
});
it("reviews a currency credit in its own asset and restricts event currency", async () => {
  const data = structuredClone(snapshot);
  data.credits[0]!.available = 1500;
  data.catalogue = [
    {
      id: "use-marketing-SZL",
      name: "Apply marketing credit",
      category: "Credits",
      asset: "marketing:SZL",
      amount: 1000,
      description: "Restricted dev credit",
      delivery: "review",
    },
  ];
  data.events.push({
    id: "zar-event",
    name: "Other currency event",
    currency: "ZAR",
  });
  vi.mocked(apiClient.growthWallet.dashboard).mockResolvedValue(data);
  open("redeem");
  fireEvent.click(await screen.findByRole("button", { name: /Review reward/ }));
  const dialog = screen.getByRole("dialog");
  expect(
    within(dialog).queryByRole("option", { name: "Other currency event" }),
  ).toBeNull();
  fireEvent.change(
    within(dialog).getByRole("combobox", { name: "Reward event" }),
    { target: { value: "event-1" } },
  );
  fireEvent.click(
    within(dialog).getByRole("button", { name: /Confirm reward request/ }),
  );
  await waitFor(() =>
    expect(apiClient.growthWallet.reserve).toHaveBeenCalledWith(
      expect.objectContaining({
        amount: 1000,
        asset: "marketing:SZL",
        eventId: "event-1",
      }),
    ),
  );
});
it("blocks every reward asset when a currency credit has a refund shortfall", async () => {
  const data = structuredClone(snapshot);
  data.hasDebt = true;
  data.credits[0]!.debt = 100;
  vi.mocked(apiClient.growthWallet.dashboard).mockResolvedValue(data);
  open("redeem");
  expect(
    (await screen.findByRole("button", { name: /Review reward/ })).hasAttribute(
      "disabled",
    ),
  ).toBe(true);
  expect(screen.getByText(/currency-credit refund shortfall/)).toBeTruthy();
});
it("shows paused policy state and prevents new requests", async () => {
  const data = structuredClone(snapshot);
  data.policy.paused = true;
  vi.mocked(apiClient.growthWallet.dashboard).mockResolvedValue(data);
  open("redeem");
  expect(
    (await screen.findByRole("button", { name: /Review reward/ })).hasAttribute(
      "disabled",
    ),
  ).toBe(true);
  expect(screen.getByText(/New rewards and spending are stopped/)).toBeTruthy();
});

it("keeps emergency deactivation available when ledger and admin reads fail", async () => {
 vi.mocked(apiClient.growthWallet.dashboard).mockRejectedValue(new Error("Ledger reconciliation failed"));
 vi.mocked(apiClient.growthWallet.admin).mockImplementation((path?: string) => path ? Promise.resolve({active:false}) : Promise.reject(new Error("Admin overview unavailable")));
 open("overview",true);
 fireEvent.mouseDown(await screen.findByRole("tab",{name:"Settings"}), {button: 0, ctrlKey: false});
 fireEvent.click(await screen.findByRole("button",{name:"Open admin controls"}));
 fireEvent.change(await screen.findByLabelText("Emergency deactivation reason"),{target:{value:"Emergency stop during ledger investigation"}});
 fireEvent.click(screen.getByRole("button",{name:"Deactivate Growth Wallet"}));
 expect(await screen.findByText("Deactivation saved.")).toBeTruthy();
 expect(apiClient.growthWallet.admin).toHaveBeenCalledWith("/activation",{active:false,reason:"Emergency stop during ledger investigation"});
});

it("places admin controls only in the super admin Settings tab", async () => {
  open("overview", true);
  expect(await screen.findByRole("tab", {name: "Settings"})).toBeTruthy();
  expect(screen.queryByText("Super admin controls")).toBeNull();
  fireEvent.mouseDown(screen.getByRole("tab", {name: "Settings"}), {button: 0, ctrlKey: false});
  expect(screen.getAllByText("Super admin controls")).toHaveLength(1);
  fireEvent.click(screen.getByRole("button", {name: "Open admin controls"}));
  expect(await screen.findByLabelText("Settlement event")).toBeTruthy();
});
it("lets an organiser edit reporting settings without exposing admin controls", async () => {
  open("settings");
  expect(await screen.findByRole("heading", {name: "Reporting settings"})).toBeTruthy();
  expect(screen.getByLabelText("Reporting currency")).toBeTruthy();
  expect(screen.queryByText("Super admin controls")).toBeNull();
  expect(apiClient.growthWallet.admin).not.toHaveBeenCalled();
});

it("uses the same source, movement, sorting and local dates for history and CSV", async () => {
  open("earnings");
  await screen.findByRole("heading", {name: "Earnings History"});
  fireEvent.click(screen.getByRole("button", {name: "Accommodation"}));
  fireEvent.change(screen.getByRole("combobox", {name: "Reward status"}), {target: {value: "cleared"}});
  fireEvent.change(screen.getByRole("combobox", {name: "Sort earnings history"}), {target: {value: "oldest"}});
  fireEvent.change(screen.getByLabelText("Ledger from date"), {target: {value: "2026-12-01"}});
  await waitFor(() => expect(vi.mocked(apiClient.growthWallet.activity).mock.lastCall?.[0]).toMatchObject({source: "accommodation", status: "cleared", sort: "oldest", from: "2026-12-01", timeZone: "Africa/Mbabane"}));
  const listing = vi.mocked(apiClient.growthWallet.activity).mock.lastCall![0];
  fireEvent.click(screen.getByRole("button", {name: "Export CSV"}));
  await waitFor(() => expect(apiClient.growthWallet.export).toHaveBeenCalledWith(listing));
});

it("keeps the complete zero-balance Earnings dashboard and history visible without a preferences form", async () => {
  const data = structuredClone(snapshot);
  data.stats.grossPoints = 0; data.stats.netPoints = 0; data.stats.reversedPoints = 0;
  data.balance.pending = 0; data.balance.available = 0; data.months = []; data.contributionSources = [];
  vi.mocked(apiClient.growthWallet.dashboard).mockResolvedValue(data);
  vi.mocked(apiClient.growthWallet.activity).mockResolvedValue({timeZone: "Africa/Mbabane", entries: [], total: 0, page: 1, limit: 10});
  open("earnings");
  await screen.findByRole("heading", {name: "Earnings History"});
  expect(screen.queryByLabelText("Reporting currency")).toBeNull();
  expect(screen.queryByText("Choose reporting preferences")).toBeNull();
  expect(screen.queryByRole("button", {name: "Save reporting preferences"})).toBeNull();
  for (const label of ["This Month", "Lifetime Rewards", "Pending Rewards", "Available Balance"]) expect(screen.getByText(label).closest(".gw-stat")?.textContent).toContain("0 pts");
  expect(screen.getByText("0% vs last month")).toBeTruthy();
  expect(screen.getByRole("heading", {name: "Earnings Trend"})).toBeTruthy();
  expect((screen.getByLabelText("Earnings chart period") as HTMLSelectElement).value).toBe("6");
  for (const label of ["Ticket buyers introduced", "Spending by introduced users", "Accommodation", "Transport", "Event-ticket purchases", "Experiences and activities", "Supplier referrals", "Repeat-event bonuses", "Accepted invitations", "Verified service settlements"]) expect(screen.getAllByText(label, {exact: false}).length).toBeGreaterThan(0);
  expect(screen.getAllByText("0%").length).toBe(10);
  expect(await screen.findByRole("columnheader", {name: "Date"})).toBeTruthy();
  expect(screen.getByRole("columnheader", {name: "More actions"})).toBeTruthy();
  expect(screen.getAllByText("No qualifying rewards yet.")).toHaveLength(1);
  expect(screen.getByText("How earnings work").closest("details")?.open).toBe(false);
});
it("surfaces an unavailable reporting period without inventing a monthly zero", async () => {
  vi.mocked(apiClient.growthWallet.getReportingPreferences).mockResolvedValue({preferences: null});
  vi.mocked(apiClient.growthWallet.dashboard).mockResolvedValue({...structuredClone(snapshot), reportingTimeZone: null, months: null});
  open("earnings");
  await screen.findByRole("heading", {name: "Earnings by Source"});
  expect(screen.getByRole("alert").textContent).toContain("reporting period is unavailable");
  expect(screen.getByText("This Month").closest(".gw-stat")?.textContent).toContain("Unavailable");
});

it("shows introduced spending as a subtotal and keeps all ticket rewards in their source category", async () => {
  const data = structuredClone(snapshot);
  data.stats.netPoints = 150;
  data.contributionSources = [
    {category: "ticket", asset: "points", gross: 40, net: 40, introducedNet: 10},
    {category: "accommodation", asset: "points", gross: 30, net: 30, introducedNet: 20},
    {category: "acquisition", asset: "points", gross: 10, net: 10, introducedNet: 10},
  ];
  vi.mocked(apiClient.growthWallet.dashboard).mockResolvedValue(data);
  open("earnings");
  const subtotal = await screen.findByText("Spending by introduced users (subtotal)");
  expect(subtotal.closest(".gw-legend > div")?.textContent).toContain("30 pts");
  expect(screen.getByText("Event-ticket purchases").closest(".gw-legend > div")?.textContent).toContain("110 pts");
  expect(screen.getByText("Event-ticket purchases").closest(".gw-legend > div")?.textContent).toContain("73%");
  expect(screen.getByText("Included in the spending categories below")).toBeTruthy();
});
