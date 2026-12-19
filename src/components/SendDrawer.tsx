import { useState } from 'react';
import { addDays, fmt, offsetFromIso, toIso, useApp } from '../store';
import { Avatar, Drawer, Icon } from './ui';
import { Badge, Button, Checkbox, FormField, IconButton, Input, MultiSelect, Textarea, Toggle } from '../design-system';

type Props = {
  kind: 'ai' | 'flexge';
  refId: string;
  title: string;
  presetStudents?: string[];
  presetGroup?: string;
  publishing?: boolean; // AI exercise still a draft
  presetDue?: number;
  origin?: string;
  onClose: () => void;
  onSent: (hwId: string | null, recipientsLabel: string, dueLabel: string) => void;
};

export default function SendDrawer({ kind, refId, title, presetStudents = [], presetGroup, publishing, presetDue, origin, onClose, onSent }: Props) {
  const { students, groups, student, group, sendHomework, balance, track } = useApp();
  const [sel, setSel] = useState<string[]>(presetStudents);
  const [grp, setGrp] = useState<string | undefined>(presetGroup);
  const [due, setDue] = useState(toIso(addDays(presetDue != null && presetDue >= 0 ? presetDue : 7)));
  const [name, setName] = useState(title);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [goal, setGoal] = useState(true);

  const recipients = Array.from(new Set([...(grp ? group(grp)!.studentIds : []), ...sel]));

  const label = grp ? group(grp)!.name + (sel.length ? ` + ${sel.length}` : '') : sel.map((id) => student(id)!.name.split(' ')[0]).join(', ');

  const send = () => {
    if (!recipients.length) return setErr('Choose at least one student or group.');
    if (offsetFromIso(due) < 0) return setErr('The due date can’t be in the past.');
    const id = sendHomework({ kind, refId, title: name.trim() || title, studentIds: recipients, groupId: grp, dueInDays: offsetFromIso(due), message: msg || undefined, countsForGoal: goal });
    track('sent', origin ?? 'menu');
    onSent(id, label, fmt(new Date(due + 'T00:00')));
  };

  return (
    <Drawer
      title={publishing ? 'Publish & send' : 'Send as homework'}
      onClose={onClose}
      footer={
        <>
          {publishing && <Button variant="outline" onClick={() => onSent(null, '', '')}>Publish without sending</Button>}
          <Button variant="primary" startIcon={<Icon name="send" />} onClick={send}>{publishing ? 'Publish & send' : 'Send homework'}
          </Button>
        </>
      }
    >
      <FormField label="Send to" hint="Pick students and groups. A group sends to everyone in it.">
        <MultiSelect
          id="sd-search"
          label="Send to"
          placeholder="Choose students or groups"
          searchPlaceholder="Search students or groups"
          emptyMessage="No student or group found"
          options={[
            ...groups.map((g) => ({ value: 'g:' + g.id, label: `${g.name} (group)`, icon: <Icon name="users" />, keywords: ['group'] })),
            ...students.map((st) => ({ value: 's:' + st.id, label: st.name, keywords: [st.level] })),
          ]}
          value={[...(grp ? ['g:' + grp] : []), ...sel.map((id) => 's:' + id)]}
          onValueChange={(v) => {
            const gs = v.filter((x) => x.startsWith('g:')).map((x) => x.slice(2));
            setGrp(gs[gs.length - 1]);
            setSel(v.filter((x) => x.startsWith('s:')).map((x) => x.slice(2)));
            setErr('');
          }}
        />
      </FormField>
      <div className="field" style={{ marginTop: 'calc(var(--ds-space-3) * -1)' }}>
        {recipients.length > 0 && (
          <div className="row" style={{ gap: 4 }}>
            {recipients.map((id) => <Avatar key={id} name={student(id)!.name} color={student(id)!.color} size={24} />)}
            <span className="hint">{recipients.length} student{recipients.length > 1 ? 's' : ''} will get this homework</span>
          </div>
        )}
      </div>

      <div className="field">
        <label htmlFor="sd-due">Due date</label>
        <Input id="sd-due" type="date" lang="en-GB" value={due} onChange={(e) => { setDue(e.target.value); setErr(''); }} />
        <div className="row" style={{ gap: 6 }}>
          {[2, 7, 14].map((d) => (
            <Toggle size="small" roundness="round" pressed={due === toIso(addDays(d))} key={d} style={{ height: 28 }} onClick={() => setDue(toIso(addDays(d)))}>
              {d === 7 ? 'In 1 week' : d === 14 ? 'In 2 weeks' : 'In 2 days'}
            </Toggle>
          ))}
          <span className="hint">Due {fmt(new Date(due + 'T00:00'))}</span>
        </div>
      </div>

      <div className="field">
        <label htmlFor="sd-title">Title the student sees</label>
        <Input id="sd-title" value={name} onChange={(e) => setName(e.target.value)} />
      </div>

      <div className="field">
        <label htmlFor="sd-msg">Message to the student <span className="muted" style={{ fontWeight: 400 }}>(optional)</span></label>
        <Textarea id="sd-msg" style={{ minHeight: 70 }} placeholder="E.g. Practise this before our class on Thursday!" value={msg} onChange={(e) => setMsg(e.target.value)} />
      </div>

      <label className="card row" style={{ padding: 12, cursor: 'pointer', flexWrap: 'nowrap', alignItems: 'flex-start' }}>
        <Checkbox checked={goal} onCheckedChange={(v) => setGoal(v === true)} />
        <span className="col" style={{ gap: 2 }}>
          <span className="strong">Counts towards the weekly goal</span>
          <span className="hint">Shows in the student’s trail under Homework. Study time and points count like any trail activity. <Badge tone="warning">to confirm · P7</Badge></span>
        </span>
      </label>

      {kind === 'ai' && (
        <div className="banner info small" style={{ flexWrap: 'nowrap' }}>
          <Icon name="coin" /><span className="grow">Sending is free — credits were only used to generate. Balance: {balance.toLocaleString('en-US')}.</span>
        </div>
      )}
      {err && <div className="banner bad" role="alert"><Icon name="alert" /> {err}</div>}
    </Drawer>
  );
}
