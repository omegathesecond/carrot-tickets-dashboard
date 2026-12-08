import { Link } from 'react-router-dom';
import { Calendar, CheckCircle, MapPin, Nfc, XCircle } from 'lucide-react';
import { CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EVENT_CATEGORY_LABELS } from '@/constants/eventCategories';
import { formatEventDateTimeRange } from '@/lib/eventWhen';
import type { Event } from '@/types';

type CardEvent = Pick<Event, '_id' | 'name' | 'posterUrl' | 'thumbnailUrl' | 'status' | 'category' | 'venue' | 'eventDate' | 'startTime' | 'endTime' | 'isMultiDay' | 'totalTicketsSold' | 'capacity' | 'ticketTypes' | 'cashlessRequestedAt' | 'cashless'>;
export function EventCardContent({ event, eventFrom, searchQuery, isAdmin }: { event: CardEvent; eventFrom: string; searchQuery: string; isAdmin: boolean }) {
  const isPublished = event.status === 'published';
  return (
                <Link
                  to={`/events/${event._id}`}
                  state={{ from: eventFrom }}
                  className="block"
                >
                  {(event.posterUrl || event.thumbnailUrl) && (
                    <div className="aspect-video w-full overflow-hidden rounded-t-lg bg-slate-100">
                      <img
                        src={event.posterUrl || event.thumbnailUrl}
                        alt={event.name}
                        className="w-full h-full object-contain"
                      />
                    </div>
                  )}
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <span className="truncate">{event.name}</span>
                      {isPublished ? (
                        <CheckCircle className="h-5 w-5 text-green-600" />
                      ) : (
                        <XCircle className="h-5 w-5 text-slate-400" />
                      )}
                    </CardTitle>
                    {searchQuery && (
                      <span className="text-sm text-slate-600">Status: {event.status.replace(/_/g, ' ')}</span>
                    )}
                    {event.category && (
                      <span className="inline-flex w-fit items-center rounded-full bg-orange-50 px-2 py-0.5 text-xs font-medium text-orange-700">
                        {EVENT_CATEGORY_LABELS[event.category] ?? event.category}
                      </span>
                    )}
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* A cashless ask is only actionable by Carrot staff, so it
                        surfaces here for them rather than in the organizer's list. */}
                    {isAdmin && event.cashlessRequestedAt && !event.cashless && (
                      <div className="flex items-center gap-1.5 text-xs font-medium text-orange-700">
                        <Nfc className="h-3.5 w-3.5" />
                        Cashless requested
                      </div>
                    )}
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center text-slate-600">
                        <MapPin className="h-4 w-4 mr-2" />
                        {event.venue}
                      </div>
                      <div className="flex items-center text-slate-600">
                        <Calendar className="h-4 w-4 mr-2" />
                        {formatEventDateTimeRange(event)}
                      </div>
                      <div className="bg-slate-50 p-3 rounded-lg">
                        <div className="text-xs text-slate-600">Tickets Sold</div>
                        <div className="text-2xl font-bold text-slate-900">
                          {event.totalTicketsSold || 0} / {event.capacity || event.ticketTypes.reduce((sum, tt) => sum + tt.quantity, 0)}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Link>
  );
}
