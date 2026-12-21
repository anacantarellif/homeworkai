import { MISTAKES } from '../data';
import LibrarySuggest, { suggestedIds } from '../components/LibrarySuggest';
import { KindBadge } from './HomeworkHub';
import { useState } from 'react';
import { Student } from '../data';
import { fmtOffset, go, studentStatus, useApp } from '../store';
import { Avatar, Icon, LevelBadge, PageHeader, PageToolbar, STATUS_TONE } from '../components/ui';
import { MistakesList, practiceMistakesLink } from './HomeworkHub';
import { LastLessonCard } from './Lesson';
import { Badge, Button, DropdownMenu, SearchInput, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Tabs } from '../design-system';

export function aiLinkFor(s: Student, extra: Record<string, string> = {}) {
  const p = new URLSearchParams({ student: s.id, from: 'student', ...extra });
  return '/ai/new?' + p.toString();
}

function NewHomeworkMenu({ s, primary }: { s: Student; primary?: boolean }) {
  return (
    <DropdownMenu
      label="New homework"
      align="end"
      trigger={<Button variant={primary ? 'primary' : 'outline'} size={primary ? 'regular' : 'small'} startIcon={<Icon name="plus" />}>New homework</Button>}
      items={[
        { id: 'lib', label: 'From Flexge library', description: 'Ready-made lessons and activities', icon: <Icon name="book" />, onSelect: () => go(`/library?student=${s.id}`) },
        { id: 'own', label: 'Your own material', description: 'Attach a file or link and write the instructions', icon: <Icon name="clip" />, onSelect: () => go(`/homework?own=1&student=${s.id}`) },
        { id: 'ai', label: 'Create with AI', description: `Personalised for ${s.name.split(' ')[0]}’s level and goals`, icon: <Icon name="spark" />, onSelect: () => go(aiLinkFor(s)) },
      ]}
    />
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
        <div style={{ maxWidth: 380 }}><SearchInput aria-label="Search students" placeholder="Search students" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="table-wrap">
          <Table>
            <TableHeader>
              <TableRow><TableHead>Student</TableHead><TableHead>Level</TableHead><TableHead>Homework</TableHead><TableHead>Needs help with</TableHead><TableHead>Last activity</TableHead><TableHead><span className="sr-only">Actions</span></TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((s) => {
                const hs = homeworks.filter((h) => h.studentIds.includes(s.id));
                const late = hs.filter((h) => studentStatus(h, s.id) === 'late').length;
                const pending = hs.filter((h) => studentStatus(h, s.id) === 'pending').length;
                return (
                  <TableRow key={s.id}>
                    <TableCell>
                      <a href={`#/students/${s.id}`} className="row" style={{ textDecoration: 'none', color: 'var(--ink)', flexWrap: 'nowrap' }}>
                        <Avatar name={s.name} color={s.color} />
                        <span className="strong">{s.name}</span>
                      </a>
                    </TableCell>
                    <TableCell><LevelBadge level={s.level} /></TableCell>
                    <TableCell>
                      <a href={`#/students/${s.id}/homework`} className="row" style={{ gap: 6, textDecoration: 'none' }}>
                        {late > 0 && <Badge tone="danger">{late} late</Badge>}
                        {pending > 0 && <Badge tone="warning">{pending} pending</Badge>}
                        {!late && !pending && <span className="muted small">{hs.length ? 'All done' : 'No homework yet'}</span>}
                      </a>
                    </TableCell>
                    <TableCell className="small">{s.difficulties[0]?.label}</TableCell>
                    <TableCell className="muted">{s.lastActivityDays === 0 ? 'Today' : `${s.lastActivityDays} days ago`}</TableCell>
                    <TableCell align="right"><NewHomeworkMenu s={s} /></TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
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
      />
      <div className="page">
        <PageToolbar left={<Tabs label="Student sections" value={tab} onChange={(v) => go(v === 'homework' ? `/students/${s.id}/homework` : `/students/${s.id}`)} items={[{ value: 'overview', label: 'Overview' }, { value: 'homework', label: 'Homework', counter: hs.length }]} />}>
          <NewHomeworkMenu s={s} primary />
        </PageToolbar>

        {tab === 'overview' ? (() => {
          // Each block leaves out what an earlier block already suggests, so one lesson isn't offered three times.
          const trailNeed = s.trail ? { topic: s.trail.name, label: s.trail.name, level: s.level } : undefined;
          const seen: string[] = trailNeed ? suggestedIds(trailNeed) : [];
          const diffExclude = s.difficulties.map((d) => {
            const ex = [...seen];
            seen.push(...suggestedIds({ grammar: d.grammar, topic: d.topic, label: d.label, level: s.level }, ex));
            return ex;
          });
          const mistakesExclude = [...seen];
          return (
          <>
            {s.trail && (
              <section className="card pad" style={{ borderColor: 'var(--ds-color-flexge-blue-200)', background: 'var(--ds-primary-soft)' }}>
                <div className="row" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
                  <Icon name="flag" />
                  <span className="grow"><b>{first} completed {s.trail.name}</b> {s.trail.completedDaysAgo === 1 ? 'yesterday' : `${s.trail.completedDaysAgo} days ago`}. A short review now helps the content stick.</span>
                </div>
                <LibrarySuggest
                  need={{ topic: s.trail.name, label: s.trail.name, level: s.level }}
                  studentId={s.id} origin="trail" aiLabel="Create a review with AI"
                  aiLink={aiLinkFor(s, { topic: 'Job interview', from: 'trail', goal: 'Review', practice: 'presentation,vocab,gap' })}
                />
              </section>
            )}
            <div className="stats">
              <div className="stat" style={{ cursor: 'default' }}><span className="muted small">Weekly goal</span><span className="n">3h 20m <span className="muted small" style={{ fontWeight: 500 }}>of 4h</span></span><span className="hint">{hs.filter((h) => h.countsForGoal).length ? `Includes ${hs.filter((h) => h.countsForGoal).length} homework` : 'Homework can count too'}</span></div>
              <div className="stat" style={{ cursor: 'default' }}><span className="muted small">Average accuracy</span><span className="n">68%</span></div>
              <div className="stat" style={{ cursor: 'default' }}><span className="muted small">Homework done</span><span className="n">{doneCount}/{hs.length}</span></div>
              <div className="stat" style={{ cursor: 'default' }}><span className="muted small">Last activity</span><span className="n" style={{ fontSize: 20 }}>{s.lastActivityDays === 0 ? 'Today' : `${s.lastActivityDays}d ago`}</span></div>
            </div>

            <div className="profile-grid">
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
                    </div>
                    <LibrarySuggest
                      need={{ grammar: d.grammar, topic: d.topic, label: d.label, level: s.level }}
                      exclude={diffExclude[i]}
                      studentId={s.id}
                      origin="recommendation"
                      aiLabel="Create practice with AI"
                      aiLink={aiLinkFor(s, { from: 'recommendation', topic: d.topic ?? '', ...(d.grammar ? { grammar: d.grammar } : {}), practice: d.practice.join(',') })}
                    />
                  </div>
                ))}
                <div className="spread" style={{ marginTop: 6 }}>
                  <span className="label">Mistakes from homework</span>
                </div>
                <MistakesList sid={s.id} />
                {(MISTAKES[s.id] ?? []).length > 0 && (
                  <LibrarySuggest
                    exclude={mistakesExclude}
                    need={{ grammar: MISTAKES[s.id][0].topic, label: MISTAKES[s.id].map((m) => m.topic).join(' '), level: s.level }}
                    studentId={s.id} origin="mistakes" aiLabel="Practise these mistakes with AI" aiLink={practiceMistakesLink(s.id)}
                  />
                )}
              </section>
              <div className="col" style={{ gap: 16 }}>
              <LastLessonCard studentId={s.id} />
              <section className="card pad col" style={{ gap: 10 }}>
                <h2 className="section-title">About {first}</h2>
                <div className="hint">Used to personalise AI Exercises. Edit in the student’s profile.</div>
                <div><div className="label">Goal</div><div>{s.goal}</div></div>
                <div>
                  <div className="label">Interests</div>
                  <div className="row" style={{ gap: 6, marginTop: 4 }}>{s.interests.map((i) => <Badge tone="neutral" key={i}>{i}</Badge>)}</div>
                </div>
              </section>
              </div>
            </div>
          </>
          );
        })() : (
          <div className="table-wrap">
            <Table>
              <TableHeader><TableRow><TableHead>Homework</TableHead><TableHead>Sent</TableHead><TableHead>Due</TableHead><TableHead>Status</TableHead><TableHead>Score</TableHead></TableRow></TableHeader>
              <TableBody>
                {hs.map((h) => {
                  const st = studentStatus(h, s.id);
                  return (
                    <TableRow key={h.id}>
                      <TableCell>
                        <div className="strong">{h.title}</div>
                        <div style={{ marginTop: 4 }}><KindBadge h={h} /></div>
                      </TableCell>
                      <TableCell className="muted">{fmtOffset(-h.sentDaysAgo)}</TableCell>
                      <TableCell>{fmtOffset(h.dueInDays)}</TableCell>
                      <TableCell><Badge tone={STATUS_TONE[st]}>{st === 'done' ? 'Done' : st === 'late' ? 'Late' : 'Pending'}</Badge></TableCell>
                      <TableCell>{h.scores[s.id] != null ? h.scores[s.id] + '%' : <span className="muted">—</span>}</TableCell>
                    </TableRow>
                  );
                })}
                {!hs.length && <TableRow><TableCell colSpan={5} className="muted" style={{ textAlign: 'center', padding: 30 }}>No homework yet.</TableCell></TableRow>}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </>
  );
}
