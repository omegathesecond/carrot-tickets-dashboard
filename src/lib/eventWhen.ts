import { formatTicketDateTime } from './ticketReceipt';

/** Event start and end are stored instants; the event date is only a date marker. */
interface EventWhen {
  eventDate: string;
  startTime: string;
  endTime: string;
  isMultiDay?: boolean;
}

export function formatEventDateTimeRange(event: EventWhen): string {
  return formatTicketDateTime(event.startTime, event.endTime);
}

export function formatEventStartsEnds(event: EventWhen): { starts: string; ends: string } {
  const formatInstant = (value: string): string => {
    const date = new Date(value);
    if (!value || Number.isNaN(date.getTime())) return 'Event date and time unavailable';
    return new Intl.DateTimeFormat('en-GB', {
      day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
      timeZone: 'Africa/Mbabane',
    }).format(date);
  };
  return { starts: formatInstant(event.startTime), ends: formatInstant(event.endTime) };
}
