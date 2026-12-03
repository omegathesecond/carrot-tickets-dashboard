import { RegistrationFields } from './RegistrationFields';
import { registrationApplies, type RegistrationForm, type Answers, type RegistrationInput } from './form';
export function registrationInput(form: RegistrationForm | null | undefined, lines: Array<{
    ticketTypeId: string;
    quantity: number;
}>, answers: Answers[]): RegistrationInput | undefined {
    if (!form?.enabled || form.timing !== 'before_payment')
        return undefined;
    const attendees = lines.filter(l => registrationApplies(form, l.ticketTypeId)).flatMap(l => Array.from({ length: l.quantity }, () => ({ ticketTypeId: l.ticketTypeId })));
    return attendees.length ? { version: form.version, attendees: attendees.map((a, i) => ({ ...a, answers: answers[i] ?? {} })) } : undefined;
}
export function RegistrationAttendees({ form, lines, answers, onChange }: {
    form: RegistrationForm | null | undefined;
    lines: Array<{
        ticketTypeId: string;
        quantity: number;
        name: string;
    }>;
    answers: Answers[];
    onChange: (answers: Answers[]) => void;
}) {
    if (!form?.enabled)
        return null;
    const slots = lines.filter(l => registrationApplies(form, l.ticketTypeId)).flatMap(l => Array.from({ length: l.quantity }, () => ({ ticketTypeId: l.ticketTypeId, name: l.name })));
    if (!slots.length)
        return null;
    if (form.timing === 'after_purchase')
        return <div className="rounded-lg border p-4 text-sm">This event needs attendee registration. After purchase, open My Tickets and complete a form for each attendee.</div>;
    return <section className="space-y-5"><p className="text-sm text-muted-foreground">Complete one registration for each attendee before payment. The person paying can be different from the person attending.</p>{slots.map((slot, i) => <fieldset key={`${slot.ticketTypeId}-${i}`} className="rounded-lg border p-4 space-y-4"><legend className="px-2 font-semibold text-base">Attendee {i + 1} · {slot.name}</legend><RegistrationFields form={form} prefix={`attendee-${i}`} answers={answers[i] ?? {}} onChange={value => { const next = [...answers]; next[i] = value; onChange(next); }}/></fieldset>)}</section>;
}
