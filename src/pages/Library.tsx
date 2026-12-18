import { useState } from 'react';
import { LEVELS, LibraryItem } from '../data';
import { LIBRARY } from '../data';
import { go, useApp } from '../store';
import { Icon, LevelBadge, Modal, PageHeader } from '../components/ui';
import SendDrawer from '../components/SendDrawer';

export default function Library() {
  const { route, student } = useApp();
  const sid = route.query.student;
  const s = student(sid);
  const [q, setQ] = useState(route.query.q ?? '');
  const [lv, setLv] = useState<string>(s?.level ?? '');
  const [send, setSend] = useState<LibraryItem | null>(null);
  const [prev, setPrev] = useState<LibraryItem | null>(null);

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
          <div className="search grow" style={{ maxWidth: 480 }}>
            <Icon name="search" />
            <input aria-label="Search the library" placeholder="Search a topic, grammar point or skill" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
            {q && <button className="link-btn" aria-label="Clear search" onClick={() => setQ('')}><Icon name="x" size={16} /></button>}
          </div>
          <div className="row" role="group" aria-label="Level" style={{ gap: 6 }}>
            <button className={'chip' + (!lv ? ' on' : '')} onClick={() => setLv('')}>All levels</button>
            {LEVELS.slice(0, 4).map((l) => (
              <button key={l} className={'chip' + (lv === l ? ' on' : '')} aria-pressed={lv === l} onClick={() => setLv(l)}>{l}</button>
            ))}
          </div>
        </div>

        {rows.length > 0 && (
          <div className="banner ai">
            <Icon name="spark" />
            <span className="grow">
              <b>Didn’t find exactly what you need?</b> Create a practice with AI{s ? ` made for ${s.name.split(' ')[0]}` : ''} — any topic, in a few minutes.
            </span>
            <button className="btn ai sm" onClick={() => go(aiLink)}>Create with AI</button>
          </div>
        )}

        {rows.length === 0 ? (
          <div className="card pad col" style={{ alignItems: 'center', textAlign: 'center', padding: 40, gap: 12 }}>
            <span style={{ width: 52, height: 52, borderRadius: 14, background: 'var(--ai-soft)', color: 'var(--ai)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="spark" size={26} /></span>
            <div className="strong" style={{ fontSize: 17 }}>No Flexge content about “{q}”{lv ? ` for ${lv}` : ''}</div>
            <div className="muted" style={{ maxWidth: 440 }}>You can generate a practice about this topic with AI. You review everything before the student sees it.</div>
            <button className="btn primary lg" style={{ background: 'var(--ai)', borderColor: 'var(--ai)' }} onClick={() => go(aiLink)}>
              <Icon name="spark" /> Generate a practice about “{q}”
            </button>
            {lv && <button className="link-btn" onClick={() => setLv('')}>or search all levels</button>}
          </div>
        ) : (
          <div className="grid-3">
            {rows.map((l) => (
              <article key={l.id} className="card pad col" style={{ gap: 10 }}>
                <div className="spread">
                  <span className="badge flexge">{l.skill}</span>
                  <LevelBadge level={l.level} />
                </div>
                <div className="strong" style={{ fontSize: 15 }}>{l.title}</div>
                <div className="muted small">{l.minutes} min · Flexge content</div>
                <div className="row" style={{ marginTop: 'auto' }}>
                  <button className="btn sm" onClick={() => setPrev(l)}><Icon name="eye" size={14} /> Preview</button>
                  <button className="btn sm primary" onClick={() => setSend(l)}><Icon name="send" size={14} /> Send as homework</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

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
        <Modal title={prev.title} onClose={() => setPrev(null)} footer={<><button className="btn" onClick={() => setPrev(null)}>Close</button><button className="btn primary" onClick={() => { setSend(prev); setPrev(null); }}>Send as homework</button></>}>
          <div className="row"><LevelBadge level={prev.level} /><span className="badge flexge">{prev.skill}</span><span className="muted small">{prev.minutes} min</span></div>
          <div className="card pad muted small">Preview of Flexge content (not part of this prototype).</div>
        </Modal>
      )}
    </>
  );
}
