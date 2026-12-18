import { useState } from 'react';
import { Student } from '../data';
import { fmtOffset, go, studentStatus, useApp } from '../store';
import { Avatar, Icon, LevelBadge, Menu, PageHeader } from '../components/ui';
import { MistakesList, practiceMistakesLink } from './HomeworkHub';
import { LastLessonCard } from './Lesson';

export function aiLinkFor(s: Student, extra: Record<string, string> = {}) {
  const p = new URLSearchParams({ student: s.id, from: 'student', ...extra });
  return '/ai/new?' + p.toString();
}

function NewHomeworkMenu({ s, primary }: { s: Student; primary?: boolean }) {
  return (
    <Menu
      trigger={(t) => (
        <button className={'btn ' + (primary ? 'primary' : 'sm')} onClick={t}>
          <Icon name="plus" size={16} /> New homework
        </button>
      )}
    >
      {(close) => (
        <>
          <button onClick={() => { close(); go(`/library?student=${s.id}`); }}>
            <span className="strong">From Flexge library</span>
            <span className="hint">Ready-made lessons and activities</span>
          </button>
          <button onClick={() => { close(); go(aiLinkFor(s)); }}>
            <span className="strong" style={{ color: 'var(--ai)' }}>✦ Create with AI</span>
            <span className="hint">Personalised for {s.name.split(' ')[0]}’s level and goals</span>
          </button>
        </>
      )}
    </Menu>
  );
}

