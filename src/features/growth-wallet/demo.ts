/** Explicit design fixtures. Never use these as a failed-request fallback. */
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
export type Category =
  | 'Users'
  | 'Tickets'
  | 'Accommodation'
  | 'Transport'
  | 'Experiences'
  | 'Suppliers'
  | 'Bonuses';
export type Entry = {
  id: string;
  date: string;
  activity: string;
  category: Category;
  amount: number;
  unit: 'SZL' | 'points';
  status: 'Cleared' | 'Pending' | 'Reversed';
};
export const entries: Entry[] = [
  {
    id: 'DEMO-012',
    date: '2026-12-10',
    activity: 'An event-linked accommodation booking cleared',
    category: 'Accommodation',
    amount: 42,
    unit: 'SZL',
    status: 'Cleared',
  },
  {
    id: 'DEMO-011',
    date: '2026-12-10',
    activity: 'A previous attendee bought another event ticket',
    category: 'Tickets',
    amount: 15,
    unit: 'points',
    status: 'Cleared',
  },
  {
    id: 'DEMO-010',
    date: '2026-12-09',
    activity: 'A transport booking is awaiting clearance',
    category: 'Transport',
    amount: 18,
    unit: 'SZL',
    status: 'Pending',
  },
  {
    id: 'DEMO-009',
    date: '2026-12-08',
    activity: 'Your event introduced a new active Carrot user',
    category: 'Users',
    amount: 50,
    unit: 'points',
    status: 'Cleared',
  },
  {
    id: 'DEMO-008',
    date: '2026-12-07',
    activity: 'Repeat event bonus for Vibes On Main',
    category: 'Bonuses',
    amount: 250,
    unit: 'SZL',
    status: 'Cleared',
  },
  {
    id: 'DEMO-007',
    date: '2026-12-06',
    activity: 'An eligible sound and stage referral cleared',
    category: 'Suppliers',
    amount: 150,
    unit: 'SZL',
    status: 'Cleared',
  },
  {
    id: 'DEMO-006',
    date: '2026-12-05',
    activity: 'An event-linked experience booking cleared',
    category: 'Experiences',
    amount: 36,
    unit: 'SZL',
    status: 'Cleared',
  },
  {
    id: 'DEMO-005',
    date: '2026-12-04',
    activity: 'An existing user was reactivated by your event',
    category: 'Users',
    amount: 100,
    unit: 'points',
    status: 'Cleared',
  },
  {
    id: 'DEMO-004',
    date: '2026-12-03',
    activity: 'Accommodation reward reversed after a refund',
    category: 'Accommodation',
    amount: -28,
    unit: 'SZL',
    status: 'Reversed',
  },
  {
    id: 'DEMO-003',
    date: '2026-11-30',
    activity: 'A ticket purchase generated an activation reward',
    category: 'Tickets',
    amount: 45,
    unit: 'SZL',
    status: 'Cleared',
  },
  {
    id: 'DEMO-002',
    date: '2026-11-29',
    activity: 'A transport booking is awaiting clearance',
    category: 'Transport',
    amount: 18,
    unit: 'SZL',
    status: 'Pending',
  },
  {
    id: 'DEMO-001',
    date: '2026-11-28',
    activity: 'Another event brought new users to Carrot',
    category: 'Users',
    amount: 50,
    unit: 'points',
    status: 'Cleared',
  },
];
export const contributions = [
  {
    name: 'Acquisition rewards',
    detail: 'New users you introduced',
    value: 3200,
    color: '#ff7518',
  },
  {
    name: 'Audience activation',
    detail: 'Existing users activated by your events',
    value: 6850,
    color: '#8754e9',
  },
  {
    name: 'Event ecosystem',
    detail: 'Related bookings and services',
    value: 4100,
    color: '#ed6694',
  },
  {
    name: 'Repeat event bonuses',
    detail: 'Continued event activity',
    value: 2300,
    color: '#f5b535',
  },
];
export const trend = [
  { month: 'Jul', rewards: 1960, spend: 96000 },
  { month: 'Aug', rewards: 2250, spend: 122000 },
  { month: 'Sep', rewards: 2760, spend: 138000 },
  { month: 'Oct', rewards: 3090, spend: 157000 },
  { month: 'Nov', rewards: 3550, spend: 168000 },
  { month: 'Dec', rewards: 2840, spend: 184200 },
];
export const spending = [
  { name: 'Ticketing', value: 1728000, color: '#ff7518' },
  { name: 'Accommodation', value: 844800, color: '#8754e9' },
  { name: 'Transport', value: 460800, color: '#26a4e9' },
  { name: 'Experiences', value: 307200, color: '#19c5ab' },
  { name: 'Restaurants', value: 230400, color: '#ed6694' },
  { name: 'Services', value: 153600, color: '#f5b535' },
  { name: 'Other', value: 115200, color: '#b4a9d8' },
];
export const credits = [
  {
    name: 'Marketing credits',
    value: 3500,
    detail: 'Reach your audience',
    color: 'purple',
  },
  {
    name: 'Cashless credits',
    value: 1800,
    detail: 'Event setup & equipment',
    color: 'blue',
  },
  {
    name: 'Supplier credits',
    value: 760,
    detail: 'Approved event services',
    color: 'green',
  },
  {
    name: 'Ticketing fee credits',
    value: 2000,
    detail: 'Reduce eligible fees',
    color: 'amber',
  },
];
export type Offer = {
  id: string;
  name: string;
  category: string;
  points: number;
  description: string;
  feature: string;
  tone: string;
};
export const offers: Offer[] = [
  {
    id: 'homepage',
    name: 'Homepage feature',
    category: 'Promotion',
    points: 1000,
    description:
      'Put your next event in the spotlight with a homepage placement.',
    feature: 'YOUR EVENT. CENTRE STAGE.',
    tone: 'spotlight',
  },
  {
    id: 'push',
    name: 'Targeted event notification',
    category: 'Promotion',
    points: 2500,
    description:
      'Example campaign reaching up to 10,000 relevant, opted-in users.',
    feature: 'THE NEXT GREAT NIGHT OUT.',
    tone: 'purple',
  },
  {
    id: 'cashless',
    name: 'E500 cashless credit',
    category: 'Cashless',
    points: 500,
    description:
      'An example credit towards eligible cashless setup and event support.',
    feature: 'LESS FRICTION. MORE FLOW.',
    tone: 'blue',
  },
  {
    id: 'featured',
    name: 'Featured event for 7 days',
    category: 'Featured',
    points: 750,
    description: 'Give your event a featured placement in Carrot discovery.',
    feature: 'MAKE IT THE ONE TO BE AT.',
    tone: 'pink',
  },
  {
    id: 'supplier',
    name: 'E1,000 supplier credit',
    category: 'Suppliers',
    points: 1000,
    description:
      'An example credit towards approved sound, stage and event suppliers.',
    feature: 'BUILD SOMETHING BIGGER.',
    tone: 'green',
  },
];
export const rules = [
  [
    'What earns a reward?',
    'Proposed: verified acquisition, confirmed paid activity, event-linked services and repeat events. Free or refunded activity needs explicit eligibility rules.',
  ],
  [
    'Who gets the reward?',
    'Contribution is shared between an eligible originator, the current event organiser and an eligible current referrer. The 20 / 60 / 20 split is an example, not an approved rate.',
  ],
  [
    'How does event influence work?',
    'The proposed window is 7 days before to 3 days after an event. Direct booking-to-event links provide stronger evidence. Overlapping events need a deterministic attribution rule.',
  ],
  [
    'When do rewards clear?',
    'Pending rewards are unavailable to spend. A 3–7 day hold is illustrative; real clearance must follow payment settlement, fulfilment and refund policy.',
  ],
  [
    'What happens after a refund?',
    'Reverse the corresponding reward with a linked ledger entry. If credits were already used, flag the shortfall for review; never take it from ticket-sale payouts automatically.',
  ],
  [
    'Are points cash?',
    'Points and SZL credits are separate units. The example catalogue prices do not establish a universal exchange rate or a cash withdrawal entitlement.',
  ],
  [
    'Do rewards expire?',
    'Expiry, originator duration and activity requirements are still to be agreed. No expiry or payout-speed promise is made in this preview.',
  ],
];
