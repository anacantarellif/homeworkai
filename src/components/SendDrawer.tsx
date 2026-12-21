import { useRef, useState } from 'react';
import { addDays, fmt, go, offsetFromIso, studentStatus, toIso, useApp } from '../store';
import type { Confidence, Homework, ResponseType, SendItem } from '../data';
import { CONFIDENCE_LABEL, RESPONSE_LABEL } from '../data';
import { Avatar, Drawer, Icon } from './ui';
import { Badge, Button, Checkbox, FormField, IconButton, Input, MultiSelect, Textarea, Toggle } from '../design-system';
import type { Attachment } from '../data';

export const fmtSize = (b?: number) => (b == null ? '' : b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1000))} KB`);
const MAX_MB = 20;

type Props = {
  kind: 'ai' | 'flexge' | 'own';
  refId: string;
  title: string;
  presetStudents?: string[];
  presetGroup?: string;
  publishing?: boolean; // AI exercise still a draft
  presetDue?: number;
  origin?: string;
  /** Instructions already written in the exercise editor: the drawer shows and edits the same text. */
  presetMessage?: string;
  onMessageChange?: (v: string) => void;
  /** Ask the confidence question (KPI 2.4) before the first publish. */
  askConfidence?: boolean;
  onConfidence?: (c: Confidence) => void;
  onClose: () => void;
  onSent: (hwId: string | null, recipientsLabel: string, dueLabel: string) => void;
  /** Send several items together (same students, due date and instructions). */
  items?: SendItem[];
};

export default function SendDrawer({ kind, refId, title, presetStudents = [], presetGroup, publishing, presetDue, origin, presetMessage, onMessageChange, askConfidence, onConfidence, onClose, onSent, items: itemsIn }: Props) {
  const { students, groups, student, group, sendHomework, balance, track, homeworks } = useApp();
  const [sel, setSel] = useState<string[]>(presetStudents);
  const [grp, setGrp] = useState<string | undefined>(presetGroup);
  const [due, setDue] = useState(toIso(addDays(presetDue != null && presetDue >= 0 ? presetDue : 7)));
  const [name, setName] = useState(title);
  const [msg, setMsgRaw] = useState(presetMessage ?? '');
  const setMsg = (v: string) => { setMsgRaw(v); onMessageChange?.(v); };
  const synced = onMessageChange != null;
  const [confidence, setConfidence] = useState<Confidence | undefined>();
  const [responseType, setResponseType] = useState<ResponseType>('none');
  const [thenPractice, setThenPractice] = useState(false);
  const [err, setErr] = useState('');
  const [goal, setGoal] = useState(true);
  const [files, setFiles] = useState<Attachment[]>([]);
  const [linkOpen, setLinkOpen] = useState(false);
  const [link, setLink] = useState('');
  const [notifyNow, setNotifyNow] = useState(true);
  const [reminder, setReminder] = useState(true);
  const fileRef = useRef<HTMLInputElement>(null);
  const own = kind === 'own';
  const [items, setItems] = useState<SendItem[]>(itemsIn ?? []);
  const multi = items.length > 1;

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    const ok: Attachment[] = [];
    Array.from(list).forEach((f) => {
      if (f.size > MAX_MB * 1e6) setErr(`“${f.name}” is larger than ${MAX_MB} MB.`);
      else ok.push({ id: 'a' + Math.random().toString(36).slice(2, 8), kind: 'file', name: f.name, size: f.size });
    });
    setFiles((x) => [...x, ...ok]);
  };
  const addLink = () => {
    const url = link.trim();
    if (!/^https?:\/\/\S+\.\S+/.test(url)) return setErr('Paste a full link, starting with https://');
    let name = url;
    try { const u = new URL(url); name = u.hostname.replace(/^www\./, '') + (u.pathname !== '/' ? u.pathname : ''); } catch {}
    setFiles((x) => [...x, { id: 'a' + Math.random().toString(36).slice(2, 8), kind: 'link', name, url }]);
    setLink(''); setLinkOpen(false); setErr('');
  };

  const firstFile = files.find((f) => f.kind === 'file');
  const recipients = Array.from(new Set([...(grp ? group(grp)!.studentIds : []), ...sel]));

  // Was this same content already assigned to anyone selected?
  const prior = kind === 'own' ? [] : multi ? homeworks.filter((h) => items.some((it) => it.kind === h.kind && it.refId === h.refId)) : homeworks.filter((h) => h.kind === kind && h.refId === refId);
  const repeats = recipients
    .map((sid) => {
      const h = prior.filter((x) => x.studentIds.includes(sid)).sort((a, b) => a.sentDaysAgo - b.sentDaysAgo)[0];
      return h ? { sid, h, st: studentStatus(h, sid) } : null;
    })
    .filter(Boolean) as { sid: string; h: Homework; st: 'pending' | 'late' | 'done' }[];
  const groupRepeat = grp ? prior.find((h) => h.groupId === grp) : undefined;
  const dropRepeats = () => {
    const keep = recipients.filter((id) => !repeats.some((r) => r.sid === id));
    setGrp(undefined);
    setSel(keep);
    setErr('');
  };

  const label = grp ? group(grp)!.name + (sel.length ? ` + ${sel.length}` : '') : sel.map((id) => student(id)!.name.split(' ')[0]).join(', ');

  const send = () => {
    if (!recipients.length) return setErr('Choose at least one student or group.');
    if (offsetFromIso(due) < 0) return setErr('The due date can’t be in the past.');
    if (own && !name.trim()) return setErr('Give this homework a title.');
    if (own && !files.length && !msg.trim()) return setErr('Attach a file or link, or write the instructions.');
    if (multi) {
      const batchId = 'b' + Date.now().toString(36);
      const ids = items.map((it) => sendHomework({ kind: it.kind, refId: it.refId, title: it.title, batchId, studentIds: recipients, groupId: grp, dueInDays: offsetFromIso(due), message: msg.trim() || undefined, countsForGoal: goal, attachments: files.length ? files : undefined, notify: { now: notifyNow, reminder } }));
      track('sent', origin ?? 'menu');
      onSent(ids[0], label, fmt(new Date(due + 'T00:00')));
      return;
    }
    const id = sendHomework({ kind, refId, title: name.trim() || title, studentIds: recipients, groupId: grp, dueInDays: offsetFromIso(due), message: msg.trim() || undefined, countsForGoal: own ? false : goal, attachments: files.length ? files : undefined, notify: { now: notifyNow, reminder }, responseType: own ? responseType : undefined });
    track('sent', origin ?? 'menu');
    if (confidence) onConfidence?.(confidence);
    onSent(id, label, fmt(new Date(due + 'T00:00')));
    if (own && thenPractice && firstFile) {
      const qp = new URLSearchParams({ source: 'pdf', pdf: firstFile.name, from: 'own-material', title: name.trim() });
      if (recipients.length === 1) qp.set('student', recipients[0]);
      setTimeout(() => go(`/ai/new?${qp.toString()}`), 0);
    }
  };

  return (
    <Drawer
      title={multi ? `Send ${items.length} homework together` : publishing ? 'Publish & send' : own ? 'Homework with your own material' : 'Send as homework'}
      onClose={onClose}
      footer={
        <>
          {publishing && <Button variant="outline" onClick={() => onSent(null, '', '')}>Publish without sending</Button>}
          <Button variant="primary" startIcon={<Icon name="send" />} onClick={send}>{multi ? `Send ${items.length} homework` : publishing ? 'Publish & send' : 'Send homework'}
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
        {repeats.length > 0 && (
          <div className="repeat" role="status">
            <div className="row strong" style={{ gap: 6, flexWrap: 'nowrap', alignItems: 'flex-start' }}>
              <Icon name="alert" size={16} />
              <span>
                {repeats.length === recipients.length
                  ? recipients.length === 1 ? `${student(repeats[0].sid)!.name.split(' ')[0]} already got this homework` : 'Everyone selected already got this homework'
                  : `${repeats.length} of ${recipients.length} students already got this homework`}
                {groupRepeat ? ` — it was sent to ${group(grp!)!.name} ${groupRepeat.sentDaysAgo === 0 ? 'today' : `${groupRepeat.sentDaysAgo} days ago`}` : ''}
              </span>
            </div>
            <ul className="repeat-list">
              {repeats.map(({ sid, h, st }) => (
                <li key={sid}>
                  <Avatar name={student(sid)!.name} color={student(sid)!.color} size={22} />
                  <span className="grow small"><b>{student(sid)!.name}</b> · sent {h.sentDaysAgo === 0 ? 'today' : h.sentDaysAgo === 1 ? 'yesterday' : `${h.sentDaysAgo} days ago`}</span>
                  {st === 'done' ? <Badge tone="success">Done{h.scores[sid] != null ? ` · ${h.scores[sid]}%` : ''}</Badge>
                    : st === 'late' ? <Badge tone="danger">Overdue</Badge>
                    : <Badge tone="warning">Pending · due {h.dueInDays === 0 ? 'today' : `in ${h.dueInDays}d`}</Badge>}
                  <button className="link-btn small" onClick={() => go(`/homework?open=${h.id}`)}>Open</button>
                </li>
              ))}
            </ul>
            <div className="row" style={{ gap: 8 }}>
              {repeats.length < recipients.length && (
                <Button variant="outline" size="small" onClick={dropRepeats}>Send only to the other {recipients.length - repeats.length}</Button>
              )}
              <span className="hint grow">
                {repeats.some((r) => r.st === 'done') ? 'Sending again works as a review — the student does it from scratch.' : 'They’ll get a second copy with its own due date.'}
              </span>
            </div>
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

      {multi ? (
        <div className="field">
          <span className="label">Sent together</span>
          <ul className="batch-list">
            {items.map((it) => (
              <li key={it.kind + it.refId}>
                <Icon name={it.kind === 'ai' ? 'spark' : 'book'} size={16} />
                <span className="grow">{it.title}</span>
                <span className="hint">{it.kind === 'ai' ? 'AI Exercise' : 'Flexge'}</span>
                <IconButton variant="ghost" size="small" label={`Remove ${it.title}`} icon={<Icon name="x" />} onClick={() => setItems((x) => x.filter((y) => y !== it))} />
              </li>
            ))}
          </ul>
          <span className="hint">Each one shows up as its own homework for the student, with the same due date.</span>
        </div>
      ) : (
      <div className="field">
        <label htmlFor="sd-title">Title the student sees</label>
        <Input id="sd-title" value={name} placeholder={own ? 'E.g. Read and record: my last trip' : undefined} onChange={(e) => { setName(e.target.value); setErr(''); }} />
      </div>
      )}

      <div className="field">
        <label htmlFor="sd-msg">Instructions for the student {!own && <span className="muted" style={{ fontWeight: 400 }}>(optional)</span>}</label>
        <Textarea id="sd-msg" style={{ minHeight: 90 }} maxLength={1000}
          placeholder={own ? 'E.g. Read the article and send me a 1-minute audio about your last trip.' : 'E.g. Practise this before our class on Thursday!'}
          value={msg} onChange={(e) => { setMsg(e.target.value); setErr(''); }} />
        <div className="spread hint"><span>{synced ? 'Same text as in the exercise editor — a change here updates it there too.' : 'Shown at the top of the homework, before the student starts.'}</span><span>{msg.length}/1000</span></div>
      </div>

      <div className="field">
        <span className="label" id="sd-att-label">Material {!own && <span className="muted" style={{ fontWeight: 400 }}>(optional)</span>}</span>
        {files.length > 0 && (
          <ul className="att-list" aria-labelledby="sd-att-label">
            {files.map((f) => (
              <li key={f.id} className="att">
                <span className="att-ic"><Icon name={f.kind === 'link' ? 'link' : 'file'} size={16} /></span>
                <span className="grow col" style={{ gap: 0, minWidth: 0 }}>
                  <span className="att-name">{f.name}</span>
                  <span className="hint">{f.kind === 'link' ? 'Link' : fmtSize(f.size)}</span>
                </span>
                <IconButton label={`Remove ${f.name}`} variant="ghost" size="small" icon={<Icon name="x" />} onClick={() => setFiles((x) => x.filter((y) => y.id !== f.id))} />
              </li>
            ))}
          </ul>
        )}
        <div className="row" style={{ gap: 8 }}>
          <input ref={fileRef} type="file" multiple hidden accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,image/*,audio/*,video/*" onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
          <Button variant="outline" size="small" startIcon={<Icon name="clip" />} onClick={() => fileRef.current?.click()}>Attach file</Button>
          <Button variant="outline" size="small" startIcon={<Icon name="link" />} onClick={() => setLinkOpen((v) => !v)} aria-expanded={linkOpen}>Add link</Button>
          <span className="hint">PDF, Word, slides, images, audio or video · up to {MAX_MB} MB</span>
        </div>
        {linkOpen && (
          <div className="row" style={{ gap: 8, flexWrap: 'nowrap' }}>
            <Input aria-label="Link" autoFocus placeholder="https://" value={link} onChange={(e) => { setLink(e.target.value); setErr(''); }} onKeyDown={(e) => e.key === 'Enter' && addLink()} />
            <Button variant="secondary" size="small" onClick={addLink}>Add</Button>
          </div>
        )}
      </div>

      {own && (
        <div className="field">
          <span className="label" id="sd-resp-label">What the student sends back</span>
          <div className="row" role="group" aria-labelledby="sd-resp-label" style={{ gap: 6 }}>
            {(Object.keys(RESPONSE_LABEL) as ResponseType[]).map((r) => (
              <Toggle key={r} size="small" roundness="round" pressed={responseType === r} onClick={() => setResponseType(r)}>{RESPONSE_LABEL[r]}</Toggle>
            ))}
          </div>
          <span className="hint">{responseType === 'none' ? 'The student opens the material and marks it as done.' : 'You see each answer in the homework details and can send feedback there.'}</span>
        </div>
      )}
      {own && firstFile && (
        <label className="card row" style={{ padding: 12, cursor: 'pointer', flexWrap: 'nowrap', alignItems: 'flex-start' }}>
          <Checkbox checked={thenPractice} onCheckedChange={(v) => setThenPractice(v === true)} />
          <span className="col" style={{ gap: 2 }}>
            <span className="strong">After sending, create a practice with AI from “{firstFile.name}”</span>
            <span className="hint">Opens AI Exercises with this file as the source{recipients.length === 1 ? ` and ${student(recipients[0])!.name.split(' ')[0]} already selected` : ''}. You review it before it goes out.</span>
          </span>
        </label>
      )}

      {own ? (
        <div className="hint row" style={{ gap: 6, flexWrap: 'nowrap', alignItems: 'flex-start' }}><Icon name="info" size={14} /> Your own material doesn’t count towards the weekly goal or ranking points. Flexge content and AI Exercises do.</div>
      ) : (
      <label className="card row" style={{ padding: 12, cursor: 'pointer', flexWrap: 'nowrap', alignItems: 'flex-start' }}>
        <Checkbox checked={goal} onCheckedChange={(v) => setGoal(v === true)} />
        <span className="col" style={{ gap: 2 }}>
          <span className="strong">Counts towards the weekly goal</span>
          <span className="hint">Shows in the student’s trail under Homework. Study time and points count like any trail activity. <Badge tone="warning">to confirm · P7</Badge></span>
        </span>
      </label>
      )}

      <fieldset className="card col" style={{ padding: 12, gap: 10, margin: 0 }}>
        <legend className="sr-only">Notifications</legend>
        <span className="row strong" style={{ gap: 6 }}><Icon name="bell" size={16} /> Notifications</span>
        <label className="row" style={{ cursor: 'pointer', flexWrap: 'nowrap', alignItems: 'flex-start' }}>
          <Checkbox checked={notifyNow} onCheckedChange={(v) => setNotifyNow(v === true)} />
          <span className="col" style={{ gap: 0 }}><span>Notify students now</span><span className="hint">Push notification in the Student App and an email.</span></span>
        </label>
        <label className="row" style={{ cursor: 'pointer', flexWrap: 'nowrap', alignItems: 'flex-start' }}>
          <Checkbox checked={reminder} onCheckedChange={(v) => setReminder(v === true)} />
          <span className="col" style={{ gap: 0 }}><span>Remind them the day before it’s due</span><span className="hint">Only students who haven’t finished · {fmt(new Date(new Date(due + 'T00:00').getTime() - 86400000))}</span></span>
        </label>
        <span className="hint">You’ll be notified when each student finishes or misses the due date.</span>
      </fieldset>

      {askConfidence && (
        <div className="field card" style={{ padding: 12 }}>
          <span className="label" id="sd-conf-label">Would you have sent it as the AI wrote it? <span className="muted" style={{ fontWeight: 400 }}>(optional)</span></span>
          <div className="row" role="group" aria-labelledby="sd-conf-label" style={{ gap: 6 }}>
            {(Object.keys(CONFIDENCE_LABEL) as Confidence[]).map((c) => (
              <Toggle key={c} size="small" roundness="round" pressed={confidence === c} onClick={() => setConfidence(confidence === c ? undefined : c)}>{CONFIDENCE_LABEL[c]}</Toggle>
            ))}
          </div>
          <span className="hint">One tap. It tells us whether the AI is getting it right the first time.</span>
        </div>
      )}
      {(kind === 'ai' || items.some((i) => i.kind === 'ai')) && (
        <div className="banner info small" style={{ flexWrap: 'nowrap' }}>
          <Icon name="coin" /><span className="grow">Sending is free — credits were only used to generate. Balance: {balance.toLocaleString('en-US')}.</span>
        </div>
      )}
      {err && <div className="banner bad" role="alert"><Icon name="alert" /> {err}</div>}
    </Drawer>
  );
}
