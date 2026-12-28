import {
  AreaChart,
  Area,
  ComposedChart,
  Line,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { money } from './format';
import type { ReactNode } from 'react';
type Slice = { name: string; value: number; color: string; detail?: string; icon?: ReactNode; subtotal?: boolean };
type Trend = { month: string; rewards?: number; spend?: number };
export function TrendChart({
  audience = false,
  months,
  data,
  formatValue = money,
  label,
}: {
  audience?: boolean;
  months: number;
  data: Trend[];
  formatValue?: (value: number) => string;
  label?: string;
}) {
  return (
    <div
      className="gw-trend"
      role="img"
      aria-label={
        label || (audience ? 'Audience spending trend' : 'Rewards trend')
      }
    >
      <ResponsiveContainer width="100%" height="100%">
        {audience ? (
          <AreaChart
            data={data.slice(-months)}
            margin={{ left: 0, right: 10, top: 14 }}
          >
            <defs>
              <linearGradient id="gw-area" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ff7518" stopOpacity={0.4} />
                <stop offset="100%" stopColor="#ff7518" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="#eeeef4" />
            <XAxis dataKey="month" axisLine={false} tickLine={false} />
            <YAxis
              tickFormatter={(v) => formatValue(Number(v))}
              width={45}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip formatter={(v) => formatValue(Number(v))} />
            <Area
              type="monotone"
              dataKey="spend"
              name="Audience spend"
              stroke="#ff7518"
              fill="url(#gw-area)"
              strokeWidth={3}
            />
          </AreaChart>
        ) : (
          <ComposedChart
            data={data.slice(-months)}
            margin={{ left: 0, right: 10, top: 14 }}
          >
            <CartesianGrid vertical={false} stroke="#eeeef4" />
            <XAxis dataKey="month" axisLine={false} tickLine={false} />
            <YAxis
              tickFormatter={(v) => formatValue(Number(v))}
              width={40}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip formatter={(v) => formatValue(Number(v))} />
            <Bar dataKey="rewards" name="Rewards" radius={[7, 7, 0, 0]}>
              {data.slice(-months).map((v, i) => (
                <Cell
                  key={v.month}
                  fill={i === Math.min(months, data.length) - 1 ? '#ff7518' : '#ffd9b9'}
                />
              ))}
            </Bar>
            <Line type="monotone" dataKey="rewards" name="Trend" stroke="#172554" strokeWidth={2} dot={{ r: 3 }} />
          </ComposedChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}
export function Breakdown({
  audience = false,
  data,
  formatValue = money,
  centerValue,
  caption,
}: {
  audience?: boolean;
  data: Slice[];
  formatValue?: (value: number) => string;
  centerValue?: string;
  caption?: string;
}) {
  const slices = data.filter(d => !d.subtotal);
  const total = slices.reduce((s, d) => s + d.value, 0);
  return (
    <div className="gw-breakdown">
      <div
        className="gw-donut"
        role="img"
        aria-label={
          audience
            ? 'Audience spending by category'
            : 'Reward contribution breakdown'
        }
      >
        {total === 0 && <div className="gw-donut-empty" aria-hidden="true" />}
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={slices}
              dataKey="value"
              innerRadius="70%"
              outerRadius="95%"
              paddingAngle={3}
              stroke="none"
            >
              {slices.map((d) => (
                <Cell key={d.name} fill={d.color} />
              ))}
            </Pie>
            <Tooltip formatter={(v) => formatValue(Number(v))} />
          </PieChart>
        </ResponsiveContainer>
        <div className="gw-donut-label">
          <strong>{centerValue || formatValue(total)}</strong>
          <span>
            {caption || (audience ? 'Lifetime spend' : 'Jul–Dec rewards')}
          </span>
        </div>
      </div>
      <div className="gw-legend">
        {data.map((d) => (
          <div key={d.name}>
            <i style={{ background: d.color }} />
            <div>
              <b>{d.icon}{d.name}{d.subtotal && " (subtotal)"}</b>
              {'detail' in d && typeof d.detail === 'string' && (
                <small>{d.detail}</small>
              )}
            </div>
            <strong>{formatValue(d.value)}</strong>
            <span>{total > 0 ? Math.round((d.value / total) * 100) : 0}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
