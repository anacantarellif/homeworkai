import { UPCOMING } from '../data';
import { addDays, go, studentStatus, useApp } from '../store';
import { Avatar, Icon, Menu, PageHeader, STATUS_TONE } from '../components/ui';
import { Badge, Button } from '../design-system';

const dayLabel = (n: number) => {
  const d = addDays(n);
  const wd = d.toLocaleDateString('en-GB', { weekday: 'long' });
  return `${n === 1 ? 'Tomorrow' : wd} · ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
};

// Planner (phase 2, depends on P4): homework attached to the next class.
export default function Planner() {
  const { student, homeworks } = useApp();
  const days = Array.from(new Set(UPCOMING.map((u) => u.inDays))).sort((a, b) => a - b);
  return (
    <>
      <PageHeader title="Planner" sub="Your next classes. Add homework for each one — it’s due on the day of the class." />
      <div className="page page-narrow">
        {days.map((d) => (
          <section key={d} className="col" style={{ gap: 8 }}>
            <h2 className="section-title" style={{ fontSize: 15 }}>{dayLabel(d)}</h2>
            {UPCOMING.filter((u) => u.inDays === d).map((u) => {
              const s = student(u.studentId)!;
              const hw = homeworks.filter((h) => h.studentIds.includes(s.id) && h.dueInDays === u.inDays);
              const qp = `student=${s.id}&due=${u.inDays}`;
              return (
                <article key={u.id} className="card" style={{ padding: '12px 16px' }}>
                  <div className="row" style={{ flexWrap: 'nowrap' }}>
                    <span className="strong" style={{ width: 52 }}>{u.time}</span>
                    <Avatar name={s.name} color={s.color} size={30} />
                    <div className="col grow" style={{ gap: 0 }}>
                      <span className="strong">{s.name}</span>
                      <span className="small muted">Lesson plan: {u.plan}</span>
                    </div>
                    <Menu trigger={(t) => <Button variant="outline" size="small" startIcon={<Icon name="plus" />} onClick={t}>Add homework</Button>}>
                      {(close) => (
                        <>
                          <button onClick={() => { close(); go(`/library?${qp}&q=${encodeURIComponent(u.plan.split(' —')[0])}`); }}>
                            <span className="strong">From Flexge library</span><span className="hint">Search “{u.plan.split(' —')[0]}”</span>
                          </button>
                          <button onClick={() => { close(); go(`/ai/new?${qp}&from=planner&topic=${encodeURIComponent(u.plan)}&goal=Introduce`); }}>
                            <span className="strong" style={{ color: 'var(--ai)' }}>✦ Create with AI</span><span className="hint">Prepares {s.name.split(' ')[0]} for this class</span>
                          </button>
                        </>
                      )}
                    </Menu>
                  </div>
                  <div style={{ marginTop: 10, paddingLeft: 62 }}>
                    {hw.length ? (
                      hw.map((h) => (
                        <div key={h.id} className="row small" style={{ gap: 8 }}>
                          <Icon name="clipboard" size={14} />
                          <span className="strong">{h.title}</span>
                          {h.kind === 'ai' ? <Badge tone="accent">✦ AI</Badge> : <Badge tone="info">Flexge</Badge>}
                          <Badge tone={STATUS_TONE[studentStatus(h, s.id)]}>{studentStatus(h, s.id) === 'done' ? 'Done' : 'Pending'}</Badge>
                        </div>
                      ))
                    ) : (
                      <span className="hint">No homework for this class yet.</span>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        ))}
      </div>
    </>
  );
}
