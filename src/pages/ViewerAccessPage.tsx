import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { canManageAccess } from '@/lib/permissions';
import { apiClient } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

const sections = ['dashboard', 'reports', 'events', 'applications', 'attendance', 'ticket_sales', 'financial'];
const label = (s: string) => s.replace('_', ' ').replace(/^./, c => c.toUpperCase());
export function ViewerAccessPage() {
  const { user } = useAuth();
  const [adminOwner, setAdminOwner] = useState('');
  const ownerId = user?.isSuperAdmin ? adminOwner : user?.vendorId || user?._id || '';
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(query.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [query]);
  const [buyer, setBuyer] = useState<{ id: string; type: 'buyer' | 'vendor'; name: string | null; username: string | null } | null>(null);
  const [expiresAt, setExpiresAt] = useState('');
  const [allEvents, setAllEvents] = useState(false);
  const [eventIds, setEventIds] = useState<string[]>([]);
  const [selectedSections, setSelectedSections] = useState<string[]>([]);
  const qc = useQueryClient();
  const grants = useQuery({ queryKey: ['viewer-grants', ownerId], queryFn: () => apiClient.viewerAccess.list(ownerId), enabled: !!ownerId && canManageAccess(user) });
  const results = useQuery({ queryKey: ['viewer-search', ownerId, search], queryFn: () => apiClient.viewerAccess.search(ownerId, search), enabled: !!ownerId && search.length >= 2 && canManageAccess(user) });
  const events = useQuery({ queryKey: ['viewer-events', ownerId], enabled: !!ownerId && canManageAccess(user), queryFn: () => apiClient.viewerAccess.events(ownerId) });
  const invalidate = () => qc.invalidateQueries({ queryKey: ['viewer-grants', ownerId] });
  const invite = useMutation({ mutationFn: () => apiClient.viewerAccess.invite(ownerId, { ...(buyer!.type === 'vendor' ? { recipientVendorId: buyer!.id } : { buyerId: buyer!.id }), allEvents, eventIds: allEvents ? [] : eventIds, sections: selectedSections, ...(expiresAt ? { expiresAt: new Date(expiresAt).toISOString() } : {}) }), onSuccess: () => { toast.success('Invitation sent'); setBuyer(null); void invalidate(); }, onError: (e: Error) => toast.error(e.message) });
  const revoke = useMutation({ mutationFn: (id: string) => apiClient.viewerAccess.revoke(ownerId, id), onSuccess: () => { toast.success('Access revoked'); void invalidate(); }, onError: (e: Error) => toast.error(e.message) });
  if (!canManageAccess(user)) return <div className="p-6">You do not have permission to manage dashboard access.</div>;
  const toggle = (id: string, values: string[], set: (v: string[]) => void) => set(values.includes(id) ? values.filter(v => v !== id) : [...values, id]);
  return <main className="p-6 max-w-3xl space-y-6"><div><h1 className="text-2xl font-bold">Manage dashboard access</h1><p className="text-muted-foreground">Invite an existing Carrot user to view selected information. Viewers cannot make changes.</p></div>
    {user?.isSuperAdmin && <label className="block space-y-1">Organizer ID<Input value={adminOwner} onChange={e => { setAdminOwner(e.target.value); setEventIds([]); setBuyer(null); setAllEvents(false); setSelectedSections([]); }} placeholder="Organizer ID" /></label>}
    {ownerId && <><section className="rounded-lg border p-5 space-y-4"><h2 className="font-semibold">Invite a viewer</h2><Input aria-label="Search users" value={query} onChange={e => { setQuery(e.target.value); setBuyer(null); }} placeholder="Search users or organizers by name or username" />
      {query.trim().length >= 2 && query.trim() === search && results.isError && <p role="alert">Could not search users: {results.error.message}</p>}{query.trim().length >= 2 && query.trim() === search && results.data && <div className="space-y-1">{results.data.people.length === 0 && <p>No users found.</p>}{results.data.people.map(person => <button type="button" className="flex w-full items-center gap-3 text-left rounded border p-2" aria-pressed={buyer?.id === person.id && buyer?.type === person.type} key={`${person.type}:${person.id}`} onClick={() => setBuyer(person)}>{person.avatarUrl && <img src={person.avatarUrl} alt="" className="h-10 w-10 rounded-full object-cover" />}<span>{person.name || person.username || person.id}<span className="block text-xs text-muted-foreground">{person.type === 'vendor' ? 'Organizer' : 'User'}</span>{person.username && person.name && <span className="block text-sm text-muted-foreground">@{person.username}</span>}</span>{buyer?.id === person.id && buyer?.type === person.type ? ' ✓' : ''}</button>)}</div>}
      <fieldset><legend className="font-medium">Events</legend><label className="block"><input type="checkbox" checked={allEvents} onChange={e => { setAllEvents(e.target.checked); setEventIds([]); }} /> All current and future events</label>{events.isError && <p role="alert">Could not load events: {events.error.message}</p>}{!allEvents && events.data?.map(event => <label key={event._id} className="block"><input type="checkbox" checked={eventIds.includes(event._id)} onChange={() => toggle(event._id, eventIds, setEventIds)} /> {event.name}</label>)}</fieldset>
      <label className="block space-y-1">Expires (optional)<Input type="datetime-local" value={expiresAt} onChange={e => setExpiresAt(e.target.value)} /></label><fieldset><legend className="font-medium">Sections</legend>{sections.map(s => <label key={s} className="block"><input type="checkbox" checked={selectedSections.includes(s)} onChange={() => toggle(s, selectedSections, setSelectedSections)} /> {label(s)}</label>)}</fieldset><Button disabled={!buyer || (!allEvents && !eventIds.length) || !selectedSections.length || invite.isPending} onClick={() => invite.mutate()}>Send invitation</Button></section>
      <section className="rounded-lg border p-5 space-y-3"><h2 className="font-semibold">Invitations and access</h2>{grants.isLoading && <p>Loading…</p>}{grants.isError && <p role="alert">Could not load access: {grants.error.message}</p>}{grants.data?.length === 0 && <p>No invitations yet.</p>}{grants.data?.map(g => <div key={g._id} className="flex justify-between gap-4 border-t pt-3"><div><p>{g.buyer?.name || g.buyer?.username || `User ${g.buyerId}`} · {g.status}</p><p className="text-sm text-muted-foreground">{g.allEvents ? 'All events' : `${g.eventIds.length} selected events`} · {g.sections.map(label).join(', ')}{g.expiresAt && ` · Expires ${new Date(g.expiresAt).toLocaleString()}`}</p></div>{(g.status === 'invited' || g.status === 'accepted') && <Button variant="outline" disabled={revoke.isPending} onClick={() => { if (window.confirm('Revoke this viewer’s access?')) revoke.mutate(g._id); }}>Revoke</Button>}</div>)}</section></>}
  </main>;
}
