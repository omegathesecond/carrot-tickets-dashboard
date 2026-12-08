import { useMutation } from '@tanstack/react-query';
import { Download, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { apiClient } from '@/lib/api';
import { Button } from '@/components/ui/button';

export function AttendeeListDownload({ id }: { id: string }) {
  const { user } = useAuth();
  const download = useMutation({
    mutationFn: () => apiClient.downloadStatement(`/tickets/events/${id}/attendees.csv`, `attendees-${id}.csv`),
    onError: (error: Error) => toast.error(error.message || 'Failed to download attendee list'),
  });
  if (!user?.isSuperAdmin && !user?.permissions?.includes('tickets:export_attendees')) return null;
  return <Button variant="outline" disabled={download.isPending} onClick={() => download.mutate()}>
    {download.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
    Download attendee list
  </Button>;
}
