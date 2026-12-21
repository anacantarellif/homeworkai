import { useState } from 'react';
import { LEVELS, LibraryItem } from '../data';
import { LIBRARY } from '../data';
import { alreadySent, go, sentAgo, studentStatus, useApp } from '../store';
import { Icon, LevelBadge, Modal, PageHeader, SelectBar } from '../components/ui';
import SendDrawer from '../components/SendDrawer';
import { Badge, Button, Checkbox, SearchInput, Toggle } from '../design-system';

export default function Library() {
  const { route, student, homeworks } = useApp();
  const sid = route.query.student;
  const s = student(sid);
  const [q, setQ] = useState(route.query.q ?? '');
  const [lv, setLv] = useState<string>(s?.level ?? '');
  const [send, setSend] = useState<LibraryItem | null>(null);
  const [prev, setPrev] = useState<LibraryItem | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [sendMany, setSendMany] = useState(false);
  const toggle = (id: string) => setPicked((x) => (x.includes(id) ? x.filter((y) => y !== id) : [...x, id]));

  const term = q.trim().toLowerCase();
  const rows = LIBRARY.filter((l) => (!lv || l.level === lv) && (!term || l.title.toLowerCase().includes(term) || l.tags.some((t) => t.includes(term) || term.includes(t))));
  const aiLink = `/ai/new?from=library${term ? '&topic=' + encodeURIComponent(q.trim()) : ''}${sid ? '&student=' + sid : ''}`;

  return (
    <>
      <PageHeader
        title={route.query.assign || s ? 'Assign homework' : 'Lesson Plan Library'}
        crumbs={s ? [{ label: 'Students', to: '/students' }, { label: s.name, to: `/students/${s.id}` }, { label: 'Assign homework' }] : route.query.assign ? [{ label: 'Homework', to: '/homework' }, { label: 'Assign homework' }] : undefined}
        sub={s ? `Choose something for ${s.name} (${s.level}) — or create it with AI.` : 'Flexge content you can send as homework.'}
      />
      <div className="page">
        <div className="row">
          <div className="grow" style={{ maxWidth: 480 }}>
            <SearchInput aria-label="Search the library" placeholder="Search a topic, grammar point or skill" value={q} onChange={(e) => setQ(e.target.value)} autoFocus endAction={q ? { icon: <Icon name="x" />, label: 'Clear search', onClick: () => setQ('') } : undefined} />
          </div>
          <div className="row" role="group" aria-label="Level" style={{ gap: 6 }}>
            <Toggle size="small" roundness="round" pressed={!lv} onClick={() => setLv('')}>All levels</Toggle>
            {LEVELS.map((l) => (
              <Toggle size="small" roundness="round" pressed={lv === l} key={l} onClick={() => setLv(l)}>{l}</Toggle>
            ))}
          </div>
        </div>

        {rows.length > 0 && (
          <div className="banner ai">
            <Icon name="spark" />
            <span className="grow">
              <b>Didn’t find exactly what you need?</b> Create a practice with AI{s ? ` made for ${s.name.split(' ')[0]}` : ''} — any topic, in a few minutes.
            </span>
            <Button variant="outline" size="small" onClick={() => go(aiLink)}>Create with AI</Button>
          </div>
        )}

        {rows.length === 0 ? (
          <div className="card pad col" style={{ alignItems: 'center', textAlign: 'center', padding: 40, gap: 12 }}>
            <span style={{ width: 52, height: 52, borderRadius: 14, background: 'var(--ai-soft)', color: 'var(--ai)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="spark" size={26} /></span>
            <div className="strong" style={{ fontSize: 17 }}>No Flexge content about “{q}”{lv ? ` for ${lv}` : ''}</div>
            <div className="muted" style={{ maxWidth: 440 }}>You can generate a practice about this topic with AI. You review everything before the student sees it.</div>
            <Button variant="accent" size="large" onClick={() => go(aiLink)}>
              <Icon name="spark" /> Generate a practice about “{q}”
            </Button>
            {lv && <Button variant="ghost" size="small" onClick={() => setLv('')}>or search all levels</Button>}
          </div>
        ) : (
          <div className="grid-3">
            {rows.map((l) => (
              <article key={l.id} className={'card pad col' + (picked.includes(l.id) ? ' is-picked' : '')} style={{ gap: 10, ...(picked.includes(l.id) ? { borderColor: 'var(--navy-2)', boxShadow: 'inset 0 0 0 1px var(--navy-2)' } : {}) }}>
                <div className="spread">
                  <span className="row" style={{ gap: 8 }}>
                    <Checkbox aria-label={`Select ${l.title}`} checked={picked.includes(l.id)} onCheckedChange={() => toggle(l.id)} />
                    <Badge tone="info">{l.skill}</Badge>
                  </span>
                  <LevelBadge level={l.level} />
                </div>
                <div className="strong" style={{ fontSize: 15 }}>{l.title}</div>
                <div className="muted small">{l.minutes} min · Flexge content</div>
                {(() => {
                  if (s) {
                    const prev = alreadySent(homeworks, 'flexge', l.id, s.id);
                    if (!prev) return null;
                    const st = studentStatus(prev, s.id);
                    return <Badge tone={st === 'done' ? 'success' : 'warning'} startIcon={<Icon name="check" />}>Sent to {s.name.split(' ')[0]} {sentAgo(prev.sentDaysAgo)} · {st === 'done' ? 'done' : st === 'late' ? 'overdue' : 'pending'}</Badge>;
                  }
                  const who = Array.from(new Set(homeworks.filter((h) => h.kind === 'flexge' && h.refId === l.id).flatMap((h) => h.studentIds)));
                  return who.length ? <span className="hint row" style={{ gap: 4 }}><Icon name="check" size={13} /> Already sent to {who.length === 1 ? student(who[0])!.name.split(' ')[0] : `${who.length} students`}</span> : null;
                })()}
                <div className="row" style={{ marginTop: 'auto' }}>
                  <Button variant="outline" size="small" onClick={() => setPrev(l)}><Icon name="eye" size={14} /> Preview</Button>
                  <Button variant="primary" size="small" onClick={() => setSend(l)}><Icon name="send" size={14} /> Send as homework</Button>
                </div>
              </article>
            ))}
          </div>
        )}
        <SelectBar count={picked.length} onClear={() => setPicked([])} onSend={() => setSendMany(true)} />
      </div>

      {sendMany && (
        <SendDrawer kind="flexge" refId={picked[0]} title="" presetStudents={sid ? [sid] : []} origin="library" items={picked.map((id) => ({ kind: 'flexge' as const, refId: id, title: LIBRARY.find((x) => x.id === id)!.title }))} onClose={() => setSendMany(false)} onSent={(id) => go(`/homework?sent=${id}`)} />
      )}
      {send && (
        <SendDrawer
          kind="flexge"
          refId={send.id}
          title={send.title}
          presetStudents={sid ? [sid] : []}
          presetDue={route.query.due ? Number(route.query.due) : undefined}
          origin={route.query.due ? 'planner' : 'library'}
          onClose={() => setSend(null)}
          onSent={(id) => go(`/homework?sent=${id}`)}
        />
      )}
      {prev && (
        <Modal title={prev.title} onClose={() => setPrev(null)} footer={<><Button variant="outline" onClick={() => setPrev(null)}>Close</Button><Button variant="primary" onClick={() => { setSend(prev); setPrev(null); }}>Send as homework</Button></>}>
          <div className="row"><LevelBadge level={prev.level} /><Badge tone="info">{prev.skill}</Badge><span className="muted small">{prev.minutes} min</span></div>
          <div className="card pad muted small">Preview of Flexge content (not part of this prototype).</div>
        </Modal>
      )}
    </>
  );
}
