import { useEffect } from 'react';
import { practiceName } from '../data';
import { go, useApp } from '../store';
import { Icon, PageHeader } from '../components/ui';

export default function Generating() {
  const { route, exercise, student, retryGeneration, balance } = useApp();
  const e = exercise(route.path[1]);

  useEffect(() => {
    if (e?.status === 'draft' || e?.status === 'published') go(`/ai/${e.id}?fresh=1`);
  }, [e?.status]);

  if (!e) return <div className="page">Exercise not found.</div>;
  const s = student(e.forStudentId);
  const p = Math.round(e.progress ?? 0);
  const phases = [
    s && e.personalized ? `Reading ${s.name.split(' ')[0]}’s profile` : 'Setting the level',
    `Writing ${e.formats.map(practiceName).join(', ')}`,
    'Checking answers and distractors',
    e.formats.some((f) => ['dictation', 'presentation', 'pronunciation'].includes(f)) ? 'Recording the audio' : 'Final review',
  ];
  const phase = Math.min(3, Math.floor(p / 25));

  return (
    <>
      <PageHeader title={e.title} crumbs={[{ label: 'AI Exercises', to: '/ai' }, { label: e.title }]} />
      <div className="page page-narrow" style={{ maxWidth: 640 }}>
        {e.status === 'failed' ? (
          <section className="card pad col" style={{ alignItems: 'center', textAlign: 'center', gap: 12, padding: 32 }}>
            <span style={{ width: 56, height: 56, borderRadius: '50%', background: 'var(--bad-soft)', color: 'var(--bad)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="alert" size={28} /></span>
            <h2 className="section-title">We couldn’t generate this exercise</h2>
            <div className="muted">Something went wrong on our side. <b>Your {e.cost} credit{e.cost > 1 ? 's were' : ' was'} returned</b> — balance: {balance.toLocaleString('en-US')}.</div>
            <div className="row" style={{ justifyContent: 'center' }}>
              <button className="btn" onClick={() => go(`/ai/new?like=${e.id}`)}>Change settings</button>
              <button className="btn primary" onClick={() => retryGeneration(e.id)}><Icon name="refresh" /> Try again · {e.cost} credit{e.cost > 1 ? 's' : ''}</button>
            </div>
          </section>
        ) : (
          <section className="card pad col" style={{ gap: 16, padding: 28 }}>
            <div className="row" style={{ flexWrap: 'nowrap' }}>
              <span style={{ width: 48, height: 48, borderRadius: 12, background: 'var(--ai-soft)', color: 'var(--ai)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}><span className="spinner" style={{ width: 22, height: 22 }} /></span>
              <div className="col" style={{ gap: 2 }}>
                <h2 className="section-title">Creating your exercise…</h2>
                <div className="muted small">Usually takes 1–2 minutes. {e.questions.length || e.formats.reduce((a, f) => a + (e.counts[f] ?? 5), 0)} questions.</div>
              </div>
            </div>
            <div className="progress" role="progressbar" aria-valuenow={p} aria-valuemin={0} aria-valuemax={100} aria-label="Generation progress"><span style={{ width: p + '%' }} /></div>
            <ol className="col" style={{ listStyle: 'none', margin: 0, padding: 0, gap: 8 }}>
              {phases.map((ph, i) => (
                <li key={ph} className="row" style={{ color: i < phase ? 'var(--ok)' : i === phase ? 'var(--ink)' : 'var(--muted)', fontWeight: i === phase ? 600 : 400 }}>
                  {i < phase ? <Icon name="check" size={16} /> : i === phase ? <span className="spinner" style={{ width: 14, height: 14 }} /> : <span style={{ width: 16 }} />}
                  {ph}
                </li>
              ))}
            </ol>
            <div className="banner info small">
              <Icon name="bell" size={16} />
              <span className="grow">You don’t need to wait here. We’ll let you know when it’s ready.</span>
            </div>
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button className="btn" onClick={() => go('/homework')}>Go to Homework</button>
              <button className="btn" onClick={() => go('/ai')}>Back to AI Exercises</button>
            </div>
          </section>
        )}
      </div>
    </>
  );
}
