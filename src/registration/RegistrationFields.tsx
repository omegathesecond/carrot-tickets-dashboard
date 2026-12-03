import { fieldVisible, type Answers, type RegistrationForm } from './form';
/** Shared accessible renderer for the organizer preview, box office and buyer forms. */
export function RegistrationFields({ form, answers, onChange, prefix, readOnly = false }: {
    form: RegistrationForm;
    answers: Answers;
    onChange: (answers: Answers) => void;
    prefix: string;
    readOnly?: boolean;
}) {
    const update = (id: string, value: string | number | boolean) => onChange({ ...answers, [id]: value });
    return <div className="space-y-5 text-base">
    <div><h3 className="text-lg font-semibold">{form.title}</h3>{form.description && <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{form.description}</p>}</div>
    {form.fields.filter(field => fieldVisible(field, answers)).map(field => {
            const id = `${prefix}-${field.id}`;
            const value = answers[field.id];
            if (field.type === 'heading')
                return <h4 key={id} className="text-lg font-semibold pt-3">{field.label}</h4>;
            if (field.type === 'info')
                return <section key={id} className="rounded-lg border bg-muted/30 p-4"><h4 className="font-semibold">{field.label}</h4><p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{field.description}</p></section>;
            const checkbox = ['checkbox', 'consent'].includes(field.type);
            const cls = 'w-full min-h-11 rounded-md border border-input bg-background px-3 py-2 text-base disabled:opacity-70';
            return <div key={id} className="space-y-2">
        {checkbox ? <label htmlFor={id} className="flex items-start gap-3"><input id={id} type="checkbox" className="mt-1 h-5 w-5 shrink-0" checked={value === true} required={field.required} disabled={readOnly} onChange={e => update(field.id, e.target.checked)}/><span>{field.label}{field.required && ' *'}</span></label>
                    : <><label htmlFor={id} className="block text-sm font-medium">{field.label}{field.required && ' *'}</label>
          {field.type === 'select' ? <select id={id} className={cls} value={typeof value === 'string' ? value : ''} disabled={readOnly} required={field.required} onChange={e => update(field.id, e.target.value)}><option value="">Choose an option</option>{field.options?.map(o => <option key={o} value={o}>{o}</option>)}</select>
                            : field.type === 'textarea' ? <textarea id={id} className={cls} rows={3} value={typeof value === 'string' ? value : ''} disabled={readOnly} required={field.required} maxLength={5000} onChange={e => update(field.id, e.target.value)}/>
                                : <input id={id} className={cls} type={field.type === 'number' ? 'number' : field.type === 'phone' ? 'tel' : 'text'} value={typeof value === 'string' || typeof value === 'number' ? value : ''} min={field.min} max={field.max} step={field.type === 'number' ? 'any' : undefined} maxLength={500} placeholder={field.type === 'phone' ? '+ country code and phone number' : undefined} disabled={readOnly} required={field.required} onChange={e => update(field.id, field.type === 'number' && e.target.value !== '' ? Number(e.target.value) : e.target.value)}/>}</>}
        {field.description && <p className="text-sm text-muted-foreground whitespace-pre-wrap">{field.description}</p>}
      </div>;
        })}
  </div>;
}
