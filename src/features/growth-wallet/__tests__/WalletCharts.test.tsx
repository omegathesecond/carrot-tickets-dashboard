// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { TrendChart } from "../WalletCharts";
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
