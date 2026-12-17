export const tabs = [
  ['earnings', 'Earnings'],
  ['audience', 'My Audience'],
  ['redeem', 'Redeem'],
  ['levels', 'Levels'],
] as const;
export type WalletTab = (typeof tabs)[number][0];
