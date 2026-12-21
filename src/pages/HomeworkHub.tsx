import { useEffect, useRef, useState } from 'react';
import { Homework, LESSONS, MISTAKES } from '../data';
import { lessonHomeworkLink } from './Lesson';
import { fmtOffset, go, hwStatus, offsetFromIso, studentStatus, toIso, addDays, useApp, HwStatus } from '../store';
import { Avatar, Drawer, Icon, Modal, PageHeader, STATUS_TONE } from '../components/ui';
import SendDrawer, { fmtSize } from '../components/SendDrawer';
import LibrarySuggest from '../components/LibrarySuggest';
import type { Attachment } from '../data';
import { Badge, Button, DropdownMenu, IconButton, Input, LinkButton, SearchInput, Select, Switch, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Tabs, Textarea } from '../design-system';

export function KindBadge({ h, short }: { h: Homework; short?: boolean }) {
  if (h.kind === 'ai') return <Badge tone="accent">✦ {short ? 'AI' : 'AI Exercise'}</Badge>;
  if (h.kind === 'own') return <Badge tone="neutral" startIcon={<Icon name="clip" />}>{short ? 'Yours' : 'Your material'}</Badge>;
  return <Badge tone="info">{short ? 'Flexge' : 'Flexge content'}</Badge>;
}

const STATUS_LABEL: Record<HwStatus, string> = { pending: 'Pending', late: 'Late', done: 'Done' };

