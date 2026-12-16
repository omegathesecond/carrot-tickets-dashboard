export const tabs = [
  ['overview', 'Overview'],
  ['audience', 'My Audience'],
  ['earnings', 'Earnings'],
  ['rewards', 'Rewards'],
  ['redeem', 'Redeem'],
  ['levels', 'Levels'],
  ['activity', 'Activity'],
] as const;
export type WalletTab = (typeof tabs)[number][0];
