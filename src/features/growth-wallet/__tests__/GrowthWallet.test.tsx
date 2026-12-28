// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GrowthWallet } from '../GrowthWallet';

vi.mock('recharts', () => {
  const box = ({ children }: { children?: React.ReactNode }) => (
    <div>{children}</div>
  );
  return Object.fromEntries(
    [
      'ResponsiveContainer',
      'AreaChart',
      'Area',
      'ComposedChart',
      'Line',
      'Bar',
      'CartesianGrid',
      'XAxis',
      'YAxis',
      'Tooltip',
      'PieChart',
      'Pie',
      'Cell',
    ].map((name) => [name, box]),
  );
});
afterEach(cleanup);
function open(tab?: string) {
  return render(
    <MemoryRouter initialEntries={[tab ? `/growth-wallet-preview?tab=${tab}` : '/growth-wallet-preview']}>
      <GrowthWallet standalone />
    </MemoryRouter>,
  );
}

describe('Growth Wallet dev preview', () => {
  it('opens Earnings and shows the requested tabs in order', () => {
    open();
    expect(screen.getByText('DEV PREVIEW')).toBeTruthy();
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
      'Earnings', 'My Audience', 'Redeem', 'Levels',
    ]);
    expect(screen.getByRole('tab', { name: 'Earnings' }).getAttribute('aria-selected')).toBe('true');
  });

  it('requires a review before reserving demo points, prevents overspend and resets', () => {
    open('redeem');
    fireEvent.click(
      screen.getAllByRole('button', { name: /Review reward/ })[1],
    );
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.click(
      screen.getByRole('button', { name: /Confirm demo request/ }),
    );
    expect(screen.getByRole('status').textContent).toContain(
      'no real service booked',
    );
    expect(screen.queryByRole('dialog')).toBeNull();
    for (let i = 0; i < 3; i++) {
      fireEvent.click(
        screen.getAllByRole('button', { name: /Review reward/ })[1],
      );
      fireEvent.click(
        screen.getByRole('button', { name: /Confirm demo request/ }),
      );
    }
    expect(
      screen
        .getByRole('button', { name: 'Insufficient points' })
        .hasAttribute('disabled'),
    ).toBe(true);
    expect(screen.getByText('2,400')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Reset demo/ }));
    expect(screen.getByText('12,400')).toBeTruthy();
    expect(
      screen.queryByRole('button', { name: 'Insufficient points' }),
    ).toBeNull();
  });

});
