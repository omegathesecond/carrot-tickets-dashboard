import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
// Defensive readers: the scans endpoint populates the event into `eventId` and
// the ticket into `ticketId`, and exposes a normalized `status`. Fall back
// gracefully across shapes so the table renders regardless of populate state.
const scanEventName = (s: any): string => s.event?.name || s.eventId?.name || 'N/A';
const scanTicketCode = (s: any): string => {
  if (s.ticketId && typeof s.ticketId === 'object') return s.ticketId.ticketId || '—';
  return s.ticket?.ticketId || '—';
};
const scanStatus = (s: any): 'success' | 'failed' =>
  s.status || (s.scanResult === 'success' ? 'success' : 'failed');
const scanTime = (s: any): string => format(new Date(s.scannedAt || s.createdAt), 'HH:mm:ss');

export function ScanTable({ scans }: { scans: any[] }) {
  return (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Time</TableHead>
                  <TableHead>Ticket ID</TableHead>
                  <TableHead>Event</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {scans.length > 0 ? (
                  scans.map((scan: any) => (
                    <TableRow key={scan._id}>
                      <TableCell className="text-sm">{scanTime(scan)}</TableCell>
                      <TableCell className="font-mono text-xs">{scanTicketCode(scan)}</TableCell>
                      <TableCell>{scanEventName(scan)}</TableCell>
                      <TableCell>
                        <Badge variant={scanStatus(scan) === 'success' ? 'default' : 'destructive'}>
                          {scanStatus(scan)}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-slate-500 py-8">
                      No scans found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
  );
}
