import { LESSONS, Lesson } from '../data';
import { fmtOffset, go, useApp } from '../store';
import { Avatar, Icon, PageHeader } from '../components/ui';

export function lessonHomeworkLink(l: Lesson) {
  const p = new URLSearchParams({
    student: l.studentId, from: 'lesson', lesson: l.id, topic: l.topics[0] ?? l.title, goal: 'Review',
    practice: 'presentation,gap', vocab: l.vocab.join(','),
  });
  if (l.grammar[0]) p.set('grammar', l.grammar[0]);
  return '/ai/new?' + p.toString();
}

export function LastLessonCard({ studentId }: { studentId: string }) {
  const l = LESSONS.find((x) => x.studentId === studentId);
  if (!l) return null;
  return (
    <section className="card pad col" style={{ gap: 8 }}>
      <div className="spread">
        <h2 className="section-title">Last class · {l.daysAgo === 0 ? 'today' : fmtOffset(-l.daysAgo)}</h2>
        <a href={`#/lessons/${l.id}`} className="small">Open summary</a>
      </div>
      <div className="strong">{l.title}</div>
      <div className="row" style={{ gap: 6 }}>{[...l.grammar, ...l.vocab.slice(0, 3)].map((t) => <span key={t} className="chip static" style={{ height: 26 }}>{t}</span>)}</div>
      <button className="btn sm" style={{ alignSelf: 'flex-start', color: 'var(--ai)', borderColor: 'var(--ai)' }} onClick={() => go(lessonHomeworkLink(l))}>
        <Icon name="spark" size={14} /> Create homework from this class
      </button>
    </section>
  );
}

export default function LessonSummary() {
  const { route, student, homeworks } = useApp();
  const l = LESSONS.find((x) => x.id === route.path[1]);
  if (!l) return <div className="page">Class not found.</div>;
  const s = student(l.studentId)!;
  const first = s.name.split(' ')[0];
  const sentAfter = homeworks.filter((h) => h.studentIds.includes(s.id) && h.sentDaysAgo <= l.daysAgo);
  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Students', to: '/students' }, { label: s.name, to: `/students/${s.id}` }, { label: 'Class summary' }]}
        title={l.title}
        sub={<span className="row" style={{ gap: 6 }}><Avatar name={s.name} color={s.color} size={20} /> Class with {s.name} · {l.daysAgo === 0 ? 'today' : fmtOffset(-l.daysAgo)} · {l.minutes} min</span>}
        actions={<button className="btn primary" style={{ background: 'var(--ai)', borderColor: 'var(--ai)' }} onClick={() => go(lessonHomeworkLink(l))}><Icon name="spark" /> Create homework from this class</button>}
      />
      <div className="page page-narrow">
        {sentAfter.length === 0 && (
          <div className="banner ai">
            <Icon name="spark" />
            <span className="grow">No homework sent since this class. We can turn what you covered into a short review for {first} — you check it before it goes.</span>
          </div>
        )}
        <div className="grid-2" style={{ gap: 16 }}>
          <section className="card pad col" style={{ gap: 8 }}>
            <div className="label">What you covered</div>
            <div className="row" style={{ gap: 6 }}>{l.topics.map((t) => <span key={t} className="chip static">{t}</span>)}{l.grammar.map((t) => <span key={t} className="chip static">{t}</span>)}</div>
            <div className="label" style={{ marginTop: 8 }}>Vocabulary</div>
            <div className="row" style={{ gap: 6 }}>{l.vocab.map((t) => <span key={t} className="chip static">{t}</span>)}</div>
          </section>
          <section className="card pad col" style={{ gap: 8 }}>
            <div className="label">To practise</div>
            <ul style={{ margin: 0, paddingLeft: 18 }}>{l.toPractise.map((t) => <li key={t}>{t}</li>)}</ul>
            <div className="label" style={{ marginTop: 8 }}>Your notes</div>
            <div className="muted">{l.notes}</div>
          </section>
        </div>
        <div className="row">
          <button className="btn" onClick={() => go(`/library?student=${s.id}&q=${encodeURIComponent(l.grammar[0] ?? l.topics[0])}`)}><Icon name="book" /> Find in library instead</button>
        </div>
      </div>
    </>
  );
}
