import { useState } from 'react';
import { Homework } from '../data';
import { fmtOffset, go, hwStatus, offsetFromIso, studentStatus, toIso, addDays, useApp, HwStatus } from '../store';
import { Avatar, DateField, Drawer, Icon, Menu, Modal, PageHeader } from '../components/ui';

const STATUS_LABEL: Record<HwStatus, string> = { pending: 'Pending', late: 'Late', done: 'Done' };

export default function HomeworkHub() {
  const { homeworks, student, group, route, toast, students } = useApp();
  const [filter, setFilter] = useState<'all' | HwStatus>((route.query.filter as any) || 'all');
  const [q, setQ] = useState('');
  const [who, setWho] = useState('');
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
    .filter((h) => !who || h.studentIds.includes(who));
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
            <button className="btn" onClick={() => go('/library?assign=1')}><Icon name="book" /> Assign from library</button>
            <button className="btn primary" onClick={() => go('/ai/new')}><Icon name="spark" /> Create with AI</button>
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
            <button className="btn sm" onClick={() => setOpen(justSent.id)}>See details</button>
          </div>
        )}

        <div className="stats" role="group" aria-label="Filter by status">
          {(['all', 'pending', 'late', 'done'] as const).map((k) => (
            <button key={k} className={'stat' + (filter === k ? ' on' : '')} aria-pressed={filter === k} onClick={() => setFilter(k)}>
              <span className="muted small">{k === 'all' ? 'All homework' : STATUS_LABEL[k]}</span>
              <span className="n" style={{ color: k === 'late' && counts.late ? 'var(--bad)' : k === 'done' ? 'var(--ok)' : 'var(--navy)' }}>{counts[k]}</span>
            </button>
          ))}
        </div>

        <div className="row">
          <div className="search grow" style={{ maxWidth: 380 }}>
            <Icon name="search" />
            <input aria-label="Search homework" placeholder="Search by exercise name" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <select className="select" style={{ width: 220 }} aria-label="Filter by student" value={who} onChange={(e) => setWho(e.target.value)}>
            <option value="">All students</option>
            {students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>

        <div className="table-wrap">
          <table className="t">
            <thead>
              <tr>
                <th>Homework</th>
                <th>Sent to</th>
                <th>Sent</th>
                <th>Due</th>
                <th>Status</th>
                <th>Avg. score</th>
                <th><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((h) => {
                const st = hwStatus(h);
                const done = h.doneBy.length;
                const scores = Object.values(h.scores);
                return (
                  <tr key={h.id} className="clickable" style={h.id === highlight ? { outline: '2px solid var(--green-lv)', outlineOffset: -2 } : undefined}>
                    <td>
                      <button className="link-btn" style={{ textDecoration: 'none', color: 'var(--ink)', textAlign: 'left' }} onClick={() => setOpen(h.id)}>
                        <div className="strong">{h.title}</div>
                      </button>
                      <div style={{ marginTop: 4 }}>
                        {h.kind === 'ai' ? <span className="badge ai">✦ AI Exercise</span> : <span className="badge flexge">Flexge content</span>}
                      </div>
                    </td>
                    <td>
                      <div className="row" style={{ gap: 6, flexWrap: 'nowrap' }}>
                        <span className="row" style={{ gap: 0, flexWrap: 'nowrap' }}>
                          {h.studentIds.slice(0, 3).map((s, i) => <span key={s} style={{ marginLeft: i ? -8 : 0, border: '2px solid #fff', borderRadius: '50%', display: 'inline-flex' }}><Avatar name={student(s)!.name} color={student(s)!.color} size={26} /></span>)}
                        </span>
                        <span>{h.groupId ? group(h.groupId)!.name : h.studentIds.map((s) => student(s)!.name).join(', ')}</span>
                      </div>
                    </td>
                    <td className="muted">{fmtOffset(-h.sentDaysAgo)}</td>
                    <td style={{ color: st === 'late' ? 'var(--bad)' : undefined, fontWeight: st === 'late' ? 600 : 400 }}>{fmtOffset(h.dueInDays)}</td>
                    <td>
                      <span className={'badge ' + st}>{STATUS_LABEL[st]}</span>
                      {h.studentIds.length > 1 && <div className="hint" style={{ marginTop: 4 }}>{done}/{h.studentIds.length} done</div>}
                    </td>
                    <td>{scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) + '%' : <span className="muted">—</span>}</td>
                    <td style={{ textAlign: 'right' }}>
                      <Menu trigger={(t) => <button className="icon-btn" aria-label={`Actions for ${h.title}`} onClick={t}><Icon name="dots" /></button>}>
                        {(close) => (
                          <>
                            <button onClick={() => { close(); setOpen(h.id); }}>View details and edit</button>
                            {h.kind === 'ai' && <button onClick={() => { close(); go(`/ai/${h.refId}`); }}>Open exercise</button>}
                            {st !== 'done' && <button onClick={() => { close(); remind(h); }}>Remind students</button>}
                            <hr />
                            <button style={{ color: 'var(--bad)' }} onClick={() => { close(); setDel(h); }}>Delete homework</button>
                          </>
                        )}
                      </Menu>
                    </td>
                  </tr>
                );
              })}
              {!rows.length && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 40 }}>
                    <div className="col" style={{ alignItems: 'center' }}>
                      <div className="strong">No homework here</div>
                      <div className="muted">Try another filter, or send something new.</div>
                      <button className="btn ai" onClick={() => go('/ai/new')}><Icon name="spark" /> Create with AI</button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {open && <HomeworkDetails id={open} onClose={() => setOpen(null)} onDelete={(h) => { setOpen(null); setDel(h); }} onRemind={remind} />}
      {del && (
        <Modal
          title="Delete this homework?"
          onClose={() => setDel(null)}
          footer={
            <>
              <button className="btn" onClick={() => setDel(null)}>Cancel</button>
              <button className="btn danger primary" onClick={() => { deleteHomework(del.id); toast({ text: `“${del.title}” was deleted.` }); setDel(null); }}>Delete</button>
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
          <button className="btn danger" onClick={() => onDelete(h)}><Icon name="trash" /> Delete</button>
          <span className="grow" />
          <button className="btn" onClick={onClose}>Close</button>
          <button className="btn primary" disabled={!dirty} onClick={() => { updateHomework(h.id, { title, dueInDays: offsetFromIso(due) }); toast({ tone: 'ok', text: 'Changes saved. Students will see the new title and due date.' }); onClose(); }}>Save changes</button>
        </>
      }
    >
      <div className="row">
        {h.kind === 'ai' ? <span className="badge ai">✦ AI Exercise</span> : <span className="badge flexge">Flexge content</span>}
        <span className="muted small">Sent {fmtOffset(-h.sentDaysAgo)}{h.groupId ? ` to ${group(h.groupId)!.name}` : ''}</span>
      </div>
      <div className="field">
        <label htmlFor="hd-title">Title</label>
        <input id="hd-title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="hd-due">Due date</label>
        <DateField id="hd-due" value={due} onChange={setDue} />
      </div>
      {h.message && <div className="card pad small"><div className="muted">Your message</div>“{h.message}”</div>}

      <div className="col">
        <div className="spread">
          <span className="label">Students</span>
          {hwStatus(h) !== 'done' && <button className="btn sm" onClick={() => onRemind(h)}><Icon name="bell" size={14} /> Remind pending</button>}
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
                <span className={'badge ' + st}>{STATUS_LABEL[st]}</span>
              </div>
            </div>
          );
        })}
      </div>
      {h.kind === 'ai' && (
        <button className="btn" onClick={() => go(`/ai/${h.refId}`)}><Icon name="eye" /> See the exercise</button>
      )}
    </Drawer>
  );
}
