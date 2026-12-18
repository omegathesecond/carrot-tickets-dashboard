// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Breakdown, TrendChart } from "../WalletCharts";
import { formatMoney } from "@/lib/currency";
vi.mock("recharts", () => {
  const box = ({children}: {children?: React.ReactNode}) => <div>{children}</div>;
  return {...Object.fromEntries(["ResponsiveContainer", "AreaChart", "ComposedChart", "Area", "Bar", "Line", "CartesianGrid", "XAxis", "Tooltip", "PieChart", "Pie", "Cell"].map(name => [name, box])), YAxis: ({tickFormatter}: {tickFormatter: (v: number) => string}) => <span data-testid="amount-axis">{tickFormatter(15000)}</span>};
});
afterEach(cleanup);
it("formats the audience axis in currency units, matching tooltip values from cents", () => {
  render(<TrendChart audience months={6} data={[{month: "2026-12", spend: 15000}]} formatValue={cents => formatMoney(cents / 100, "SZL", {decimals: 2})} />);
  expect(screen.getByTestId("amount-axis").textContent).toBe(formatMoney(150, "SZL", {decimals: 2}));
});

it("shows zero percentages rather than NaN when the category total is zero", () => {
  render(<Breakdown audience data={[{name: "Ticketing", value: 0, color: "orange"}, {name: "Other", value: 0, color: "gray"}]} />);
  expect(screen.getAllByText("0%")).toHaveLength(2);
  expect(document.body.textContent).not.toContain("NaN");
});

it("excludes overlapping introduced-user subtotals from the doughnut denominator", () => {
  render(<Breakdown data={[{name: "Tickets", value: 60, color: "orange"}, {name: "Services", value: 40, color: "gray"}, {name: "Introduced spending", value: 50, color: "purple", subtotal: true}]} formatValue={n => `${n} pts`} />);
  expect(screen.getByText("60%")).toBeTruthy();
  expect(screen.getByText("40%")).toBeTruthy();
  expect(screen.getByText("50%")).toBeTruthy();
  expect(screen.getByText("100 pts")).toBeTruthy();
  expect(screen.getByText("Introduced spending (subtotal)")).toBeTruthy();
});
