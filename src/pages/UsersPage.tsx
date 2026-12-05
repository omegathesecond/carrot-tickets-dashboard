import { useEffect, useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { Users, UserPlus, CalendarDays, Ticket } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { apiClient } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StatsCard } from '@/components/ui/stats-card';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { formatCurrency } from '@/lib/chartColors';
import { TablePagination } from '@/components/TablePagination';

const PAGE_SIZE = 25;

function formatDate(value: string | null): string {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function UsersPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const moderators = useQuery({ queryKey: ['feedModerators'], queryFn: () => apiClient.feedModerators.list(), enabled: !!user?.isSuperAdmin });
  const updateModerator = useMutation({ mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) => apiClient.feedModerators.set(id, enabled),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['feedModerators'] }),
    onError: (error: Error) => toast.error(error.message),
  });
  const [staffSearch, setStaffSearch] = useState('');
  const [candidateSearch, setCandidateSearch] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setCandidateSearch(staffSearch.trim()), 350);
    return () => clearTimeout(timer);
  }, [staffSearch]);
  const candidates = useQuery({ queryKey: ['feedModeratorCandidates', candidateSearch], queryFn: () => apiClient.feedModerators.search(candidateSearch), enabled: !!user?.isSuperAdmin && candidateSearch.length >= 2 && candidateSearch.length <= 100 });
  const updateCandidate = useMutation({ mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) => apiClient.feedModerators.setCandidate(id, enabled),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['feedModeratorCandidates'] }); queryClient.invalidateQueries({ queryKey: ['feedModerators'] }); },
    onError: (error: Error) => toast.error(error.message),
  });
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  // Debounce the search box so we don't refetch on every keystroke, and reset
  // to page 1 whenever the query changes.
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  const { data: analytics, isLoading: analyticsLoading } = useQuery({
    queryKey: ['userAnalytics'],
    queryFn: () => apiClient.users.analytics(),
  });

  const { data: usersData, isLoading: usersLoading } = useQuery({
    queryKey: ['users', search, page],
    queryFn: () => apiClient.users.list({ search, page, limit: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });

  const signupSeries = useMemo(
    () =>
      (analytics?.signups ?? []).map((s) => ({
        date: new Date(s.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
        count: s.count,
      })),
    [analytics],
  );

  const users = usersData?.users ?? [];
  const pagination = usersData?.pagination;

  return (
    <div className="p-4 md:p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Users</h1>
        <p className="text-sm text-slate-500">Everyone who has signed up on Carrot Tickets.</p>
      </div>

      {user?.isSuperAdmin && <Card><CardHeader><CardTitle>Feed moderation</CardTitle></CardHeader><CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">Allow selected staff to hide posts from Home and Discover.</p>
        <Input aria-label="Search users" placeholder="Search users by name, username, email or phone" value={staffSearch} onChange={e => setStaffSearch(e.target.value)} />
        {staffSearch.trim().length < 2 && <p>Enter at least 2 characters to search users.</p>}
        {staffSearch.trim().length > 100 && <p role="alert">Search must be at most 100 characters.</p>}
        {staffSearch.trim().length >= 2 && staffSearch.trim() !== candidateSearch && <p>Searching users…</p>}
        {candidateSearch === staffSearch.trim() && candidates.isFetching && <p>Searching users…</p>}
        {candidateSearch === staffSearch.trim() && candidates.isError && <p role="alert">Could not search users. Please try again.</p>}
        {candidateSearch === staffSearch.trim() && candidates.isSuccess && !candidates.isFetching && candidates.data.length === 0 && <p>No users match your search.</p>}
        {candidateSearch === staffSearch.trim() && candidates.data?.map(person => <label key={person.id} className="flex items-center justify-between gap-3 text-sm">
          <span>{person.name || person.username || person.email || person.phone} {person.username ? `(@${person.username})` : ''}</span>
          <input type="checkbox" aria-label={`Allow ${person.name || person.username || person.email || person.phone} to hide posts`} checked={person.enabled} disabled={updateCandidate.isPending} onChange={e => updateCandidate.mutate({ id: person.id, enabled: e.target.checked })} />
        </label>)}
        <p className="text-sm font-medium">Staff and granted user permissions</p>
        {moderators.isLoading && <p>Loading staff…</p>}
        {moderators.isError && <p role="alert">Could not load staff permissions.</p>}
        <div className="max-h-64 overflow-auto space-y-2">{moderators.data?.map(person => <label key={`${person.kind}:${person.id}`} className="flex items-center justify-between gap-3 text-sm">
          <span>{person.name || person.username || person.email || person.phone} {person.email || person.phone ? `(${person.email || person.phone})` : ''}</span>
          <input type="checkbox" aria-label={`Allow ${person.name} to hide posts`} checked={person.enabled} disabled={updateModerator.isPending || updateCandidate.isPending} onChange={e => person.kind === 'buyer' ? updateCandidate.mutate({ id: person.id, enabled: e.target.checked }) : updateModerator.mutate({ id: person.id, enabled: e.target.checked })} />
        </label>)}</div>
      </CardContent></Card>}
      {/* KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Total users"
          value={analyticsLoading ? '—' : (analytics?.totalUsers ?? 0).toLocaleString()}
          description="Registered accounts"
          icon={Users}
          gradient="from-orange-500 to-orange-600"
        />
        <StatsCard
          title="New this week"
          value={analyticsLoading ? '—' : (analytics?.newThisWeek ?? 0).toLocaleString()}
          description="Signed up in the last 7 days"
          icon={UserPlus}
          gradient="from-amber-500 to-amber-600"
        />
        <StatsCard
          title="New this month"
          value={analyticsLoading ? '—' : (analytics?.newThisMonth ?? 0).toLocaleString()}
          description="Signed up in the last 30 days"
          icon={CalendarDays}
          gradient="from-orange-400 to-amber-500"
        />
        <StatsCard
          title="Active buyers"
          value={analyticsLoading ? '—' : (analytics?.activeBuyers ?? 0).toLocaleString()}
          description="Users with at least one purchase"
          icon={Ticket}
          gradient="from-amber-600 to-orange-700"
        />
      </div>

      {/* Signups over time */}
      <Card>
        <CardHeader>
          <CardTitle>Signups over time</CardTitle>
        </CardHeader>
        <CardContent>
          {analyticsLoading ? (
            <p className="text-sm text-slate-500 py-8 text-center">Loading…</p>
          ) : signupSeries.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">No signups in the last 30 days yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={signupSeries} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <Tooltip />
                <Line type="monotone" dataKey="count" name="Signups" stroke="#f97316" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Users table */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle>All users</CardTitle>
          <Input
            placeholder="Search by name, phone or email…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="sm:max-w-xs"
          />
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead>Last active</TableHead>
                  <TableHead className="text-right">Tickets</TableHead>
                  <TableHead className="text-right">Spent</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {usersLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-slate-500 py-8">Loading…</TableCell>
                  </TableRow>
                ) : users.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-slate-500 py-8">
                      {search ? 'No users match your search.' : 'No users yet.'}
                    </TableCell>
                  </TableRow>
                ) : (
                  users.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell className="font-medium">{u.name || '—'}</TableCell>
                      <TableCell className="font-mono text-sm">{u.phone || u.email || '—'}</TableCell>
                      <TableCell>{formatDate(u.createdAt)}</TableCell>
                      <TableCell>{formatDate(u.lastLoginAt)}</TableCell>
                      <TableCell className="text-right">{u.ticketsBought}</TableCell>
                      <TableCell className="text-right">{formatCurrency(u.totalSpent)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <TablePagination
            page={pagination?.page ?? page}
            totalPages={pagination?.totalPages ?? 0}
            total={pagination?.total ?? 0}
            itemLabel="user"
            onPageChange={setPage}
            busy={usersLoading}
          />
        </CardContent>
      </Card>
    </div>
  );
}
