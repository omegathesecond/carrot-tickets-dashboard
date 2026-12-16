import type { ReactNode } from 'react';
import { Wallet, Crown } from 'lucide-react';
import { Card } from '@/components/ui/card';
export function Panel({
  title,
  eyebrow,
  children,
  action,
  className = '',
}: {
  title: string;
  eyebrow?: string;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <Card className={`gw-panel ${className}`}>
      <div className="gw-panel-head">
        <div>
          {eyebrow && <p className="gw-eyebrow">{eyebrow}</p>}
          <h2>{title}</h2>
        </div>
        {action}
      </div>
      {children}
    </Card>
  );
}
export function Stat({
  label,
  value,
  detail,
  icon: Icon,
  primary = false,
}: {
  label: string;
  value: string;
  detail: string;
  icon: typeof Wallet;
  primary?: boolean;
}) {
  return (
    <Card className={`gw-stat ${primary ? 'gw-stat-primary' : ''}`}>
      <Icon size={21} />
      <p>{label}</p>
      <strong>{value}</strong>
      <span>{detail}</span>
    </Card>
  );
}
export function LevelProgress({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`gw-level-progress ${compact ? 'gw-compact' : ''}`}>
      <div className="gw-row">
        <span>
          <Crown size={18} /> Your progress to Platinum
        </span>
        <b>74.5%</b>
      </div>
      <div
        className="gw-progress"
        role="progressbar"
        aria-label="Qualifying tickets to Platinum"
        aria-valuenow={7450}
        aria-valuemin={0}
        aria-valuemax={10000}
      >
        <div style={{ width: '74.5%' }} />
      </div>
      <div className="gw-row">
        <b>7,450 / 10,000 tickets</b>
        <span>2,550 to go</span>
      </div>
      <p>Example qualifying ticket target. Tier rules await approval.</p>
    </div>
  );
}
