import { tabs, type WalletTab } from './navigation';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Wallet,
  Users,
  Zap,
  Trophy,
  Hourglass,
  ArrowUpRight,
  ArrowRight,
  Gift,
  Ticket,
  Megaphone,
  CreditCard,
  Layers,
  Crown,
  Activity,
  Check,
  Info,
  CalendarDays,
  Sparkles,
  ShieldCheck,
  BedDouble,
  Bus,
  RotateCcw,
  CircleHelp,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  entries,
  contributions,
  spending,
  trend,
  credits,
  offers,
  rules,
  type Offer,
} from './demo';
import './growth-wallet.css';

import { Panel, Stat, LevelProgress } from './WalletUI';
import { Breakdown, TrendChart } from './WalletCharts';
import { ActivityLedger } from './ActivityLedger';
import { categoryIcons } from './icons';
import { money, number } from './format';
const creditBalance = credits.reduce((sum, credit) => sum + credit.value, 0);
const periodTotal = contributions.reduce((sum, item) => sum + item.value, 0);
const tabIcons = [Wallet, Users, Activity, Gift, CreditCard, Crown, Activity];
export function GrowthWallet({ standalone = false }: { standalone?: boolean }) {
  const [params, setParams] = useSearchParams();
  const requested = params.get('tab');
  const tab: WalletTab =
    tabs.find((t) => t[0] === requested)?.[0] ?? 'overview';
  const [months, setMonths] = useState(6);
  const [offerCategory, setOfferCategory] = useState('All rewards');
  const [selected, setSelected] = useState<Offer | null>(null);
  const [requests, setRequests] = useState<Offer[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [showRules, setShowRules] = useState(false);
  const [showPartnership, setShowPartnership] = useState(false);
  const [showAcquisition, setShowAcquisition] = useState(false);
  const [redeemError, setRedeemError] = useState('');
  const reserved = requests.reduce((sum, request) => sum + request.points, 0);
  const availablePoints = 12400 - reserved;
  function navigate(value: string) {
    setParams((previous) => {
      const next = new URLSearchParams(previous);
      next.set('tab', value);
      return next;
    });
  }
  const go = (value: WalletTab, label: string) => (
    <Button variant="outline" onClick={() => navigate(value)}>
      {label}
      <ArrowUpRight size={14} />
    </Button>
  );
  const range = (
    <select
      aria-label="Chart period"
      value={months}
      onChange={(e) => setMonths(Number(e.target.value))}
    >
      <option value={6}>Last 6 months</option>
      <option value={3}>Last 3 months</option>
    </select>
  );
  const balances = (
    <div className="gw-balances">
      {credits.map((c, i) => {
        const Icon = [Megaphone, CreditCard, Layers, Ticket][i];
        return (
          <div className={`gw-credit gw-tint-${c.color}`} key={c.name}>
            <Icon size={22} />
            <div>
              <small>{c.name}</small>
              <strong>{money(c.value)}</strong>
              <span>{c.detail}</span>
            </div>
          </div>
        );
      })}
      <div className="gw-credit gw-tint-purple">
        <Gift size={22} />
        <div>
          <small>Carrot Points</small>
          <strong>{number(availablePoints)} pts</strong>
          <span>Separate from currency credits</span>
        </div>
      </div>
    </div>
  );
  const headline = (
    <div className="gw-stats">
      <Stat
        primary
        label="Growth credit balance"
        value={money(creditBalance)}
        detail="Available credits · separate from points"
        icon={Wallet}
      />
      <Stat
        label="Pending rewards"
        value={money(3240)}
        detail="Not available to spend yet"
        icon={Hourglass}
      />
      <Stat
        label="Lifetime rewards earned"
        value={money(42780)}
        detail="Cleared currency rewards"
        icon={Trophy}
      />
      <Stat
        label="Users introduced by you"
        value={number(3420)}
        detail="Verified acquisition · sample"
        icon={Users}
      />
      <Stat
        label="Total users influenced"
        value={number(12180)}
        detail="Unique introduced + activated users"
        icon={Zap}
      />
    </div>
  );
  const rulesContent = (
    <div className="gw-rules">
      {rules.map(([q, a]) => (
        <details key={q}>
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
    </div>
  );
  const body = (
    <div className="gw-content">
      <div className="gw-preview-banner">
        <span>
          <Info size={16} />
          <b>DEV PREVIEW</b> Sample data. Rewards, rates and benefits are
          proposals.
        </span>
        <button onClick={() => setShowRules(true)}>
          Read proposed rules <ArrowUpRight size={13} />
        </button>
      </div>
      <header className="gw-heading">
        <div>
          <p className="gw-eyebrow">CARROT FOR ORGANISERS</p>
          <h1>
            Organizer <span>Growth Wallet</span>
          </h1>
          <p>
            Your rewards for bringing people to Carrot and creating their next
            reason to spend.
          </p>
        </div>
        <div className="gw-profile">
          <span>VO</span>
          <div>
            <b>Vibes On Main</b>
            <small>Example organiser</small>
          </div>
        </div>
      </header>
      <Tabs value={tab} onValueChange={navigate}>
        <div className="gw-tabs-scroll">
          <TabsList className="gw-tabs">
            {tabs.map(([value, label]) => (
              <TabsTrigger key={value} value={value}>
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        <TabsContent value="overview" className="gw-tab-content">
          {headline}
          <div className="gw-two-col">
            <Panel
              title="Your rewards by contribution"
              eyebrow="Reward the value you create"
              action={<span className="gw-period">Jul–Dec 2026</span>}
            >
              <Breakdown data={contributions} />
            </Panel>
            <Panel
              title="Attribution at a glance"
              eyebrow="Contribution, not ownership"
              className="gw-attribution-panel"
            >
              <p className="gw-subtitle">
                One reward pool. Everyone who creates value can benefit.
              </p>
              <div className="gw-attribution">
                {[
                  [
                    'User originator',
                    'First introduced the user',
                    '20%',
                    Users,
                  ],
                  [
                    'Current event organiser',
                    'Created the reason to spend',
                    '60%',
                    CalendarDays,
                  ],
                  [
                    'Current referrer',
                    'Linked the qualifying sale',
                    '20%',
                    Megaphone,
                  ],
                ].map(([label, detail, share, Icon], i) => {
                  const AttributionIcon = Icon as typeof Wallet;
                  return (
                    <div
                      key={String(label)}
                      className={i === 1 ? 'gw-attribution-main' : ''}
                    >
                      <AttributionIcon size={25} />
                      <b>{String(label)}</b>
                      <small>{String(detail)}</small>
                      <strong>{String(share)}</strong>
                    </div>
                  );
                })}
              </div>
              <p className="gw-note">
                Illustrative split of Carrot’s eligible reward pool, not a
                percentage of the customer’s purchase.
              </p>
            </Panel>
          </div>
          <div className="gw-three-col">
            <Panel title="My audience" action={go('audience', 'Insights')}>
              <div className="gw-mini-stats">
                <div>
                  <strong>3,420</strong>
                  <span>Introduced by you</span>
                </div>
                <div>
                  <strong>8,760</strong>
                  <span>Existing users activated</span>
                </div>
                <div>
                  <strong>12,180</strong>
                  <span>Unique users influenced</span>
                </div>
              </div>
              <p className="gw-note">
                Existing users shown here exclude users you introduced.
              </p>
            </Panel>
            <Panel title="Event influence window">
              <p className="gw-subtitle">
                Qualifying activity associated with your event.
              </p>
              <div className="gw-window">
                <CalendarDays size={19} />
                <b>7 days before</b>
                <ArrowRight size={16} />
                <b>3 days after</b>
              </div>
              <p className="gw-note">
                Proposed window · explicit event links take priority.
              </p>
            </Panel>
            <Panel title="Audience spend influenced">
              <div className="gw-mini-stats">
                <div>
                  <strong>E3.84m</strong>
                  <span>Lifetime spend</span>
                </div>
                <div>
                  <strong>E184,200</strong>
                  <span>This month</span>
                </div>
              </div>
              <p className="gw-note">
                Aggregated insights protect individual purchase privacy.
              </p>
            </Panel>
          </div>
          <div className="gw-two-col">
            <Panel
              title="Your next event builds on the last"
              eyebrow="Keep the momentum going"
            >
              <div className="gw-next">
                <div>
                  <Gift size={32} />
                  <h3>Turn rewards into your next big moment.</h3>
                  <p>
                    Promote an event, reduce eligible costs or explore event
                    services.
                  </p>
                  <Button onClick={() => navigate('redeem')}>
                    Explore rewards <ArrowRight size={16} />
                  </Button>
                </div>
                <div className="gw-points-orbit">
                  <Sparkles />
                  <strong>{number(availablePoints)}</strong>
                  <span>Carrot Points available</span>
                </div>
              </div>
            </Panel>
            <Panel
              title="Carrot Gold Organiser"
              eyebrow="Your example level"
              className="gw-dark-panel"
            >
              <LevelProgress compact />
              {go('levels', 'View levels & benefits')}
            </Panel>
          </div>
        </TabsContent>
        <TabsContent value="audience" className="gw-tab-content">
          <div className="gw-section-heading">
            <div>
              <h2>My Carrot Audience</h2>
              <p>The people you introduce, activate and inspire to return.</p>
            </div>
            <Button onClick={() => setShowAcquisition(true)}>
              Acquisition links <ArrowUpRight size={15} />
            </Button>
          </div>
          <div className="gw-stats">
            <Stat
              primary
              label="Introduced by you"
              value="3,420"
              detail="First-time verified acquisitions"
              icon={Users}
            />
            <Stat
              label="Existing users activated"
              value="8,760"
              detail="Excludes users introduced by you"
              icon={Zap}
            />
            <Stat
              label="New this month"
              value="382"
              detail="New introductions · example"
              icon={Sparkles}
            />
            <Stat
              label="Audience lifetime spend"
              value="E3.84m"
              detail="Aggregated qualifying activity"
              icon={CreditCard}
            />
            <Stat
              label="Rewards generated"
              value="E42,780"
              detail="Lifetime cleared currency rewards"
              icon={Gift}
            />
          </div>
          <div className="gw-two-col">
            <Panel
              title="Audience spending breakdown"
              eyebrow="Lifetime sample"
            >
              <Breakdown audience data={spending} centerValue="E3.84m" />
            </Panel>
            <Panel title="Audience spending trend" action={range}>
              <TrendChart audience months={months} data={trend} />
              <p className="gw-note">
                Chart shows a {months}-month sample, not lifetime spending.
              </p>
            </Panel>
          </div>
          <div className="gw-two-col">
            <Panel title="What your events make possible">
              <div className="gw-activity-counts">
                {[
                  [Ticket, 'Tickets purchased', '36,420'],
                  [BedDouble, 'Accommodation bookings', '1,248'],
                  [Bus, 'Transport bookings', '3,974'],
                  [Sparkles, 'Experiences booked', '1,142'],
                ].map(([Icon, label, count]) => {
                  const CountIcon = Icon as typeof Wallet;
                  return (
                    <div key={String(label)}>
                      <CountIcon />
                      <strong>{String(count)}</strong>
                      <span>{String(label)}</span>
                    </div>
                  );
                })}
              </div>
            </Panel>
            <Panel title="Built on contribution">
              <ul className="gw-checks">
                <li>
                  <Check /> Earn from existing users as well as new ones.
                </li>
                <li>
                  <Check /> Your event can reactivate a dormant audience.
                </li>
                <li>
                  <Check /> Related bookings can create additional rewards.
                </li>
                <li>
                  <ShieldCheck /> Insights stay aggregated; private purchases
                  stay private.
                </li>
              </ul>
            </Panel>
          </div>
        </TabsContent>
        <TabsContent value="earnings" className="gw-tab-content">
          <div className="gw-four-stats">
            <Stat
              primary
              label="This month"
              value="E2,840"
              detail="December 2026 · sample"
              icon={Activity}
            />
            <Stat
              label="Jul–Dec rewards"
              value={money(periodTotal)}
              detail="Matches the contribution chart"
              icon={Trophy}
            />
            <Stat
              label="Pending rewards"
              value="E3,240"
              detail="Awaiting clearance"
              icon={Layers}
            />
            <Stat
              label="Available credits"
              value={money(creditBalance)}
              detail="Points held separately"
              icon={Wallet}
            />
          </div>
          <div className="gw-two-col">
            <Panel title="Earnings by contribution" eyebrow="Jul–Dec 2026">
              <Breakdown data={contributions} />
            </Panel>
            <Panel title="Earnings trend" action={range}>
              <TrendChart months={months} data={trend} />
            </Panel>
          </div>
          <ActivityLedger title="Earnings history" />
        </TabsContent>
        <TabsContent value="rewards" className="gw-tab-content">
          <div className="gw-section-heading">
            <div>
              <h2>My reward balances</h2>
              <p>Know what you have, where it came from and what it can do.</p>
            </div>
            <Button onClick={() => navigate('redeem')}>
              Use my rewards <ArrowRight size={15} />
            </Button>
          </div>
          {balances}
          <div className="gw-two-col">
            <Panel title="Your balance, explained">
              <div className="gw-reconciliation">
                <p>
                  <span>Lifetime cleared currency rewards</span>
                  <b>E42,780</b>
                </p>
                <p>
                  <span>Already redeemed currency credits</span>
                  <b>− E34,720</b>
                </p>
                <p>
                  <span>Available currency credits</span>
                  <strong>{money(creditBalance)}</strong>
                </p>
              </div>
              <p className="gw-note">
                Pending E3,240 and {number(availablePoints)} available points
                are separate. Currency credit buckets total E8,060.
              </p>
              {reserved > 0 && (
                <p className="gw-note">
                  {number(reserved)} sample points reserved in this session.
                </p>
              )}
            </Panel>
            <Panel
              title="Two balances. Two different purposes."
              className="gw-separation"
            >
              <Wallet />
              <h3>Growth rewards help build your next event.</h3>
              <p>
                Ticket-sale payouts remain in Carrot’s existing event
                financials. Your rewards never reduce the money owed to you from
                ticket sales.
              </p>
              <Button variant="outline" onClick={() => setShowRules(true)}>
                How rewards work <CircleHelp size={14} />
              </Button>
            </Panel>
          </div>
          <ActivityLedger title="Reward history" />
        </TabsContent>
        <TabsContent value="redeem" className="gw-tab-content">
          <div className="gw-redeem-hero">
            <div>
              <p className="gw-eyebrow">MAKE YOUR NEXT EVENT GO FURTHER</p>
              <h2>
                Great events deserve
                <br />a little more momentum.
              </h2>
              <p>
                Use your Carrot Points for promotion, event support and more.
              </p>
            </div>
            <div className="gw-hero-points">
              <Gift size={30} />
              <strong>{number(availablePoints)}</strong>
              <span>available points · demo</span>
            </div>
          </div>
          <p className="gw-note">
            Catalogue prices and reach are illustrative. A demo request reserves
            sample points only; it does not deliver a service or issue a real
            credit.
          </p>
          <div
            className="gw-chips gw-offer-filters"
            aria-label="Filter rewards"
          >
            {[
              'All rewards',
              'Promotion',
              'Cashless',
              'Suppliers',
              'Featured',
            ].map((c) => (
              <button
                key={c}
                aria-pressed={offerCategory === c}
                onClick={() => setOfferCategory(c)}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="gw-offers">
            {offers
              .filter(
                (o) =>
                  offerCategory === 'All rewards' ||
                  o.category === offerCategory,
              )
              .map((o) => (
                <Card key={o.id} className="gw-offer">
                  <div className={`gw-offer-art gw-art-${o.tone}`}>
                    <span>CARROT REWARDS</span>
                    <Gift size={33} />
                    <strong>{o.feature}</strong>
                  </div>
                  <div className="gw-offer-body">
                    <span className="gw-eyebrow">{o.category}</span>
                    <h3>{o.name}</h3>
                    <p>{o.description}</p>
                    <strong className="gw-offer-price">
                      {number(o.points)} points
                    </strong>
                    <Button
                      disabled={o.points > availablePoints}
                      onClick={() => {
                        setSelected(o);
                        setRedeemError('');
                      }}
                    >
                      {o.points > availablePoints
                        ? 'Insufficient points'
                        : 'Review reward'}
                      <ArrowRight size={14} />
                    </Button>
                  </div>
                </Card>
              ))}
          </div>
          <div className="gw-two-col">
            <Panel title="Your reward progress">
              <LevelProgress />
              {go('levels', 'Explore levels')}
            </Panel>
            <Panel
              title="Demo redemption requests"
              action={
                requests.length > 0 ? (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setRequests([]);
                      setNotice(
                        'Demo reservations reset. All sample points are available again.',
                      );
                    }}
                  >
                    <RotateCcw size={14} />
                    Reset demo
                  </Button>
                ) : undefined
              }
            >
              {requests.length === 0 ? (
                <p className="gw-subtitle">
                  Review a reward to try the request flow. No real redemption is
                  made.
                </p>
              ) : (
                <ul className="gw-requests">
                  {requests.map((o, i) => (
                    <li key={`${o.id}-${i}`}>
                      <Check size={18} />
                      <div>
                        <b>{o.name}</b>
                        <small>
                          DEMO-{String(i + 1).padStart(3, '0')} · Pending
                          fulfilment
                        </small>
                      </div>
                      <span>{number(o.points)} pts</span>
                    </li>
                  ))}
                </ul>
              )}
              <p className="gw-note">
                Demo requests last until you reload this page.
              </p>
            </Panel>
          </div>
        </TabsContent>
        <TabsContent value="levels" className="gw-tab-content">
          <div className="gw-level-hero">
            <div className="gw-medal">
              <Trophy size={47} />
            </div>
            <div>
              <p className="gw-eyebrow">YOUR EXAMPLE ORGANISER LEVEL</p>
              <h2>
                Carrot <span>Gold Organiser</span>
              </h2>
              <p>
                Example multiplier: <b>1.5× Carrot Points</b>
              </p>
            </div>
            <Crown className="gw-hero-crown" size={85} />
          </div>
          <LevelProgress />
          <div className="gw-levels">
            {[
              ['Starter', '1×', 'Start growing'],
              ['Silver', '1.25×', 'Build momentum'],
              ['Gold', '1.5×', 'Your example level'],
              ['Platinum', '2×', 'The next milestone'],
            ].map(([name, multiplier, detail]) => (
              <div
                className={name === 'Gold' ? 'gw-current-level' : ''}
                key={name}
              >
                <Crown />
                <h3>{name}</h3>
                <strong>{multiplier} points</strong>
                <span>{detail}</span>
              </div>
            ))}
          </div>
          <div className="gw-two-col">
            <Panel
              title="Proposed Platinum benefits"
              className="gw-dark-panel"
              eyebrow="More value with every event"
            >
              <ul className="gw-checks">
                {[
                  'Higher points multiplier',
                  'Additional marketing opportunities',
                  'Priority event placement',
                  'Discounted eligible cashless services',
                  'Dedicated organiser support',
                ].map((v) => (
                  <li key={v}>
                    <Check />
                    {v}
                  </li>
                ))}
              </ul>
              <p className="gw-note">
                Specific credits, discounts and payout speeds must be approved
                before launch.
              </p>
            </Panel>
            <Panel title="More ways to build with Carrot">
              <h3>Carrot Preferred & Exclusive</h3>
              <p className="gw-subtitle">
                Optional partnerships for organisers who want to build more of
                their event business on Carrot.
              </p>
              <ul className="gw-checks">
                <li>
                  <Check />
                  Co-marketing opportunities
                </li>
                <li>
                  <Check />
                  Tailored event support
                </li>
                <li>
                  <Check />A partnership suited to your event calendar
                </li>
              </ul>
              <Button onClick={() => setShowPartnership(true)}>
                Explore partnerships <ArrowRight size={14} />
              </Button>
            </Panel>
          </div>
        </TabsContent>
        <TabsContent value="activity" className="gw-tab-content">
          <div className="gw-section-heading">
            <div>
              <h2>Activity</h2>
              <p>Understand every reward, pending entry and reversal.</p>
            </div>
            <span className="gw-sample-badge">Sample feed · not live</span>
          </div>
          {headline}
          <div className="gw-feed-layout">
            <Panel title="Recent sample activity">
              <ul className="gw-feed">
                {entries.slice(0, 5).map((e) => {
                  const Icon = categoryIcons[e.category];
                  return (
                    <li key={e.id}>
                      <div className="gw-feed-icon">
                        <Icon size={20} />
                      </div>
                      <div>
                        <b>
                          {e.unit === 'points'
                            ? `${e.amount} Points`
                            : money(e.amount)}
                        </b>
                        <p>{e.activity}</p>
                        <span
                          className={`gw-status gw-${e.status.toLowerCase()}`}
                        >
                          {e.status}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <p className="gw-note">
                Production freshness will depend on confirmed source events and
                reconciliation.
              </p>
            </Panel>
            <ActivityLedger />
          </div>
        </TabsContent>
      </Tabs>
      <footer className="gw-footer">
        <span>
          <ShieldCheck size={14} />
          Growth rewards are separate from ticket-sale payouts.
        </span>
        <button onClick={() => setShowRules(true)}>
          Reward rules & transparency <ArrowUpRight size={13} />
        </button>
      </footer>
      {notice && (
        <div role="status" className="gw-notice">
          <Check size={20} />
          <span>{notice}</span>
          <button
            onClick={() => setNotice(null)}
            aria-label="Dismiss notification"
          >
            ×
          </button>
        </div>
      )}
      <Dialog
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <DialogContent className="gw-dialog">
          <DialogHeader>
            <DialogTitle>Review demo redemption</DialogTitle>
            <DialogDescription>
              This is a preview request. No service is booked and no real funds
              or points move.
            </DialogDescription>
          </DialogHeader>
          {selected && (
            <>
              <div className="gw-review">
                <Gift />
                <h3>{selected.name}</h3>
                <p>{selected.description}</p>
                <div>
                  <span>Sample points required</span>
                  <b>{number(selected.points)} pts</b>
                </div>
                <div>
                  <span>Available after reservation</span>
                  <b>{number(availablePoints - selected.points)} pts</b>
                </div>
                <div>
                  <span>Currency credits</span>
                  <b>Unchanged · {money(creditBalance)}</b>
                </div>
              </div>
              {redeemError && <p role="alert">{redeemError}</p>}
              <Button
                disabled={selected.points > availablePoints}
                onClick={() => {
                  if (selected.points > availablePoints) {
                    setRedeemError(
                      'Insufficient sample points. Reset demo reservations to try again.',
                    );
                    return;
                  }
                  setRequests((previous) => [...previous, selected]);
                  setNotice(
                    `Demo request recorded: ${selected.name}. ${number(selected.points)} sample points reserved; no real service booked.`,
                  );
                  setSelected(null);
                }}
              >
                Confirm demo request <ArrowRight size={15} />
              </Button>
            </>
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={showRules} onOpenChange={setShowRules}>
        <DialogContent className="gw-dialog">
          <DialogHeader>
            <DialogTitle>How Carrot Rewards could work</DialogTitle>
            <DialogDescription>
              Proposed rules for review. The final rates and terms have not been
              approved.
            </DialogDescription>
          </DialogHeader>
          {rulesContent}
        </DialogContent>
      </Dialog>
      <Dialog open={showPartnership} onOpenChange={setShowPartnership}>
        <DialogContent className="gw-dialog">
          <DialogHeader>
            <DialogTitle>Build a closer Carrot partnership</DialogTitle>
            <DialogDescription>
              Preferred and Exclusive are proposed optional programmes.
            </DialogDescription>
          </DialogHeader>
          <p>
            Benefits, eligibility, costs and commitments need to be agreed with
            Carrot. This preview does not submit an application or change your
            account.
          </p>
          <Button variant="outline" onClick={() => setShowPartnership(false)}>
            Back to levels
          </Button>
        </DialogContent>
      </Dialog>
      <Dialog open={showAcquisition} onOpenChange={setShowAcquisition}>
        <DialogContent className="gw-dialog">
          <DialogHeader>
            <DialogTitle>Grow your Carrot audience</DialogTitle>
            <DialogDescription>
              Proposed acquisition tools, separate from existing buyer Share &
              Earn links.
            </DialogDescription>
          </DialogHeader>
          <ul className="gw-checks">
            <li>
              <Check />
              Organiser referral link and QR code
            </li>
            <li>
              <Check />
              Event-specific campaign links
            </li>
            <li>
              <Check />
              Clicks → verified registrations → paid conversions
            </li>
          </ul>
          <p>
            Real organiser acquisition links need server-side tracking and
            verified signup attribution. No live link or QR code is issued by
            this preview.
          </p>
        </DialogContent>
      </Dialog>
    </div>
  );
  return (
    <div className={`gw ${standalone ? 'gw-standalone' : ''}`}>
      {standalone && (
        <aside className="gw-sidebar">
          <Link to="/growth-wallet-preview" className="gw-brand">
            <img src="/carrot_tickets_icon.png" alt="" />
            <b>
              Carrot<span>®</span>
            </b>
          </Link>
          <div className="gw-sidebar-profile">
            <span>VO</span>
            <div>
              <b>Vibes On Main</b>
              <small>Example organiser</small>
            </div>
          </div>
          <p className="gw-sidebar-label">ORGANISER GROWTH</p>
          <nav aria-label="Growth wallet navigation">
            {tabs.map(([value, label], i) => {
              const Icon = tabIcons[i];
              return (
                <button
                  key={value}
                  aria-current={tab === value ? 'page' : undefined}
                  onClick={() => navigate(value)}
                >
                  <Icon size={19} />
                  {label}
                </button>
              );
            })}
          </nav>
          <div className="gw-sidebar-promo">
            <Crown size={27} />
            <h3>
              Make the next one
              <br />
              even bigger.
            </h3>
            <p>Explore the rewards that grow with your events.</p>
            <button onClick={() => navigate('levels')}>
              Explore levels <ArrowRight size={14} />
            </button>
          </div>
          <Link className="gw-back" to="/login">
            Open Carrot dashboard <ArrowUpRight size={14} />
          </Link>
          <span className="gw-sidebar-foot">DESIGN PREVIEW · DEC 2026</span>
        </aside>
      )}
      {body}
    </div>
  );
}
