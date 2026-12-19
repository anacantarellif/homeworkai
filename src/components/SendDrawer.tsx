import { useState } from 'react';
import { addDays, fmt, offsetFromIso, toIso, useApp } from '../store';
import { Avatar, DateField, Drawer, Icon } from './ui';
import { Badge, Button } from '../design-system';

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
  const [q, setQ] = useState('');
  const [due, setDue] = useState(toIso(addDays(presetDue != null && presetDue >= 0 ? presetDue : 7)));
  const [name, setName] = useState(title);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [goal, setGoal] = useState(true);

  const recipients = Array.from(new Set([...(grp ? group(grp)!.studentIds : []), ...sel]));
  const matches = q.trim()
    ? [
        ...groups.filter((g) => g.name.toLowerCase().includes(q.toLowerCase()) && g.id !== grp).map((g) => ({ kind: 'g' as const, id: g.id, label: g.name, sub: `Group · ${g.studentIds.length} students` })),
        ...students.filter((s) => s.name.toLowerCase().includes(q.toLowerCase()) && !sel.includes(s.id)).map((s) => ({ kind: 's' as const, id: s.id, label: s.name, sub: `Student · ${s.level}` })),
      ]
    : [];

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
      <div className="field">
        <label htmlFor="sd-search">Send to</label>
        <div className="row" style={{ gap: 6 }}>
          {grp && (
            <span className="chip static on">
              <Icon name="users" size={14} /> {group(grp)!.name}
              <button className="link-btn" style={{ color: 'var(--ds-surface)' }} aria-label={`Remove ${group(grp)!.name}`} onClick={() => setGrp(undefined)}><Icon name="x" size={14} /></button>
            </span>
          )}
          {sel.map((id) => (
            <span key={id} className="chip static on">
              {student(id)!.name}
              <button className="link-btn" style={{ color: 'var(--ds-surface)' }} aria-label={`Remove ${student(id)!.name}`} onClick={() => setSel((s) => s.filter((x) => x !== id))}><Icon name="x" size={14} /></button>
            </span>
          ))}
        </div>
        <div style={{ position: 'relative' }}>
          <div className="search">
            <Icon name="search" />
            <input id="sd-search" placeholder="Add a student or group" value={q} onChange={(e) => { setQ(e.target.value); setErr(''); }} autoComplete="off" />
          </div>
          {matches.length > 0 && (
            <div className="menu" style={{ top: 44, left: 0, right: 0 }}>
              {matches.map((m) => (
                <button key={m.kind + m.id} onClick={() => { m.kind === 'g' ? setGrp(m.id) : setSel((s) => [...s, m.id]); setQ(''); }}>
                  <span className="strong">{m.label}</span>
                  <span className="hint">{m.sub}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        {!q && (
          <div className="row" style={{ gap: 6 }}>
            <span className="hint">Quick add:</span>
            {students.filter((s) => !sel.includes(s.id)).slice(0, 4).map((s) => (
              <button key={s.id} className="chip dashed" style={{ height: 28 }} onClick={() => setSel((x) => [...x, s.id])}>+ {s.name.split(' ')[0]}</button>
            ))}
          </div>
        )}
        {recipients.length > 0 && (
          <div className="row" style={{ gap: 4 }}>
            {recipients.map((id) => <Avatar key={id} name={student(id)!.name} color={student(id)!.color} size={24} />)}
            <span className="hint">{recipients.length} student{recipients.length > 1 ? 's' : ''} will get this homework</span>
          </div>
        )}
      </div>

      <div className="field">
        <label htmlFor="sd-due">Due date</label>
        <DateField id="sd-due" value={due} onChange={(v) => { setDue(v); setErr(''); }} />
        <div className="row" style={{ gap: 6 }}>
          {[2, 7, 14].map((d) => (
            <button key={d} className={'chip' + (due === toIso(addDays(d)) ? ' on' : '')} style={{ height: 28 }} onClick={() => setDue(toIso(addDays(d)))}>
              {d === 7 ? 'In 1 week' : d === 14 ? 'In 2 weeks' : 'In 2 days'}
            </button>
          ))}
          <span className="hint">Due {fmt(new Date(due + 'T00:00'))}</span>
        </div>
      </div>

      <div className="field">
        <label htmlFor="sd-title">Title the student sees</label>
        <input id="sd-title" className="input" value={name} onChange={(e) => setName(e.target.value)} />
      </div>

      <div className="field">
        <label htmlFor="sd-msg">Message to the student <span className="muted" style={{ fontWeight: 400 }}>(optional)</span></label>
        <textarea id="sd-msg" className="textarea" style={{ minHeight: 70 }} placeholder="E.g. Practise this before our class on Thursday!" value={msg} onChange={(e) => setMsg(e.target.value)} />
      </div>

      <label className="card row" style={{ padding: 12, cursor: 'pointer', flexWrap: 'nowrap', alignItems: 'flex-start' }}>
        <input type="checkbox" checked={goal} onChange={(e) => setGoal(e.target.checked)} style={{ width: 18, height: 18, marginTop: 2 }} />
        <span className="col" style={{ gap: 2 }}>
          <span className="strong">Counts towards the weekly goal</span>
          <span className="hint">Shows in the student’s trail under Homework. Study time and points count like any trail activity. <Badge tone="warning">to confirm · P7</Badge></span>
        </span>
      </label>

      {kind === 'ai' && (
        <div className="banner info small">
          <Icon name="coin" /> Sending is free — credits were only used to generate. Balance: {balance.toLocaleString('en-US')}.
        </div>
      )}
      {err && <div className="banner bad" role="alert"><Icon name="alert" /> {err}</div>}
    </Drawer>
  );
}
