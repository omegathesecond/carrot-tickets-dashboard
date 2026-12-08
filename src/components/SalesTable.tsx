import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { channelLabel, channelSource } from '@/lib/channel';
import { paymentLabel } from '@/lib/payment';
import { formatMoney } from '@/lib/currency';
import type { TicketSale, Event } from '@/types';

type SalesRow = Omit<Pick<TicketSale, '_id' | 'createdAt' | 'customerName' | 'customerPhone' | 'quantity' | 'totalAmount' | 'currency' | 'settlementCurrency' | 'amountCharged' | 'paymentMethod' | 'paymentStatus' | 'channel' | 'resellerId' | 'hubId'>, never> & { event?: Pick<Event, 'name' | 'currency'> };
export function SalesTable({ sales }: { sales: SalesRow[] }) {
  return (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Event</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Where Bought</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sales.length > 0 ? (
                  sales.map((sale) => (
                    <TableRow key={sale._id}>
                      <TableCell>{format(new Date(sale.createdAt), 'PPp')}</TableCell>
                      <TableCell>
                        <div className="font-medium">{sale.customerName}</div>
                        <div className="text-sm text-slate-600">{sale.customerPhone}</div>
                      </TableCell>
                      <TableCell>{sale.event?.name || 'N/A'}</TableCell>
                      <TableCell>{sale.quantity}</TableCell>
                      <TableCell className="font-medium">
                        {formatMoney(sale.totalAmount, sale.currency ?? sale.event?.currency ?? 'SZL', { space: true, decimals: 0 })}
                        {sale.settlementCurrency && sale.settlementCurrency !== (sale.currency ?? sale.event?.currency ?? 'SZL') && (
                          <div className="text-xs font-normal text-slate-500">
                            settled {formatMoney(sale.amountCharged ?? sale.totalAmount, sale.settlementCurrency, { space: true, decimals: 0 })}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={sale.paymentMethod === 'cash' ? 'secondary' : 'default'}>
                          {paymentLabel(sale.paymentMethod)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            sale.paymentStatus === 'completed' || sale.paymentStatus === 'paid'
                              ? 'default'
                              : 'destructive'
                          }
                        >
                          {sale.paymentStatus}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{channelLabel(sale.channel)}</Badge>
                        {channelSource(sale) && (
                          <div className="text-xs text-slate-500">{channelSource(sale)}</div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center text-slate-500 py-8">
                      No sales found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
  );
}
