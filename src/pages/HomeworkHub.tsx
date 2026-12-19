import { useState } from 'react';
import { Homework, LESSONS, MISTAKES } from '../data';
import { lessonHomeworkLink } from './Lesson';
import { fmtOffset, go, hwStatus, offsetFromIso, studentStatus, toIso, addDays, useApp, HwStatus } from '../store';
import { Avatar, Drawer, Icon, Modal, PageHeader, STATUS_TONE } from '../components/ui';
import { Badge, Button, DropdownMenu, IconButton, Input, LinkButton, SearchInput, Select, Switch, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Tabs } from '../design-system';

const STATUS_LABEL: Record<HwStatus, string> = { pending: 'Pending', late: 'Late', done: 'Done' };

export default function HomeworkHub() {
  const { homeworks, student, group, route, toast, students } = useApp();
  const [filter, setFilter] = useState<'all' | HwStatus>((route.query.filter as any) || 'all');
  const [q, setQ] = useState('');
  const [who, setWho] = useState('');
  const [sort, setSort] = useState<{ key: 'due' | 'sent'; dir: 'ascending' | 'descending' } | null>(null);
  const [view, setView] = useState<'homework' | 'student'>(route.query.view === 'student' ? 'student' : 'homework');
  const [open, setOpen] = useState<string | null>(null);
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
              <b>“{justSent.title}”</b> was sent to {justSent.groupId ? group(justSent.groupId)!.name : justSent.studentIds.map((s) => student(s)!.name).join(', ')} · due {fmtOffset(justSent.dueInDays)}. Students get a notification in the app.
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
                        {h.kind === 'ai' ? <Badge tone="accent">✦ AI Exercise</Badge> : <Badge tone="info">Flexge content</Badge>}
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
                    <TableCell>{scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) + '%' : <span className="muted">—</span>}</TableCell>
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
          <p style={{ margin: 0 }}>Students will no longer see <b>“{del.title}”</b>. Their answers so far will be lost. The exercise itself stays in your {del.kind === 'ai' ? 'AI Exercises' : 'library'}.</p>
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
  if (!h) return null;
  const dirty = title !== h.title || offsetFromIso(due) !== h.dueInDays;
  return (
    <Drawer
      title="Homework details"
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={() => onDelete(h)}><Icon name="trash" /> Delete</Button>
          <span className="grow" />
          <Button variant="outline" onClick={onClose}>Close</Button>
          <Button variant="primary" disabled={!dirty} onClick={() => { updateHomework(h.id, { title, dueInDays: offsetFromIso(due) }); toast({ tone: 'ok', text: 'Changes saved. Students will see the new title and due date.' }); onClose(); }}>Save changes</Button>
        </>
      }
    >
      <div className="row">
        {h.kind === 'ai' ? <Badge tone="accent">✦ AI Exercise</Badge> : <Badge tone="info">Flexge content</Badge>}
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
      {h.message && <div className="card pad small"><div className="muted">Your message</div>“{h.message}”</div>}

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
              {st === 'done' && (h.scores[sid] ?? 100) < 100 && (MISTAKES[sid] ?? []).length > 0 && (
                <details style={{ marginTop: 8 }}>
                  <summary className="small" style={{ cursor: 'pointer', color: 'var(--navy-2)' }}>See mistakes</summary>
                  <div className="col" style={{ gap: 6, marginTop: 6 }}>
                    <MistakesList sid={sid} compact />
                    <Button variant="outline" size="small" onClick={() => go(practiceMistakesLink(sid))}><Icon name="spark" size={14} /> Practise these mistakes</Button>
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
    </Drawer>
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
                      {h.kind === 'ai' ? <Badge tone="accent">✦ AI</Badge> : <Badge tone="info">Flexge</Badge>}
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
          footer={<><Button variant="outline" onClick={() => setMist(null)}>Close</Button><Button variant="accent" onClick={() => go(practiceMistakesLink(ms.id))}><Icon name="spark" /> Practise these mistakes</Button></>}
        >
          <div className="muted small">Wrong answers from all homework, in one place.</div>
          <MistakesList sid={ms.id} />
        </Drawer>
      )}
    </div>
  );
}
