import { saveBlob } from '@/lib/ticketDownloads';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiClient } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { RegistrationFields } from '@/registration/RegistrationFields';
import { emptyForm, usutuForm, validateForm, type RegistrationForm, type RegistrationField, type Answers, type FieldType } from '@/registration/form';
import type { Event } from '@/types';
export function EventRegistrationTab({ eventId, event }: {
    eventId: string;
    event: Event;
}) {
    const cache = useQueryClient();
    const [draft, setDraft] = useState<RegistrationForm | null>(null);
    const [preview, setPreview] = useState(false);
    const [previewAnswers, setPreviewAnswers] = useState<Answers>({});
    const [page, setPage] = useState(1);
    const [exporting, setExporting] = useState(false);
    const [selected, setSelected] = useState<string | null>(null);
    const query = useQuery({ queryKey: ['registration-form', eventId], queryFn: () => apiClient.registration.get(eventId) });
    const records = useQuery({ queryKey: ['registrations', eventId, page], queryFn: () => apiClient.registration.records(eventId, page) });
    const form = draft ?? query.data?.form ?? emptyForm();
    const change = (patch: Partial<RegistrationForm>) => setDraft({ ...form, ...patch });
    const fieldChange = (i: number, patch: Partial<RegistrationField>) => change({ fields: form.fields.map((f, index) => index === i ? { ...f, ...patch } : f) });
    const save = useMutation({ mutationFn: async () => { validateForm(form); return apiClient.registration.save(eventId, form); }, onSuccess: saved => { setDraft(saved); void cache.invalidateQueries({ queryKey: ['registration-form', eventId] }); void cache.invalidateQueries({ queryKey: ['registrations', eventId] }); toast.success('Registration form saved'); }, onError: (e: Error) => toast.error(e.message) });
    const exportCsv = async () => {
        setExporting(true);
        try {
            const { csv } = await apiClient.registration.export(eventId);
            saveBlob(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }), `${event.name.replace(/[^a-z0-9]+/gi, '-')}-registrations.csv`);
        }
        catch (e) {
            toast.error((e as Error).message);
        }
        finally {
            setExporting(false);
        }
    };
    if (query.isPending)
        return <p>Loading registration form…</p>;
    if (query.error)
        return <div role="alert">Could not load form: {query.error.message}<Button onClick={() => void query.refetch()}>Retry</Button></div>;
    const selectClass = 'min-h-11 w-full rounded-md border bg-background px-3 py-2 text-base';
    const choice = (label: string, children: React.ReactNode) => <label className="block space-y-2 text-sm font-medium"><span>{label}</span>{children}</label>;
    return <div className="space-y-6">
    <Card><CardHeader><CardTitle>Attendee registration</CardTitle></CardHeader><CardContent className="space-y-5">
      <p className="text-sm text-muted-foreground">Collect one response per attendee, linked to their ticket. Saved changes apply to new purchases; existing ticket forms and accepted terms stay as they were.</p>
      <label className="flex gap-3 items-center"><input type="checkbox" checked={form.enabled} onChange={e => change({ enabled: e.target.checked })}/>Enable registration form</label>
      <div className="flex flex-wrap gap-3"><Button variant="outline" onClick={() => { setDraft({ ...usutuForm(), version: form.version }); setPreviewAnswers({}); }}>Use Usutu marathon template</Button><Button variant="outline" onClick={() => setPreview(!preview)}>{preview ? 'Edit form' : 'Preview on mobile'}</Button></div>
      {preview ? <div className="max-w-sm mx-auto rounded-xl border p-5"><RegistrationFields form={form} answers={previewAnswers} onChange={setPreviewAnswers} prefix="preview"/></div> : <>
        <div className="grid gap-4 sm:grid-cols-2">
          {choice('Form title', <Input value={form.title} maxLength={200} onChange={e => change({ title: e.target.value })}/>)}
          {choice('Collect details', <select className={selectClass} value={form.timing} onChange={e => change({ timing: e.target.value as RegistrationForm['timing'] })}><option value="before_payment">Before payment</option><option value="after_purchase">After purchase, in My Tickets</option></select>)}
        </div>
        {choice('Introduction / instructions', <textarea className={selectClass} rows={3} value={form.description} maxLength={10000} onChange={e => change({ description: e.target.value })}/>)}
        {choice('Use a field as the name printed on each ticket', <select className={selectClass} value={form.attendeeNameFieldId ?? ''} onChange={e => change({ attendeeNameFieldId: e.target.value || undefined })}><option value="">Use ticket recipient name</option>{form.fields.filter(f => f.type === 'text').map(f => <option key={f.id} value={f.id}>{f.label}</option>)}</select>)}
        {choice('Attendee phone for exports', <select className={selectClass} value={form.attendeePhoneFieldId ?? ''} onChange={e => change({ attendeePhoneFieldId: e.target.value || undefined })}><option value="">No attendee phone designated</option>{form.fields.filter(f => f.type === 'phone').map(f => <option key={f.id} value={f.id}>{f.label}</option>)}</select>)}
        <fieldset><legend className="text-sm font-medium mb-3">Ticket types (leave unticked to include all)</legend><div className="flex flex-wrap gap-4">{event.ticketTypes.map(t => <label key={t._id} className="flex gap-2 items-center text-sm"><input type="checkbox" checked={form.ticketTypeIds.includes(t._id)} onChange={e => change({ ticketTypeIds: e.target.checked ? [...form.ticketTypeIds, t._id] : form.ticketTypeIds.filter(id => id !== t._id) })}/>{t.name}</label>)}</div></fieldset>
        <div className="space-y-3">{form.fields.map((field, i) => <details key={field.id} className="rounded-lg border p-4" open={selected === field.id} onToggle={e => { if (e.currentTarget.open)
                setSelected(field.id); }}>
          <summary className="cursor-pointer font-medium">{field.label || 'New question'} <span className="font-normal text-muted-foreground">· {field.type}{field.required ? ' · required' : ''}</span></summary>
          <div className="space-y-4 pt-4">
            <div className="grid gap-4 sm:grid-cols-2">{choice('Label', <Input value={field.label} maxLength={500} onChange={e => fieldChange(i, { label: e.target.value })}/>)}
            {choice('Field type', <select className={selectClass} value={field.type} onChange={e => fieldChange(i, { type: e.target.value as FieldType, ...(e.target.value === 'select' ? { options: field.options ?? ['Option 1'] } : {}), ...(['info', 'heading'].includes(e.target.value) ? { required: false } : {}) })}>{(['text', 'textarea', 'number', 'phone', 'select', 'checkbox', 'consent', 'heading', 'info'] as FieldType[]).map(t => <option key={t} value={t}>{({ text: 'Short text', textarea: 'Long text', number: 'Number', phone: 'Phone number', select: 'Dropdown', checkbox: 'Checkbox', consent: 'Required acceptance', heading: 'Section heading', info: 'Information / terms' })[t]}</option>)}</select>)}</div>
            {choice('Help text / information', <textarea className={selectClass} rows={field.type === 'info' ? 6 : 2} value={field.description ?? ''} onChange={e => fieldChange(i, { description: e.target.value })}/>)}
            {field.type === 'select' && choice('Choices (one per line)', <textarea className={selectClass} rows={4} value={field.options?.join('\n') ?? ''} onChange={e => fieldChange(i, { options: e.target.value.split('\n') })}/>)}
            {field.type === 'number' && <div className="grid grid-cols-2 gap-3">{choice('Minimum', <Input type="number" value={field.min ?? ''} onChange={e => fieldChange(i, { min: e.target.value === '' ? undefined : Number(e.target.value) })}/>)}{choice('Maximum', <Input type="number" value={field.max ?? ''} onChange={e => fieldChange(i, { max: e.target.value === '' ? undefined : Number(e.target.value) })}/>)}</div>}
            {!['heading', 'info'].includes(field.type) && <label className="flex gap-2"><input type="checkbox" checked={field.required} onChange={e => fieldChange(i, { required: e.target.checked })}/>Required</label>}
            {choice('Show this field', <select className={selectClass} value={field.showWhen?.fieldId ?? ''} onChange={e => { const parent = form.fields.find(f => f.id === e.target.value); fieldChange(i, { showWhen: parent ? { fieldId: parent.id, operator: parent.type === 'number' ? 'less_than' : 'equals', value: parent.type === 'number' ? 18 : ['checkbox', 'consent'].includes(parent.type) ? true : parent.options?.[0] ?? '' } : undefined }); }}><option value="">Always</option>{form.fields.slice(0, i).filter(f => !f.showWhen && !['heading', 'info'].includes(f.type)).map(f => <option key={f.id} value={f.id}>When {f.label}</option>)}</select>)}
            {field.showWhen && <div className="grid sm:grid-cols-2 gap-3">{choice('Condition', <select className={selectClass} value={field.showWhen.operator} onChange={e => fieldChange(i, { showWhen: { ...field.showWhen!, operator: e.target.value as 'equals' | 'less_than' } })}><option value="equals">Equals</option>{form.fields.find(f => f.id === field.showWhen?.fieldId)?.type === 'number' && <option value="less_than">Less than</option>}</select>)}{choice('Value', <Input value={String(field.showWhen.value)} onChange={e => { const parent = form.fields.find(f => f.id === field.showWhen?.fieldId); fieldChange(i, { showWhen: { ...field.showWhen!, value: parent?.type === 'number' ? Number(e.target.value) : ['checkbox', 'consent'].includes(parent?.type ?? '') ? e.target.value === 'true' : e.target.value } }); }}/>)}</div>}
            <div className="flex flex-wrap gap-2"><Button variant="outline" disabled={i === 0} onClick={() => { const fields = [...form.fields]; [fields[i - 1], fields[i]] = [fields[i], fields[i - 1]]; change({ fields }); }}>Move up</Button><Button variant="outline" disabled={i === form.fields.length - 1} onClick={() => { const fields = [...form.fields]; [fields[i], fields[i + 1]] = [fields[i + 1], fields[i]]; change({ fields }); }}>Move down</Button><Button variant="outline" onClick={() => { if (form.fields.some(f => f.showWhen?.fieldId === field.id)) {
                toast.error('Remove conditions using this question first');
                return;
            } change({ fields: form.fields.filter(f => f.id !== field.id) }); }}>Remove field</Button></div>
          </div>
        </details>)}</div>
        <Button variant="outline" disabled={form.fields.length >= 50} onClick={() => { const id = `question_${crypto.randomUUID().replace(/-/g, '')}`; change({ fields: [...form.fields, { id, type: 'text', label: 'New question', required: false }] }); setSelected(id); }}>Add field</Button>
      </>}
      <div className="border-t pt-4 flex flex-wrap gap-3"><Button disabled={save.isPending} onClick={() => save.mutate()}>{save.isPending ? 'Saving…' : 'Save registration form'}</Button><Button variant="outline" onClick={() => { setDraft(null); void query.refetch(); }}>Reload saved form</Button></div>
    </CardContent></Card>
    <Card><CardHeader><CardTitle>Registrations</CardTitle></CardHeader><CardContent className="space-y-4">
      <div className="flex flex-wrap items-center gap-3"><p className="flex-1">{records.data ? `${records.data.total} attendee registrations` : 'Loading registrations…'}</p><Button variant="outline" onClick={() => void records.refetch()}>Refresh</Button><Button variant="outline" disabled={exporting} onClick={() => void exportCsv()}>{exporting ? 'Exporting…' : 'Export CSV'}</Button></div>
      {records.error && <p role="alert" className="text-destructive">{records.error.message}</p>}
      {(records.data?.form.fields ?? []).filter(field => field.type === 'select').map(field => { const totals = records.data?.summary.filter(s => s._id.field === field.id) ?? []; return totals.length > 0 && <div key={field.id}><p className="font-medium">{field.label} · completed, active tickets</p><div className="flex flex-wrap gap-3 text-sm mt-2">{totals.map(s => <span className="rounded border px-3 py-2" key={String(s._id.value)}>{String(s._id.value)}: {s.count}</span>)}</div></div>; })}
      <div className="divide-y">{records.data?.tickets.map(t => <details key={t.ticketId} className="py-3"><summary className="cursor-pointer text-sm">{t.ticketId} · {t.ticketType} · {t.registration.submittedAt ? 'Complete' : 'Incomplete'} · {t.status}</summary><dl className="grid gap-2 pt-3 text-sm">{t.registration.form.fields.filter(f => t.registration.answers[f.id] !== undefined).map(f => <div key={f.id}><dt className="font-medium">{f.label}</dt><dd className="whitespace-pre-wrap break-words">{String(t.registration.answers[f.id])}</dd></div>)}{t.registration.submittedAt && <div>Submitted {new Date(t.registration.submittedAt).toLocaleString()} · form version {t.registration.form.version}</div>}</dl></details>)}</div>
      {records.data?.total === 0 && <p className="text-sm text-muted-foreground">Responses will appear here as tickets are issued.</p>}
      {records.data && records.data.total > 50 && <div className="flex justify-between"><Button variant="outline" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</Button><span>Page {page}</span><Button variant="outline" disabled={page * 50 >= records.data.total} onClick={() => setPage(p => p + 1)}>Next</Button></div>}
    </CardContent></Card>
  </div>;
}