export function StudentsList() {
  const { students, homeworks } = useApp();
  const [q, setQ] = useState('');
  const rows = students.filter((s) => s.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <PageHeader title="Students" />
      <div className="page">
        <div className="search" style={{ maxWidth: 380 }}>
          <Icon name="search" />
          <input aria-label="Search students" placeholder="Search students" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="table-wrap">
          <table className="t">
            <thead>
              <tr><th>Student</th><th>Level</th><th>Homework</th><th>Needs help with</th><th>Last activity</th><th><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody>
              {rows.map((s) => {
                const hs = homeworks.filter((h) => h.studentIds.includes(s.id));
                const late = hs.filter((h) => studentStatus(h, s.id) === 'late').length;
                const pending = hs.filter((h) => studentStatus(h, s.id) === 'pending').length;
                return (
                  <tr key={s.id} className="clickable">
                    <td>
                      <a href={`#/students/${s.id}`} className="row" style={{ textDecoration: 'none', color: 'var(--ink)', flexWrap: 'nowrap' }}>
                        <Avatar name={s.name} color={s.color} />
                        <span className="strong">{s.name}</span>
                      </a>
                    </td>
                    <td><LevelBadge level={s.level} /></td>
                    <td>
                      <a href={`#/students/${s.id}/homework`} className="row" style={{ gap: 6, textDecoration: 'none' }}>
                        {late > 0 && <span className="badge late">{late} late</span>}
                        {pending > 0 && <span className="badge pending">{pending} pending</span>}
                        {!late && !pending && <span className="muted small">All done</span>}
                      </a>
                    </td>
                    <td className="small">{s.difficulties[0]?.label}</td>
                    <td className="muted">{s.lastActivityDays === 0 ? 'Today' : `${s.lastActivityDays} days ago`}</td>
                    <td style={{ textAlign: 'right' }}><NewHomeworkMenu s={s} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

export function StudentProfile() {
  const { route, student, homeworks } = useApp();
  const s = student(route.path[1]);
  const tab = route.path[2] === 'homework' ? 'homework' : 'overview';
  if (!s) return <div className="page">Student not found.</div>;
  const hs = homeworks.filter((h) => h.studentIds.includes(s.id));
  const doneCount = hs.filter((h) => studentStatus(h, s.id) === 'done').length;
  const first = s.name.split(' ')[0];

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Students', to: '/students' }, { label: s.name }]}
        title={<span className="row"><Avatar name={s.name} color={s.color} size={36} /> {s.name} <LevelBadge level={s.level} /></span>}
        sub={`${s.age} years old · Goal: ${s.goal}`}
        actions={<NewHomeworkMenu s={s} primary />}
      />
      <div className="page">
        <div className="segmented" role="tablist" aria-label="Student sections" style={{ alignSelf: 'flex-start' }}>
          <button role="tab" aria-selected={tab === 'overview'} className={tab === 'overview' ? 'on' : ''} onClick={() => go(`/students/${s.id}`)}>Overview</button>
          <button role="tab" aria-selected={tab === 'homework'} className={tab === 'homework' ? 'on' : ''} onClick={() => go(`/students/${s.id}/homework`)}>Homework ({hs.length})</button>
        </div>

        {tab === 'overview' ? (
          <>
            {s.trail && (
              <div className="banner info">
                <Icon name="flag" />
                <span className="grow"><b>{first} completed {s.trail.name}</b> {s.trail.completedDaysAgo === 1 ? 'yesterday' : `${s.trail.completedDaysAgo} days ago`}. A short review now helps the content stick.</span>
                <button className="btn sm ai" onClick={() => go(aiLinkFor(s, { topic: 'Job interview', from: 'trail', goal: 'Review', practice: 'presentation,vocab,gap' }))}>
                  <Icon name="spark" size={14} /> Create a review practice
                </button>
              </div>
            )}
            <div className="stats">
              <div className="stat" style={{ cursor: 'default' }}><span className="muted small">Weekly goal</span><span className="n">3h 20m <span className="muted small" style={{ fontWeight: 500 }}>of 4h</span></span><span className="hint">{hs.filter((h) => h.countsForGoal).length ? `Includes ${hs.filter((h) => h.countsForGoal).length} homework` : 'Homework can count too'}</span></div>
              <div className="stat" style={{ cursor: 'default' }}><span className="muted small">Average accuracy</span><span className="n">68%</span></div>
              <div className="stat" style={{ cursor: 'default' }}><span className="muted small">Homework done</span><span className="n">{doneCount}/{hs.length}</span></div>
              <div className="stat" style={{ cursor: 'default' }}><span className="muted small">Last activity</span><span className="n" style={{ fontSize: 20 }}>{s.lastActivityDays === 0 ? 'Today' : `${s.lastActivityDays}d ago`}</span></div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,2fr) minmax(0,1fr)', gap: 16 }}>
              <section className="card pad col" style={{ gap: 12 }}>
                <div className="spread">
                  <h2 className="section-title">Where {first} needs help</h2>
                  <span className="hint">From the last 2 weeks of activity</span>
                </div>
                {s.difficulties.map((d, i) => (
                  <div key={i} className="card" style={{ padding: 14 }}>
                    <div className="spread" style={{ alignItems: 'flex-start' }}>
                      <div className="col grow" style={{ gap: 6 }}>
                        <div className="strong">{d.label}</div>
                        <div className="muted small">{d.detail}</div>
                        <div className="progress" style={{ maxWidth: 260 }}><span style={{ width: d.accuracy + '%', background: d.accuracy < 50 ? 'var(--bad)' : 'var(--warn)' }} /></div>
                      </div>
                      <div className="row">
                        <button className="btn sm" onClick={() => go(`/library?student=${s.id}&q=${encodeURIComponent(d.grammar ?? d.topic ?? '')}`)}>Find in library</button>
                        <button className="btn sm primary" style={{ background: 'var(--ai)', borderColor: 'var(--ai)' }} onClick={() => go(aiLinkFor(s, { from: 'recommendation', topic: d.topic ?? '', ...(d.grammar ? { grammar: d.grammar } : {}), practice: d.practice.join(',') }))}>
                          <Icon name="spark" size={14} /> Create practice
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
                <div className="spread" style={{ marginTop: 6 }}>
                  <span className="label">Mistakes from homework</span>
                  <button className="btn sm" style={{ color: 'var(--ai)', borderColor: 'var(--ai)' }} onClick={() => go(practiceMistakesLink(s.id))}><Icon name="spark" size={14} /> Practise these mistakes</button>
                </div>
                <MistakesList sid={s.id} />
              </section>
              <div className="col" style={{ gap: 16 }}>
              <LastLessonCard studentId={s.id} />
              <section className="card pad col" style={{ gap: 10 }}>
                <h2 className="section-title">About {first}</h2>
                <div className="hint">Used to personalise AI Exercises. Edit in the student’s profile.</div>
                <div><div className="label">Goal</div><div>{s.goal}</div></div>
                <div>
                  <div className="label">Interests</div>
                  <div className="row" style={{ gap: 6, marginTop: 4 }}>{s.interests.map((i) => <span key={i} className="chip static">{i}</span>)}</div>
                </div>
              </section>
              </div>
            </div>
          </>
        ) : (
          <div className="table-wrap">
            <table className="t">
              <thead><tr><th>Homework</th><th>Sent</th><th>Due</th><th>Status</th><th>Score</th></tr></thead>
              <tbody>
                {hs.map((h) => {
                  const st = studentStatus(h, s.id);
                  return (
                    <tr key={h.id}>
                      <td>
                        <div className="strong">{h.title}</div>
                        <div style={{ marginTop: 4 }}>{h.kind === 'ai' ? <span className="badge ai">✦ AI Exercise</span> : <span className="badge flexge">Flexge content</span>}</div>
                      </td>
                      <td className="muted">{fmtOffset(-h.sentDaysAgo)}</td>
                      <td>{fmtOffset(h.dueInDays)}</td>
                      <td><span className={'badge ' + st}>{st === 'done' ? 'Done' : st === 'late' ? 'Late' : 'Pending'}</span></td>
                      <td>{h.scores[s.id] != null ? h.scores[s.id] + '%' : <span className="muted">—</span>}</td>
                    </tr>
                  );
                })}
                {!hs.length && <tr><td colSpan={5} className="muted" style={{ textAlign: 'center', padding: 30 }}>No homework yet.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
