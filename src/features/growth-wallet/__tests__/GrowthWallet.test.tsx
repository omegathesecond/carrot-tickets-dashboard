// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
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
      'BarChart',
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
function open(tab = 'earnings') {
  return render(
    <MemoryRouter initialEntries={[`/growth-wallet-preview?tab=${tab}`]}>
      <GrowthWallet standalone />
    </MemoryRouter>,
  );
}

describe('Growth Wallet dev preview', () => {
  it('opens Earnings and shows the four tabs in order', () => {
    open();
    expect(screen.getByText('DEV PREVIEW')).toBeTruthy();
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      'Earnings', 'My Audience', 'Redeem', 'Levels',
    ]);
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    fireEvent.mouseDown(tabs[1], { button: 0, ctrlKey: false });
    expect(screen.getByRole('heading', { name: 'My Carrot Audience' })).toBeTruthy();
  });

  it('defaults removed tab URLs to Earnings', () => {
    open('overview');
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

  it('exports exactly the filtered sample rows with separate units', async () => {
    open('activity');
    fireEvent.click(screen.getByRole('button', { name: 'Transport' }));
    let exported: Blob | undefined;
    const create = vi.fn((blob: Blob) => {
      exported = blob;
      return 'blob:demo';
    });
    const revoke = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: create,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      value: revoke,
    });
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});
    fireEvent.click(screen.getByRole('button', { name: /Export CSV/ }));
    expect(create).toHaveBeenCalledOnce();
    const text = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.readAsText(exported!);
    });
    expect(text).toContain('DEMO-010');
    expect(text).toContain('DEMO-002');
    expect(text).not.toContain('DEMO-012');
    expect(text).toContain('"SZL"');
    expect(revoke).toHaveBeenCalledWith('blob:demo');
    click.mockRestore();
  });

  it('explains proposal rules without claiming a live partnership or referral link', () => {
    open();
    fireEvent.click(
      screen.getByRole('button', { name: /Read proposed rules/ }),
    );
    const dialog = screen.getByRole('dialog');
    expect(
      within(dialog).getByText(
        /The final rates and terms have not been approved/,
      ),
    ).toBeTruthy();
    fireEvent.click(within(dialog).getByText('Are points cash?'));
    expect(
      within(dialog).getByText(/Points and SZL credits are separate units/),
    ).toBeTruthy();
  });
});
