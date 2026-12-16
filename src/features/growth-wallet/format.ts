import { formatMoney } from '@/lib/currency';
export const money = (value: number) =>
  formatMoney(value, 'SZL', { decimals: 0 });
export const number = (value: number) => value.toLocaleString('en-US');
