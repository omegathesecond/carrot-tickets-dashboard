import {RegistrationAttendees,registrationInput} from '@/registration/RegistrationAttendees';
import {validateAnswers,type Answers} from '@/registration/form';
import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PhoneInput } from '@/components/PhoneInput';
import { TicketSuccessDialog } from '@/components/TicketSuccessDialog';
import { toast } from 'sonner';
import type { SellTicketsRequest, SellTicketsResponse, TicketRecipient } from '@/types';
import { formatMoney } from '@/lib/currency';
import type { SaleData, SaleTicketRecipient } from '@/lib/saleData';
import { MAX_RECIPIENT_ROWS } from '@/lib/ticketRecipients';
import { saveBlob } from '@/lib/ticketDownloads';
import { paymentLabel } from '@/lib/payment';
import { userDisplayName } from '@/lib/userName';
import { useAuth } from '@/contexts/AuthContext';
import { GeneratedTicketHistory } from '@/components/GeneratedTicketHistory';

export function TicketSalesPage() {
  const [formData, setFormData] = useState<Partial<SellTicketsRequest>>({
    paymentMethod: 'cash',
  });
  // tier id -> quantity. Box-office staff regularly ring up several tiers for
  // one customer; making that one sale means one payment and one receipt.
  const [registrationAnswers,setRegistrationAnswers]=useState<Answers[]>([]);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [successDialogOpen, setSuccessDialogOpen] = useState(false);
  const [saleData, setSaleData] = useState<SaleData | null>(null);
  // Optional: name who each individual ticket is for, before payment. Leaving
  // this untouched must produce a request byte-identical to today's — see
  // recipientsForLine.
  const [assigning, setAssigning] = useState(false);
  // Keyed by "<ticketTypeId>:<index>" so a cart change cannot shuffle entries
  // onto the wrong ticket.
  const [recipients, setRecipients] = useState<Record<string, TicketRecipient>>({});
  // Bumped on every completed sale and used as the buyer PhoneInput's `key`.
  // A new sale is a new customer — PhoneInput deliberately keeps its chosen
  // country when the number is cleared (so mid-entry backspacing doesn't yank
  // the country out from under the operator), but that means the country
  // survives a plain state reset too. Forcing a remount is the only way to
  // get a clean slate between sales without touching that intentional
  // behaviour. The per-ticket recipient PhoneInputs don't need this: they
  // live inside `assigning && cartQuantity > 0`, both of which are reset to
  // false/0 on success, so that whole subtree unmounts and remounts fresh
  // next time regardless of key reuse.
  const [saleNonce, setSaleNonce] = useState(0);
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const { data: eventsData } = useQuery({
    queryKey: ['publishedEvents'],
    queryFn: () => apiClient.events.getEvents({ status: 'published', limit: 100 }),
  });

  // Payment methods come from the same config the rest of the app uses, so
  // they stay consistent (e.g. Keshless Wallet only shows if it's enabled).
  const { data: paymentSettings } = useQuery({
    queryKey: ['paymentMethodSettings'],
    queryFn: () => apiClient.settings.getPaymentMethods(),
  });

  // The organizer sell endpoint supports cash + Keshless Wallet; show whichever
  // are enabled in settings.
  const methods: { value: 'cash' | 'keshless_wallet'; label: string }[] = [
    ...(paymentSettings?.cashEnabled !== false ? [{ value: 'cash' as const, label: 'Cash' }] : []),
    ...(paymentSettings?.keshlessWalletEnabled ? [{ value: 'keshless_wallet' as const, label: 'Keshless Wallet' }] : []),
  ];

  // Keep the selected method valid as settings load.
  useEffect(() => {
    if (methods.length && !methods.some((m) => m.value === formData.paymentMethod)) {
      setFormData((f) => ({ ...f, paymentMethod: methods[0].value }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paymentSettings]);

  const selectedEvent = eventsData?.data?.find(e => e._id === formData.eventId);
  const tiers = selectedEvent?.ticketTypes ?? [];
  const cartLines = tiers
    .filter((t) => (cart[t._id!] ?? 0) > 0)
    .map((t) => ({ ticketTypeId: t._id!, quantity: cart[t._id!]!, tier: t }));
  const cartQuantity = cartLines.reduce((sum, l) => sum + l.quantity, 0);
  const registrationCartKey=JSON.stringify([formData.eventId,cart]);
  useEffect(()=>{setRegistrationAnswers([]);},[registrationCartKey,saleNonce]);
  const cartTotal = cartLines.reduce((sum, l) => sum + l.tier.price * l.quantity, 0);

  const setTierQty = (tierId: string, qty: number) =>
    setCart((c) => {
      const next = { ...c };
      if (qty > 0) next[tierId] = qty; else delete next[tierId];
      return next;
    });

  // A box-office operator typing into a field then backspacing it clear
  // (ordinary typo correction) leaves the key set to '' rather than removing
  // it. Drop empty-after-trim fields entirely: the API applies
  // `entry.recipient?.name ?? customerName`, and '' is not nullish, so a
  // surviving empty string would blank the ticket instead of falling back to
  // the buyer. An entry with nothing left becomes `{}` so the trailing-trim
  // below still recognizes it as blank.
  const normalizeRecipient = (entry: TicketRecipient): TicketRecipient => {
    const out: TicketRecipient = {};
    if (entry.name?.trim()) out.name = entry.name.trim();
    if (entry.phone?.trim()) out.phone = entry.phone.trim();
    if (entry.email?.trim()) out.email = entry.email.trim();
    return out;
  };

  // Sparse and trimmed: a ticket with no entry falls back to the buyer, and
  // trailing blanks carry no meaning, so an untouched or partially-filled
  // section sends nothing — the request body stays byte-identical to today's.
  const recipientsForLine = (ticketTypeId: string, quantity: number): TicketRecipient[] | undefined => {
    const entries = Array.from({ length: quantity }, (_, i) =>
      normalizeRecipient(recipients[`${ticketTypeId}:${i}`] ?? {})
    );
    while (entries.length && Object.keys(entries[entries.length - 1]!).length === 0) entries.pop();
    return entries.length ? entries : undefined;
  };

  const sellMutation = useMutation({
    mutationFn: (data: SellTicketsRequest) => apiClient.sales.sellTickets(data),
    onSuccess: (response: SellTicketsResponse) => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['generated-ticket-history'] });

      // The API answers with the minted tickets, each carrying its own
      // recipient (the till's entry, or the buyer when none was given).
      const minted: Record<string, SaleTicketRecipient> = {};
      for (const t of response.tickets) {
        const id = t.ticketId || t._id;
        const entry: SaleTicketRecipient = {
          ...(t.customerName ? { name: t.customerName } : {}),
          ...(t.customerPhone ? { phone: t.customerPhone } : {}),
          ...(t.customerEmail ? { email: t.customerEmail } : {}),
        };
        if (id && Object.keys(entry).length) minted[id] = entry;
      }

      // Everything the success dialog, the printed receipt and the SMS need.
      const dialogData: SaleData = {
        saleId: response.sale._id,
        eventName: selectedEvent?.name || '',
        // startTime is the authoritative instant; eventDate is a date-only
        // marker at midnight UTC, so a clock read off it prints 2:00 AM.
        eventDate: selectedEvent?.startTime,
        eventEndTime: selectedEvent?.endTime,
        venue: selectedEvent?.venue,
        // A basket has several tiers; name them all rather than just one.
        ticketTypeName: cartLines.map((l) => `${l.quantity} × ${l.tier.name}`).join(', '),
        // Only a single-tier basket has one unit price — see SaleData.
        unitPrice: cartLines.length === 1 ? cartLines[0]!.tier.price : undefined,
        customerName: formData.customerName || '',
        customerPhone: formData.customerPhone || '',
        quantity: cartQuantity,
        totalAmount: cartTotal,
        // How the sale was actually recorded, not what the form last held.
        paymentMethod: paymentLabel(response.sale.paymentMethod),
        operatorName: userDisplayName(user),
        currency: selectedEvent?.currency ?? 'SZL',
        ticketIds: response.tickets.map((t) => t.ticketId || t._id),
        tickets: response.tickets,
        // Who each minted ticket actually went to, so the dialog's rows open
        // pre-filled instead of making the operator retype Thandi/Sipho/Bongi
        // from memory in the right order.
        ...(Object.keys(minted).length ? { ticketRecipients: minted } : {}),
      };

      setSaleData(dialogData);
      setSuccessDialogOpen(true);
      setFormData({ paymentMethod: 'cash' });
      setCart({});
      setRecipients({});
      setAssigning(false);
      setSaleNonce((n) => n + 1);
    },
    onError: (error: any) => toast.error(error.message),
  });

  // Collapsing the panel DISCARDS what was typed into it. Leaving `recipients`
  // behind meant an operator who opened the section, typed a name, thought
  // better of it and collapsed the section still minted that ticket to the
  // abandoned recipient — with nothing on screen showing it.
  const toggleAssigning = () => {
    if (assigning) setRecipients({});
    setAssigning(!assigning);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.eventId || !formData.customerName || !formData.customerPhone) {
      toast.error('Please fill all required fields');
      return;
    }
    if (cartQuantity === 0) {
      toast.error('Add at least one ticket');
      return;
    }
    const registration=registrationInput(selectedEvent?.registrationForm,cartLines,registrationAnswers);
    try {if(registration)for(const attendee of registration.attendees)validateAnswers(selectedEvent!.registrationForm!,attendee.answers);}
    catch(error){toast.error((error as Error).message);return;}
    sellMutation.mutate({
      registration,
      ...formData,
      items: cartLines.map((l) => {
        const lineRecipients = recipientsForLine(l.ticketTypeId, l.quantity);
        return {
          ticketTypeId: l.ticketTypeId,
          quantity: l.quantity,
          ...(lineRecipients ? { recipients: lineRecipients } : {}),
        };
      }),
    } as SellTicketsRequest);
  };

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Complimentary / Sell Tickets</h1>
        <p className="text-slate-600">Process ticket sales for your events</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Sales Form</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label>Select Event</Label>
                <SearchableSelect
                  value={formData.eventId}
                  onValueChange={(v) => {
                    setFormData({ ...formData, eventId: v });
                    setCart({});
                    // The basket is gone, so the people it was being
                    // assigned to are too — otherwise re-picking an event
                    // reopens the panel pre-filled with the PREVIOUS
                    // customer's names and phone numbers.
                    setRecipients({});
                    setAssigning(false);
                  }}
                  options={(eventsData?.data || []).map((event) => ({
                    value: event._id,
                    label: `${event.name} - ${event.venue}`,
                  }))}
                  placeholder="Choose an event"
                  searchPlaceholder="Search events…"
                  emptyText="No events found"
                />
              </div>

              {selectedEvent && (
                <div className="space-y-2">
                  <Label>Tickets</Label>
                  {/* A quantity per tier, so one customer buying General AND
                      VIP is one sale — one payment, one receipt — instead of
                      two transactions. A sold-out tier offers no input. */}
                  <div className="rounded-md border divide-y">
                    {tiers.map((tt) => {
                      const soldOut = tt.isSoldOut || (tt.available ?? 0) <= 0;
                      const qty = cart[tt._id!] ?? 0;
                      return (
                        <div key={tt._id} className="flex items-center gap-3 p-3" data-testid={`sell-tier-${tt._id}`}>
                          <div className="min-w-0 flex-1">
                            <div className="font-medium truncate">{tt.name}</div>
                            <div className="text-sm text-slate-500">
                              {formatMoney(tt.price, selectedEvent.currency ?? 'SZL', { space: true, decimals: 0 })}
                              {soldOut ? ' · Sold out' : ` · ${tt.available} left`}
                            </div>
                          </div>
                          {qty > 0 && (
                            <div className="text-sm text-slate-600 shrink-0" data-testid="sell-tier-subtotal">
                              {formatMoney(tt.price * qty, selectedEvent.currency ?? 'SZL', { space: true, decimals: 0 })}
                            </div>
                          )}
                          <Input
                            type="number"
                            min="0"
                            max={Math.min(100, tt.available ?? 0)}
                            disabled={soldOut}
                            aria-label={`Quantity for ${tt.name}`}
                            className="w-20 shrink-0"
                            value={qty || ''}
                            placeholder="0"
                            onChange={(e) => setTierQty(tt._id!, Math.max(0, Number(e.target.value) || 0))}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <RegistrationAttendees form={selectedEvent?.registrationForm} lines={cartLines.map(l=>({...l,name:l.tier.name}))} answers={registrationAnswers} onChange={setRegistrationAnswers}/>
              {cartQuantity > 0 && (
                <div className="space-y-2">
                  <Button type="button" variant="ghost" size="sm" onClick={toggleAssigning}>
                    Assign tickets to individual people (optional)
                  </Button>
                  {assigning && (() => {
                    // One row per ticket, capped at the SAME limit the success
                    // dialog renders rows for — a recipient the till accepts
                    // but the dialog cannot show has no way to be sent.
                    const rows = cartLines.flatMap((l) =>
                      Array.from({ length: l.quantity }, (_, i) => ({ line: l, i, key: `${l.ticketTypeId}:${i}` }))
                    );
                    const shown = rows.slice(0, MAX_RECIPIENT_ROWS);
                    return (
                      <>
                        {/* The index counts across the WHOLE basket, not per
                            line — a mixed basket (General + VIP) must not
                            repeat "Recipient 1" for both tiers' first row,
                            which would collide as an aria-label. The state key
                            stays per-line ("<id>:<i>") so this numbering is
                            display-only. */}
                        {shown.map(({ line, i, key }, idx) => (
                          <div key={key} className="flex gap-2">
                            <Input
                              aria-label={`Recipient ${idx + 1} name`}
                              placeholder={`${line.tier.name} #${i + 1} name`}
                              value={recipients[key]?.name ?? ''}
                              onChange={(e) => setRecipients((r) => ({ ...r, [key]: { ...r[key], name: e.target.value } }))}
                            />
                            {/* A bare phone box silently localises a foreign
                                number — 0821234567 is stored as
                                +268821234567, routed to the Eswatini gateway,
                                and still reported as "Sent". Same country
                                picker as the buyer field below. */}
                            <PhoneInput
                              compact
                              className="flex-1"
                              value={recipients[key]?.phone ?? ''}
                              onChange={(phone) => setRecipients((r) => ({ ...r, [key]: { ...r[key], phone } }))}
                              placeholder="7612 3456"
                              inputAriaLabel={`Recipient ${idx + 1} phone`}
                              countryAriaLabel={`Recipient ${idx + 1} country code`}
                            />
                          </div>
                        ))}
                        {rows.length > shown.length && (
                          <p className="text-xs text-slate-500">
                            Showing the first {MAX_RECIPIENT_ROWS} tickets. The remaining{' '}
                            {rows.length - shown.length} go to the buyer.
                          </p>
                        )}
                      </>
                    );
                  })()}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2 min-w-0">
                  <Label>Customer Name</Label>
                  <Input
                    placeholder="Full name"
                    value={formData.customerName || ''}
                    onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                    required
                  />
                </div>
                <PhoneInput
                  key={saleNonce}
                  label="Customer Phone"
                  value={formData.customerPhone || ''}
                  onChange={(value) => setFormData({ ...formData, customerPhone: value })}
                  placeholder="78422613"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="customer-email">Customer email (optional)</Label>
                <Input id="customer-email" type="email" value={formData.customerEmail || ''} onChange={(e) => setFormData({ ...formData, customerEmail: e.target.value || undefined })} />
              </div>
              <Tabs value={formData.paymentMethod} onValueChange={(v) => setFormData({ ...formData, paymentMethod: v as any })}>
                <TabsList className={`grid w-full ${methods.length === 2 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                  {methods.map((m) => (
                    <TabsTrigger key={m.value} value={m.value}>{m.label}</TabsTrigger>
                  ))}
                </TabsList>
                <TabsContent value="keshless_wallet" className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <Label>Card Number</Label>
                    <Input
                      placeholder="Enter wallet card number"
                      value={formData.walletCardNumber || ''}
                      onChange={(e) => setFormData({ ...formData, walletCardNumber: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>PIN</Label>
                    <Input
                      type="password"
                      placeholder="Enter PIN"
                      value={formData.walletPin || ''}
                      onChange={(e) => setFormData({ ...formData, walletPin: e.target.value })}
                    />
                  </div>
                </TabsContent>
              </Tabs>

              <Button
                type="submit"
                className="w-full whitespace-normal bg-gradient-to-r from-orange-600 to-amber-600"
                disabled={sellMutation.isPending}
                size="lg"
              >
                {sellMutation.isPending ? 'Processing...' : `Generate complimentary / sell tickets`}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Order Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {selectedEvent && cartQuantity > 0 ? (
              <>
                <div className="space-y-2">
                  <div className="text-sm text-slate-600">Event</div>
                  <div className="font-medium">{selectedEvent.name}</div>
                </div>
                {/* A row per tier — a single "Ticket Type" line would show
                    only one of them once a basket can hold several. */}
                <div className="space-y-2">
                  <div className="text-sm text-slate-600">Tickets</div>
                  {cartLines.map((l) => (
                    <div key={l.ticketTypeId} className="flex justify-between gap-3 text-sm">
                      <span className="min-w-0 truncate">{l.quantity} × {l.tier.name}</span>
                      <span className="font-medium shrink-0">
                        {formatMoney(l.tier.price * l.quantity, selectedEvent.currency ?? 'SZL', { space: true, decimals: 0 })}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="space-y-2">
                  <div className="text-sm text-slate-600">Quantity</div>
                  <div className="font-medium" data-testid="summary-quantity">{cartQuantity}</div>
                </div>
                <div className="border-t pt-4">
                  <div className="flex justify-between items-center">
                    <div className="text-lg font-bold">Total</div>
                    <div className="text-2xl font-bold text-orange-600" data-testid="summary-total">
                      {formatMoney(cartTotal, selectedEvent.currency ?? 'SZL', { space: true, decimals: 0 })}
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center text-slate-500 py-8">
                Select an event and add tickets to see the summary
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <GeneratedTicketHistory />

      {/* Success Dialog */}
      {saleData && (
        <TicketSuccessDialog
          open={successDialogOpen}
          onOpenChange={setSuccessDialogOpen}
          saleData={saleData}
          sendSms={apiClient.sales.sendSaleSms}
          perTicket={{
            setRecipient: apiClient.sales.setTicketRecipient,
            send: apiClient.sales.sendTicket,
            downloadOne: async (ticketId) =>
              saveBlob(await apiClient.ticketDocs.ticketPdfBytes(ticketId), `${ticketId}.pdf`),
            downloadBundle: (ticketIds) => apiClient.ticketDocs.ticketBundlePdf(ticketIds),
            fetchOneBlob: (ticketId) => apiClient.ticketDocs.ticketPdfBytes(ticketId),
          }}
        />
      )}
    </div>
  );
}
