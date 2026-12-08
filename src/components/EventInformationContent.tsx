import { CardContent } from '@/components/ui/card';
import { Calendar, Clock, FileText, MapPin, Type, Users } from 'lucide-react';
import { EVENT_CATEGORY_LABELS } from '@/constants/eventCategories';
import { formatEventStartsEnds } from '@/lib/eventWhen';
import type { Event } from '@/types';

type InformationEvent = Pick<Event, 'name' | 'venue' | 'eventLocation' | 'category' | 'eventDate' | 'startTime' | 'endTime' | 'isMultiDay' | 'description'>;

export function EventInformationContent({ event, totalCapacity }: { event: InformationEvent; totalCapacity: number }) {
  const { starts: eventStarts, ends: eventEnds } = formatEventStartsEnds(event);
  return (
              <CardContent className="divide-y divide-slate-100">
                {/* Event Name — full width */}
                <div className="pb-4 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-slate-500">
                    <Type className="h-3.5 w-3.5" />
                    Event Name
                  </div>
                  <div className="text-base font-semibold text-slate-900 break-words">{event.name}</div>
                </div>

                {/* Venue + Capacity — side by side on larger screens, stacked on mobile */}
                <div className="py-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-slate-500">
                      <MapPin className="h-3.5 w-3.5" />
                      Venue
                    </div>
                    <div className="text-sm text-slate-900 break-words">{event.venue}</div>
                    <p className="text-sm text-slate-500">{event.eventLocation ? `Map: ${event.eventLocation.lat}, ${event.eventLocation.lng}` : 'Event location unavailable'}</p>
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-slate-500">
                      <Users className="h-3.5 w-3.5" />
                      Capacity
                    </div>
                    <div className="text-sm text-slate-900">{totalCapacity.toLocaleString()}</div>
                  </div>
                </div>

                {/* Category — surfaces the organizer's pick in the admin review view too */}
                <div className="py-4 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-slate-500">
                    <Type className="h-3.5 w-3.5" />
                    Category
                  </div>
                  <div className="text-sm text-slate-900">
                    {event.category ? (EVENT_CATEGORY_LABELS[event.category] ?? event.category) : '—'}
                  </div>
                </div>

                {/* Date and Time — spelled-out Starts/Ends pair */}
                <div className="py-4 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-slate-500">
                    <Calendar className="h-3.5 w-3.5" />
                    Date and Time
                  </div>
                  <div className="space-y-0.5 text-sm text-slate-900">
                    <div className="flex items-start gap-1.5">
                      <Clock className="h-3.5 w-3.5 mt-0.5 text-slate-400 shrink-0" />
                      <span><span className="font-medium">Starts:</span> {eventStarts}</span>
                    </div>
                    <div className="flex items-start gap-1.5">
                      <Clock className="h-3.5 w-3.5 mt-0.5 text-slate-400 shrink-0" />
                      <span><span className="font-medium">Ends:</span> {eventEnds}</span>
                    </div>
                  </div>
                </div>

                {/* Description — full width */}
                {event.description && (
                  <div className="pt-4 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-slate-500">
                      <FileText className="h-3.5 w-3.5" />
                      Description
                    </div>
                    <p className="text-sm text-slate-700 whitespace-pre-wrap break-words">{event.description}</p>
                  </div>
                )}
              </CardContent>
  );
}
