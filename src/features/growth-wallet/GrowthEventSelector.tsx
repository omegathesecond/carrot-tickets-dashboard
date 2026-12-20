import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api";
import { Button } from "@/components/ui/button";
import type { GrowthSearchEvent } from "@/types/growthWallet";

/** Cross-organizer search: mount only for a confirmed Super Admin. */
export function GrowthEventSelector({ selected, onSelect }: {
  selected: GrowthSearchEvent | null;
  onSelect: (event: GrowthSearchEvent | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ["growth-wallet", "event-search", search, page],
    queryFn: () => apiClient.growthWallet.searchEvents(search, page),
    enabled: open,
    retry: false,
  });
  return <section className="gw-event-selector" aria-label="Growth Wallet event filter">
    <div className="gw-event-selector-heading">
      <div><strong>{selected ? selected.name : "All Events"}</strong>{selected && <p>{(selected.vendorId?.businessName || "Organizer unavailable")} · {selected.eventId || selected._id}</p>}</div>
      <div><Button variant="outline" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="growth-event-search">{open ? "Close event search" : "Choose event"}</Button>{selected && <Button variant="outline" onClick={() => { onSelect(null); setOpen(false); }}>Reset to All Events</Button>}</div>
    </div>
    {open && <div id="growth-event-search">
      <label>Search events<input className="gw-event-search-input" value={search} maxLength={100} onChange={event => { setSearch(event.target.value); setPage(1); }} placeholder="Event name, event ID or organizer" /></label>
      {query.isPending ? <p role="status">Loading events…</p> : query.isError ? <div role="alert"><p>Could not load events: {query.error.message}</p><Button variant="outline" onClick={() => query.refetch()}>Retry event search</Button></div> : <>
        {query.data.events.length === 0 ? <p>No events found.</p> : <ul className="gw-event-results">{query.data.events.map(event => <li key={event._id}><button type="button" onClick={() => { onSelect(event); setOpen(false); }}>
          {event.posterUrl && <img src={event.posterUrl} alt="" />}
          <span><strong>{event.name}</strong><span>{(event.vendorId?.businessName || "Organizer unavailable")} · {event.eventId || event._id}</span><span>{new Date(event.eventDate).toLocaleDateString()} · {event.venue}</span><span>{event.status} · {event.currency}</span></span>
        </button></li>)}</ul>}
        <div className="gw-event-pages"><Button variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button><span>Page {page}</span><Button variant="outline" disabled={!query.data.hasMore} onClick={() => setPage(page + 1)}>Next</Button></div>
      </>}
    </div>}
  </section>;
}