export default function HomeworkHub() {
  const { homeworks, student, group, route, toast, students } = useApp();
  const [filter, setFilter] = useState<'all' | HwStatus>((route.query.filter as any) || 'all');
  const [q, setQ] = useState('');
  const [who, setWho] = useState('');
  const [sort, setSort] = useState<{ key: 'due' | 'sent'; dir: 'ascending' | 'descending' } | null>(null);
  const [view, setView] = useState<'homework' | 'student'>(route.query.view === 'student' ? 'student' : 'homework');
  const [open, setOpen] = useState<string | null>(route.query.open ?? null);
  const [ownOpen, setOwnOpen] = useState(route.query.own === '1');
  useEffect(() => { if (route.query.open) setOpen(route.query.open); }, [route.query.open]);
  useEffect(() => { if (route.query.own === '1') setOwnOpen(true); }, [route.query.own]);
  const [del, setDel] = useState<Homework | null>(null);
  const highlight = route.query.sent;
  const { deleteHomework } = useApp();

  const counts = {
    all: homeworks.length,
    pending: homeworks.filter((h) => hwStatus(h) === 'pending').length,
    late: homeworks.filter((h) => hwStatus(h) === 'late').length,
    done: homeworks.filter((h) => hwStatus(h) === 'done').length,
  };
  const rows = homeworks
    .filter((h) => filter === 'all' || hwStatus(h) === filter)
    .filter((h) => !q || h.title.toLowerCase().includes(q.toLowerCase()))
    .filter((h) => !who || h.studentIds.includes(who))
    .sort((a, b) => {
      if (!sort) return 0;
      const va = sort.key === 'due' ? a.dueInDays : -a.sentDaysAgo;
      const vb = sort.key === 'due' ? b.dueInDays : -b.sentDaysAgo;
      return sort.dir === 'ascending' ? va - vb : vb - va;
    });
  const sortBy = (key: 'due' | 'sent') =>
    setSort((cur) => (cur?.key === key ? { key, dir: cur.dir === 'ascending' ? 'descending' : 'ascending' } : { key, dir: 'ascending' }));
  const dirOf = (key: 'due' | 'sent') => (sort?.key === key ? sort.dir : 'none');
  const justSent = highlight ? homeworks.find((h) => h.id === highlight) : undefined;

  const remind = (h: Homework) => {
    const late = h.studentIds.filter((s) => studentStatus(h, s) !== 'done').map((s) => student(s)!.name.split(' ')[0]);
    toast({ tone: 'ok', text: `Reminder sent to ${late.join(', ')}.` });
  };

  return (
    <>
      <PageHeader
        title="Homework"
        sub="Everything you sent to your students, in one place — Flexge content and AI Exercises."
        actions={
          <>
            <Button variant="outline" onClick={() => setOwnOpen(true)}><Icon name="clip" /> Your own material</Button>
            <Button variant="outline" onClick={() => go('/library?assign=1')}><Icon name="book" /> Assign from library</Button>
            <Button variant="primary" onClick={() => go('/ai/new?from=homework')}><Icon name="spark" /> Create with AI</Button>
          </>
        }
      />
      <div className="page">
        {justSent && (
          <div className="banner ok" role="status">
            <Icon name="check" />
            <span className="grow">
              <b>“{justSent.title}”</b> was sent to {justSent.groupId ? group(justSent.groupId)!.name : justSent.studentIds.map((s) => student(s)!.name).join(', ')} · due {fmtOffset(justSent.dueInDays)}. {justSent.notify?.now === false ? 'Students will see it in the app, without a notification.' : 'Students got a notification in the app and by email.'}{justSent.notify?.reminder ? ` A reminder goes out on ${fmtOffset(justSent.dueInDays - 1)} to anyone who hasn’t finished.` : ''}
            </span>
            <Button variant="outline" size="small" onClick={() => setOpen(justSent.id)}>See details</Button>
          </div>
        )}

        {LESSONS.filter((l) => l.daysAgo === 0 && !homeworks.some((h) => h.studentIds.includes(l.studentId) && h.sentDaysAgo === 0)).map((l) => {
          const st = student(l.studentId)!;
          return (
            <div key={l.id} className="banner ai">
              <Avatar name={st.name} color={st.color} size={26} />
              <span className="grow">You had a class with <b>{st.name}</b> today: “{l.title}”. Send a short review as homework?</span>
              <LinkButton variant="outline" size="small" href={`#/lessons/${l.id}`}>See class summary</LinkButton>
              <Button variant="outline" size="small" onClick={() => go(lessonHomeworkLink(l))}><Icon name="spark" size={14} /> Create from this class</Button>
            </div>
          );
        })}
        <Tabs label="View" value={view} onChange={(v) => setView(v as any)} items={[{ value: 'homework', label: 'By homework' }, { value: 'student', label: 'By student' }]} />
        {view === 'homework' ? (
          <>
        <div className="stats" role="group" aria-label="Filter by status">
          {(['all', 'pending', 'late', 'done'] as const).map((k) => (
            <button key={k} className={'stat' + (filter === k ? ' on' : '')} aria-pressed={filter === k} onClick={() => setFilter(k)}>
              <span className="muted small">{k === 'all' ? 'All homework' : STATUS_LABEL[k]}</span>
              <span className="n" style={{ color: k === 'late' && counts.late ? 'var(--bad)' : k === 'done' ? 'var(--ok)' : 'var(--navy)' }}>{counts[k]}</span>
            </button>
          ))}
        </div>

        <div className="row">
          <div className="grow" style={{ maxWidth: 380 }}><SearchInput aria-label="Search homework" placeholder="Search by exercise name" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div style={{ width: 220 }}><Select aria-label="Filter by student" value={who} onChange={(e) => setWho(e.target.value)}>
            <option value="">All students</option>
            {students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select></div>
        </div>

        <div className="table-wrap">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Homework</TableHead>
                <TableHead>Sent to</TableHead>
                <TableHead onSort={() => sortBy('sent')} sortDirection={dirOf('sent')}>Sent</TableHead>
                <TableHead onSort={() => sortBy('due')} sortDirection={dirOf('due')}>Due</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Avg. score</TableHead>
                <TableHead><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((h) => {
                const st = hwStatus(h);
                const done = h.doneBy.length;
                const scores = Object.values(h.scores);
                return (
                  <TableRow key={h.id} style={h.id === highlight ? { outline: '2px solid var(--green-lv)', outlineOffset: -2 } : undefined}>
                    <TableCell>
                      <button className="link-btn" style={{ textDecoration: 'none', color: 'var(--ink)', textAlign: 'left' }} onClick={() => setOpen(h.id)}>
                        <div className="strong">{h.title}</div>
                      </button>
                      <div style={{ marginTop: 4 }}>
                        <KindBadge h={h} />
                        {(h.attachments?.length ?? 0) > 0 && h.kind !== 'own' && <Badge tone="neutral" startIcon={<Icon name="clip" />} title="Has attached material">{h.attachments!.length}</Badge>}
                        {h.countsForGoal && <Badge tone="success" title="Counts towards the student’s weekly goal">◎ Goal</Badge>}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="row" style={{ gap: 6, flexWrap: 'nowrap' }}>
                        <span className="row" style={{ gap: 0, flexWrap: 'nowrap' }}>
                          {h.studentIds.slice(0, 3).map((s, i) => <span key={s} style={{ marginLeft: i ? -8 : 0, border: '2px solid var(--ds-surface)', borderRadius: '50%', display: 'inline-flex' }}><Avatar name={student(s)!.name} color={student(s)!.color} size={26} /></span>)}
                        </span>
                        <span>{h.groupId ? group(h.groupId)!.name : h.studentIds.map((s) => student(s)!.name).join(', ')}</span>
                      </div>
                    </TableCell>
                    <TableCell className="muted">{fmtOffset(-h.sentDaysAgo)}</TableCell>
                    <TableCell style={{ color: st === 'late' ? 'var(--bad)' : undefined, fontWeight: st === 'late' ? 600 : 400 }}>{fmtOffset(h.dueInDays)}</TableCell>
                    <TableCell>
                      <Badge tone={STATUS_TONE[st]}>{STATUS_LABEL[st]}</Badge>
                      {h.studentIds.length > 1 && <div className="hint" style={{ marginTop: 4 }}>{done}/{h.studentIds.length} done</div>}
                    </TableCell>
                    <TableCell>{h.kind === 'own' && Object.values(h.submissions ?? {}).filter((x) => !x.reviewed).length > 0
                      ? <Badge tone="warning">{Object.values(h.submissions ?? {}).filter((x) => !x.reviewed).length} to review</Badge>
                      : scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) + '%' : <span className="muted">—</span>}</TableCell>
                    <TableCell align="right">
                      <DropdownMenu
                        label={`Actions for ${h.title}`}
                        align="end"
                        trigger={<IconButton variant="ghost" size="small" label={`Actions for ${h.title}`} icon={<Icon name="dots" />} />}
                        items={[
                          { id: 'det', label: 'View details and edit', icon: <Icon name="edit" />, onSelect: () => setOpen(h.id) },
                          ...(h.kind === 'ai' ? [{ id: 'open', label: 'Open exercise', icon: <Icon name="eye" />, onSelect: () => go(`/ai/${h.refId}`) }] : []),
                          ...(st !== 'done' ? [{ id: 'rem', label: 'Remind students', icon: <Icon name="bell" />, onSelect: () => remind(h) }] : []),
                          { id: 'sep', separator: true },
                          { id: 'del', label: 'Delete homework', destructive: true, icon: <Icon name="trash" />, onSelect: () => setDel(h) },
                        ]}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
              {!rows.length && (
                <TableRow>
                  <TableCell colSpan={7} style={{ textAlign: 'center', padding: 40 }}>
                    <div className="col" style={{ alignItems: 'center' }}>
                      <div className="strong">No homework here</div>
                      <div className="muted">Try another filter, or send something new.</div>
                      <Button variant="outline" onClick={() => go('/ai/new')}><Icon name="spark" /> Create with AI</Button>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
          </>
        ) : (
          <ByStudent onOpen={setOpen} />
        )}
      </div>

      {ownOpen && (
        <SendDrawer
          kind="own" refId="" title="" origin="own-material"
          presetStudents={route.query.student ? [route.query.student] : []}
          onClose={() => { setOwnOpen(false); if (route.query.own) go('/homework'); }}
          onSent={(id) => { setOwnOpen(false); if (id) go(`/homework?sent=${id}`); }}
        />
      )}
      {open && <HomeworkDetails id={open} onClose={() => setOpen(null)} onDelete={(h) => { setOpen(null); setDel(h); }} onRemind={remind} />}
      {del && (
        <Modal
          title="Delete this homework?"
          onClose={() => setDel(null)}
          footer={
            <>
              <Button variant="outline" onClick={() => setDel(null)}>Cancel</Button>
              <Button variant="destructive" onClick={() => { deleteHomework(del.id); toast({ text: `“${del.title}” was deleted.` }); setDel(null); }}>Delete</Button>
            </>
          }
        >
          <p style={{ margin: 0 }}>Students will no longer see <b>“{del.title}”</b>. Their answers so far will be lost. {del.kind === 'own' ? 'Your attached files are removed with it.' : <>The exercise itself stays in your {del.kind === 'ai' ? 'AI Exercises' : 'library'}.</>}</p>
        </Modal>
      )}
    </>
  );
}

function HomeworkDetails({ id, onClose, onDelete, onRemind }: { id: string; onClose: () => void; onDelete: (h: Homework) => void; onRemind: (h: Homework) => void }) {
  const { homeworks, student, group, updateHomework, toast } = useApp();
  const h = homeworks.find((x) => x.id === id);
  const [title, setTitle] = useState(h?.title ?? '');
  const [due, setDue] = useState(toIso(addDays(h?.dueInDays ?? 0)));
  const [msg, setMsg] = useState(h?.message ?? '');
  if (!h) return null;
  const dirty = title !== h.title || offsetFromIso(due) !== h.dueInDays || msg.trim() !== (h.message ?? '');
  return (
    <Drawer
      title="Homework details"
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={() => onDelete(h)}><Icon name="trash" /> Delete</Button>
          <span className="grow" />
          <Button variant="outline" onClick={onClose}>Close</Button>
          <Button variant="primary" disabled={!dirty} onClick={() => { updateHomework(h.id, { title, dueInDays: offsetFromIso(due), message: msg.trim() || undefined }); toast({ tone: 'ok', text: 'Changes saved. Students see the update right away.' }); onClose(); }}>Save changes</Button>
        </>
      }
    >
      <div className="row">
        <KindBadge h={h} />
        <span className="muted small">Sent {fmtOffset(-h.sentDaysAgo)}{h.groupId ? ` to ${group(h.groupId)!.name}` : ''}</span>
      </div>
      <div className="field">
        <label htmlFor="hd-title">Title</label>
        <Input id="hd-title" value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="hd-due">Due date</label>
        <Input id="hd-due" type="date" lang="en-GB" value={due} onChange={(x) => setDue(x.target.value)} />
      </div>
      <label className="row" style={{ cursor: 'pointer' }}>
        <Switch checked={!!h.countsForGoal} onChange={(x) => updateHomework(h.id, { countsForGoal: x.target.checked })} />
        Counts towards the weekly goal
      </label>
      <div className="field">
        <label htmlFor="hd-msg">Instructions for the student</label>
        <Textarea id="hd-msg" style={{ minHeight: 80 }} maxLength={1000} placeholder="No instructions yet. Add a short note the student reads before starting." value={msg} onChange={(e) => setMsg(e.target.value)} />
      </div>
      <AttachmentsEditor h={h} />
      <div className="card row small" style={{ padding: '10px 12px', gap: 8, flexWrap: 'nowrap', alignItems: 'flex-start' }}>
        <Icon name="bell" size={16} />
        <span className="grow">
          {h.notify?.now === false ? 'Students were not notified when it was sent.' : 'Students were notified in the app and by email.'}{' '}
          {h.notify?.reminder ? (h.dueInDays >= 1 ? `Automatic reminder on ${fmtOffset(h.dueInDays - 1)}.` : 'Automatic reminder already sent.') : 'No automatic reminder.'}
        </span>
        {h.dueInDays >= 1 && (
          <Switch aria-label="Automatic reminder" checked={!!h.notify?.reminder} onChange={(x) => updateHomework(h.id, { notify: { now: h.notify?.now ?? true, reminder: x.target.checked } })} />
        )}
      </div>

      <div className="col">
        <div className="spread">
          <span className="label">Students</span>
          {hwStatus(h) !== 'done' && <Button variant="outline" size="small" onClick={() => onRemind(h)}><Icon name="bell" size={14} /> Remind pending</Button>}
        </div>
        {h.studentIds.map((sid) => {
          const s = student(sid)!;
          const st = studentStatus(h, sid);
          return (
            <div key={sid} className="card" style={{ padding: '10px 12px' }}>
              <div className="row" style={{ flexWrap: 'nowrap' }}>
                <Avatar name={s.name} color={s.color} size={30} />
                <a className="grow strong" href={`#/students/${sid}`} style={{ color: 'var(--ink)', textDecoration: 'none' }}>{s.name}</a>
                {h.scores[sid] != null && <span className="strong">{h.scores[sid]}%</span>}
                <Badge tone={STATUS_TONE[st]}>{STATUS_LABEL[st]}</Badge>
              </div>
              {h.kind === 'own' && <SubmissionBlock h={h} sid={sid} />}
              {h.kind !== 'own' && st === 'done' && (h.scores[sid] ?? 100) < 100 && (MISTAKES[sid] ?? []).length > 0 && (
                <details style={{ marginTop: 8 }}>
                  <summary className="small" style={{ cursor: 'pointer', color: 'var(--navy-2)' }}>See mistakes</summary>
                  <div className="col" style={{ gap: 6, marginTop: 6 }}>
                    <MistakesList sid={sid} compact />
                    <LibrarySuggest compact need={{ grammar: MISTAKES[sid][0].topic, label: MISTAKES[sid].map((m) => m.topic).join(' '), level: s.level }} studentId={sid} origin="mistakes" aiLabel="Practise with AI" aiLink={practiceMistakesLink(sid)} />
                  </div>
                </details>
              )}
            </div>
          );
        })}
      </div>
      {h.kind === 'ai' && (
        <Button variant="outline" onClick={() => go(`/ai/${h.refId}`)}><Icon name="eye" /> See the exercise</Button>
      )}
      {h.kind === 'own' && h.attachments?.some((a) => a.kind === 'file') && (() => {
        const f = h.attachments!.find((a) => a.kind === 'file')!;
        const qp = new URLSearchParams({ source: 'pdf', pdf: f.name, from: 'own-material', title: h.title });
        if (h.studentIds.length === 1) qp.set('student', h.studentIds[0]);
        return (
          <Button variant="outline" onClick={() => go(`/ai/new?${qp.toString()}`)}><Icon name="spark" /> Create a practice with AI from “{f.name}”</Button>
        );
      })()}
    </Drawer>
  );
}

/** Own material: what the student sent back, and the teacher's feedback. */
function SubmissionBlock({ h, sid }: { h: Homework; sid: string }) {
  const { reviewSubmission, toast, student } = useApp();
  const sub = h.submissions?.[sid];
  const [fb, setFb] = useState(sub?.feedback ?? '');
  const first = student(sid)!.name.split(' ')[0];
  if (!h.responseType || h.responseType === 'none') return null;
  if (!sub) return <div className="hint" style={{ marginTop: 6 }}>Waiting for {first}’s {h.responseType === 'text' ? 'written answer' : h.responseType === 'audio' ? 'audio' : 'file'}.</div>;
  return (
    <div className="col" style={{ gap: 8, marginTop: 8 }}>
      <div className="spread small">
        <span className="muted">Sent {sub.daysAgo === 0 ? 'today' : sub.daysAgo === 1 ? 'yesterday' : `${sub.daysAgo} days ago`}</span>
        {sub.reviewed ? <Badge tone="success">Feedback sent</Badge> : <Badge tone="warning">To review</Badge>}
      </div>
      {sub.kind === 'text' && <blockquote className="small" style={{ margin: 0, padding: '8px 12px', borderLeft: '3px solid var(--ds-border-default, #ccc)', background: 'var(--ds-surface-subtle, transparent)' }}>{sub.text}</blockquote>}
      {sub.kind === 'audio' && (
        <div className="row small" style={{ gap: 8 }}>
          <Button variant="outline" size="small" onClick={() => toast({ text: 'Audio playback is simulated in the prototype.' })}><Icon name="play" size={14} /> Play</Button>
          <span className="muted">Audio · {Math.floor((sub.seconds ?? 0) / 60)}:{String((sub.seconds ?? 0) % 60).padStart(2, '0')}</span>
        </div>
      )}
      {sub.kind === 'file' && <div className="row small" style={{ gap: 6 }}><Icon name="file" size={16} /> {sub.name}</div>}
      <label className="sr-only" htmlFor={`fb-${h.id}-${sid}`}>Feedback for {first}</label>
      <Textarea id={`fb-${h.id}-${sid}`} style={{ minHeight: 60 }} placeholder={`Feedback for ${first} — e.g. Great story! Check “have gone” → “went”.`} value={fb} onChange={(e) => setFb(e.target.value)} />
      <div className="row" style={{ gap: 8 }}>
        <Button variant="primary" size="small" disabled={!fb.trim() || fb.trim() === (sub.feedback ?? '')} onClick={() => { reviewSubmission(h.id, sid, fb.trim()); toast({ tone: 'ok', text: `Feedback sent to ${first} in the app.` }); }}>
          {sub.reviewed ? 'Update feedback' : 'Send feedback'}
        </Button>
        <span className="hint">{first} sees it in the Student App, under this homework.</span>
      </div>
    </div>
  );
}


function AttachmentsEditor({ h }: { h: Homework }) {
  const { updateHomework, toast } = useApp();
  const list = h.attachments ?? [];
  const [adding, setAdding] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [link, setLink] = useState('');
  const set = (a: Attachment[]) => updateHomework(h.id, { attachments: a.length ? a : undefined });
  const addFiles = (fl: FileList | null) => {
    if (!fl) return;
    set([...list, ...Array.from(fl).map((f) => ({ id: 'a' + Math.random().toString(36).slice(2, 8), kind: 'file' as const, name: f.name, size: f.size }))]);
    toast({ tone: 'ok', text: 'Material added. Students see it right away.' });
  };
  const addLink = () => {
    const url = link.trim();
    if (!/^https?:\/\/\S+\.\S+/.test(url)) return toast({ tone: 'bad', text: 'Paste a full link, starting with https://' });
    let name = url;
    try { const u = new URL(url); name = u.hostname.replace(/^www\./, '') + (u.pathname !== '/' ? u.pathname : ''); } catch {}
    set([...list, { id: 'a' + Math.random().toString(36).slice(2, 8), kind: 'link', name, url }]);
    setLink(''); setAdding(false);
  };
  return (
    <div className="field">
      <span className="label">Material</span>
      {list.length ? (
        <ul className="att-list">
          {list.map((f) => (
            <li key={f.id} className="att">
              <span className="att-ic"><Icon name={f.kind === 'link' ? 'link' : 'file'} size={16} /></span>
              <span className="grow col" style={{ gap: 0, minWidth: 0 }}>
                {f.url ? <a className="att-name" href={f.url} target="_blank" rel="noreferrer">{f.name}</a> : <span className="att-name">{f.name}</span>}
                <span className="hint">{f.kind === 'link' ? 'Link' : fmtSize(f.size)}</span>
              </span>
              {f.url && <IconButton label={`Open ${f.name}`} variant="ghost" size="small" icon={<Icon name="external" />} onClick={() => window.open(f.url, '_blank', 'noreferrer')} />}
              <IconButton label={`Remove ${f.name}`} variant="ghost" size="small" icon={<Icon name="trash" />} onClick={() => set(list.filter((x) => x.id !== f.id))} />
            </li>
          ))}
        </ul>
      ) : <span className="hint">No material attached.</span>}
      <div className="row" style={{ gap: 8 }}>
        <input ref={fileRef} type="file" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
        <Button variant="outline" size="small" startIcon={<Icon name="clip" />} onClick={() => fileRef.current?.click()}>Attach file</Button>
        <Button variant="outline" size="small" startIcon={<Icon name="link" />} onClick={() => setAdding((v) => !v)}>Add link</Button>
      </div>
      {adding && (
        <div className="row" style={{ gap: 8, flexWrap: 'nowrap' }}>
          <Input aria-label="Link" autoFocus placeholder="https://" value={link} onChange={(e) => setLink(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addLink()} />
          <Button variant="secondary" size="small" onClick={addLink}>Add</Button>
        </div>
      )}
    </div>
  );
}

export function practiceMistakesLink(sid: string) {
  const m = MISTAKES[sid] ?? [];
  const p = new URLSearchParams({ student: sid, from: 'mistakes', practice: 'gap,mc' });
  if (m[0]) { p.set('grammar', m[0].topic); p.set('topic', 'Review of homework mistakes'); }
  return '/ai/new?' + p.toString();
}

export function MistakesList({ sid, compact }: { sid: string; compact?: boolean }) {
  const list = MISTAKES[sid] ?? [];
  if (!list.length) return <div className="muted small">No mistakes recorded.</div>;
  return (
    <div className="col" style={{ gap: 6 }}>
      {list.slice(0, compact ? 2 : undefined).map((m, i) => (
        <div key={i} className="card" style={{ padding: '8px 10px' }}>
          <div className="small">{m.q}</div>
          <div className="row small" style={{ gap: 8, marginTop: 2 }}>
            <span style={{ color: 'var(--bad)', textDecoration: 'line-through' }}>{m.given}</span>
            <span style={{ color: 'var(--ok)', fontWeight: 600 }}>✓ {m.correct}</span>
            <span className="hint">· {m.topic}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function ByStudent({ onOpen }: { onOpen: (id: string) => void }) {
  const { students, homeworks } = useApp();
  const [openS, setOpenS] = useState<string | null>(null);
  const [mist, setMist] = useState<string | null>(null);
  const ms = students.find((s) => s.id === mist);
  return (
    <div className="col" style={{ gap: 10 }}>
      {students.map((s) => {
        const hs = homeworks.filter((h) => h.studentIds.includes(s.id));
        const st = { pending: 0, late: 0, done: 0 } as Record<HwStatus, number>;
        hs.forEach((h) => st[studentStatus(h, s.id)]++);
        const scores = hs.map((h) => h.scores[s.id]).filter((x) => x != null) as number[];
        const nm = (MISTAKES[s.id] ?? []).length;
        const expanded = openS === s.id;
        return (
          <article key={s.id} className="card" style={{ padding: '12px 16px' }}>
            <div className="row" style={{ flexWrap: 'nowrap' }}>
              <Avatar name={s.name} color={s.color} />
              <div className="col grow" style={{ gap: 2 }}>
                <a href={`#/students/${s.id}`} className="strong" style={{ color: 'var(--ink)', textDecoration: 'none' }}>{s.name}</a>
                <div className="row" style={{ gap: 6 }}>
                  {st.late > 0 && <Badge tone="danger">{st.late} late</Badge>}
                  {st.pending > 0 && <Badge tone="warning">{st.pending} pending</Badge>}
                  {st.done > 0 && <Badge tone="success">{st.done} done</Badge>}
                  {!hs.length && <span className="hint">No homework yet</span>}
                  {scores.length > 0 && <span className="hint">· avg. {Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)}%</span>}
                </div>
              </div>
              {nm > 0 && <Button variant="outline" size="small" onClick={() => setMist(s.id)}><Icon name="alert" size={14} /> {nm} mistake{nm > 1 ? 's' : ''} to review</Button>}
              <Button variant="outline" size="small" aria-expanded={expanded} onClick={() => setOpenS(expanded ? null : s.id)}>{expanded ? 'Hide' : 'See'} homework <Icon name={expanded ? 'up' : 'down'} size={14} /></Button>
            </div>
            {expanded && (
              <div className="col" style={{ gap: 6, marginTop: 10, paddingLeft: 46 }}>
                {hs.map((h) => {
                  const k = studentStatus(h, s.id);
                  return (
                    <button key={h.id} className="card row" style={{ padding: '8px 12px', cursor: 'pointer', background: 'var(--ds-surface)', textAlign: 'left', flexWrap: 'nowrap' }} onClick={() => onOpen(h.id)}>
                      <span className="grow strong small">{h.title}</span>
                      <KindBadge h={h} short />
                      <span className="small muted">Due {fmtOffset(h.dueInDays)}</span>
                      <Badge tone={STATUS_TONE[k]}>{STATUS_LABEL[k]}</Badge>
                      <span className="small" style={{ width: 40, textAlign: 'right' }}>{h.scores[s.id] != null ? h.scores[s.id] + '%' : '—'}</span>
                    </button>
                  );
                })}
                {!hs.length && <span className="muted small">Nothing sent yet.</span>}
              </div>
            )}
          </article>
        );
      })}
      {ms && (
        <Drawer
          title={`${ms.name.split(' ')[0]}’s mistakes`}
          onClose={() => setMist(null)}
          footer={<Button variant="outline" onClick={() => setMist(null)}>Close</Button>}
        >
          <div className="muted small">Wrong answers from all homework, in one place.</div>
          <MistakesList sid={ms.id} />
          {(MISTAKES[ms.id] ?? []).length > 0 && (
            <LibrarySuggest need={{ grammar: MISTAKES[ms.id][0].topic, label: MISTAKES[ms.id].map((m) => m.topic).join(' '), level: ms.level }} studentId={ms.id} origin="mistakes" aiLabel="Practise these mistakes with AI" aiLink={practiceMistakesLink(ms.id)} />
          )}
        </Drawer>
      )}
    </div>
  );
}
