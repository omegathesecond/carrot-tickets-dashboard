import { useState } from 'react';
import {
  Download,
  Search,
  Check,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Panel } from './WalletUI';
import { money, number } from './format';
import { entries } from './demo';
import { categoryIcons } from './icons';
export function ActivityLedger({
  title = 'Activity ledger',
}: {
  title?: string;
}) {
  const [category, setCategory] = useState('All');
  const [status, setStatus] = useState('All');
  const [query, setQuery] = useState('');
  const [month, setMonth] = useState('all');
  const [page, setPage] = useState(1);
  const filtered = entries.filter(
    (e) =>
      (category === 'All' || e.category === category) &&
      (status === 'All' || e.status === status) &&
      (month === 'all' || e.date.startsWith(month)) &&
      `${e.activity} ${e.category} ${e.id}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const pages = Math.max(1, Math.ceil(filtered.length / 6));
  const currentPage = Math.min(page, pages);
  const rows = filtered.slice((currentPage - 1) * 6, currentPage * 6);
  function exportCsv() {
    const quote = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const csv = [
      [
        'Demo reference',
        'Date',
        'Activity',
        'Category',
        'Amount',
        'Unit',
        'Status',
      ],
      ...filtered.map((e) => [
        e.id,
        e.date,
        e.activity,
        e.category,
        e.amount,
        e.unit,
        e.status,
      ]),
    ]
      .map((row) => row.map(quote).join(','))
      .join('\r\n');
    const url = URL.createObjectURL(
      new Blob([csv], { type: 'text/csv;charset=utf-8;' }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = 'carrot-growth-wallet-SAMPLE.csv';
    link.click();
    URL.revokeObjectURL(url);
  }
  return (
    <Panel
      title={title}
      eyebrow="Sample transactions · Nov–Dec 2026"
      action={
        <Button variant="outline" onClick={exportCsv}>
          <Download size={14} /> Export CSV
        </Button>
      }
    >
      <div className="gw-chips" aria-label="Filter activity category">
        {['All', ...Object.keys(categoryIcons)].map((c) => (
          <button
            key={c}
            aria-pressed={category === c}
            onClick={() => {
              setCategory(c);
              setPage(1);
            }}
          >
            {c}
          </button>
        ))}
      </div>
      <div className="gw-ledger-tools">
        <label className="gw-search">
          <Search size={16} />
          <input
            aria-label="Search activity"
            placeholder="Search activity or reference…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <select
          aria-label="Activity month"
          value={month}
          onChange={(e) => {
            setMonth(e.target.value);
            setPage(1);
          }}
        >
          <option value="all">All sample dates</option>
          <option value="2026-12">December 2026</option>
          <option value="2026-11">November 2026</option>
        </select>
        <select
          aria-label="Reward status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="All">All statuses</option>
          <option>Cleared</option>
          <option>Pending</option>
          <option>Reversed</option>
        </select>
      </div>
      <div className="gw-table-scroll">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Activity</th>
              <th>Category</th>
              <th>Reward</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((e) => {
              const Icon = categoryIcons[e.category];
              return (
                <tr key={e.id}>
                  <td>
                    {new Date(`${e.date}T12:00:00Z`).toLocaleDateString(
                      'en-GB',
                      { day: '2-digit', month: 'short' },
                    )}
                    <small>{e.id}</small>
                  </td>
                  <td>
                    <div className="gw-cell-activity">
                      <Icon size={19} />
                      {e.activity}
                    </div>
                  </td>
                  <td>{e.category}</td>
                  <td className={e.amount < 0 ? 'gw-negative' : 'gw-positive'}>
                    {e.amount > 0 ? '+' : '−'}
                    {e.unit === 'points'
                      ? `${number(Math.abs(e.amount))} pts`
                      : money(Math.abs(e.amount))}
                  </td>
                  <td>
                    <span className={`gw-status gw-${e.status.toLowerCase()}`}>
                      {e.status === 'Cleared' && <Check size={11} />} {e.status}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!rows.length && (
          <div className="gw-empty">
            <Search />
            <h3>No matching activity</h3>
            <p>
              Change the search, dates or category to see more sample entries.
            </p>
          </div>
        )}
      </div>
      <div className="gw-pagination">
        <span>
          {filtered.length
            ? `${(currentPage - 1) * 6 + 1}–${Math.min(currentPage * 6, filtered.length)} of ${filtered.length}`
            : '0'}{' '}
          sample entries
        </span>
        <div>
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous page"
            disabled={currentPage === 1}
            onClick={() => setPage(currentPage - 1)}
          >
            <ChevronLeft size={16} />
          </Button>
          <span>
            {currentPage} / {pages}
          </span>
          <Button
            variant="outline"
            size="icon"
            aria-label="Next page"
            disabled={currentPage === pages}
            onClick={() => setPage(currentPage + 1)}
          >
            <ChevronRight size={16} />
          </Button>
        </div>
      </div>
      <p className="gw-note">
        Illustrative ledger excerpt; these rows are not the full history behind
        the summary balances.
      </p>
    </Panel>
  );
}
