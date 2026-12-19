import { useEffect, useState } from 'react';
import { PRACTICES, PracticeType, Question, VOICES, practiceName } from '../data';
import { blankQuestion, makeQuestion, bankKey, regenerateOne } from '../generator';
import { go, useApp } from '../store';
import { Avatar, Icon, LevelBadge, Menu, Modal, PageHeader, speak } from '../components/ui';
import PhonePreview from '../components/PhonePreview';
import PracticeMotion from '../components/PracticeMotion';
import SendDrawer from '../components/SendDrawer';
import { Badge, Button, IconButton, Spinner } from '../design-system';

const issuesOf = (q: Question): string[] => {
  const out: string[] = [];
  if (!q.prompt.trim()) out.push('The question is empty.');
  if (q.type === 'gap' && !q.prompt.includes('___')) out.push('Add ___ where the gap goes.');
  if (q.options) {
    if (q.options.some((o) => !o.trim())) out.push('An option is empty.');
    if (new Set(q.options.map((o) => o.trim().toLowerCase())).size !== q.options.length) out.push('Two options are the same.');
    if (!q.options.includes(q.answer)) out.push('Mark the correct option.');
  }
  return out;
};

export default function Review() {
  const { route, exercise, student, group, updateExercise, toast, balance, duplicateExercise, retryGeneration } = useApp();
  const [newVersion, setNewVersion] = useState(false);
  const e = exercise(route.path[1]);
  const [idx, setIdx] = useState(0);
  const [editTitle, setEditTitle] = useState(false);
  const [send, setSend] = useState(false);
  const [addFormat, setAddFormat] = useState(false);
  const [showIssues, setShowIssues] = useState(false);
  const [fresh, setFresh] = useState(!!route.query.fresh);
  const [undo, setUndo] = useState<Question[] | null>(null);
  useEffect(() => { if (!undo) return; const t = setTimeout(() => setUndo(null), 6000); return () => clearTimeout(t); }, [undo]);

  useEffect(() => {
    if (e && (e.status === 'generating' || e.status === 'failed')) go(`/ai/${e.id}/generating`);
  }, [e?.status]);
  useEffect(() => {
    if (route.query.preview) document.getElementById('student-preview')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  if (!e) return <div className="page">Exercise not found. <a href="#/ai">Back to AI Exercises</a></div>;
  const s = student(e.forStudentId);
  const g = group(e.forGroupId);
  const qs = e.questions;
  const lang = VOICES.find((v) => v.id === e.voice)?.lang ?? 'en-US';
  const allIssues = qs.map((q) => issuesOf(q)).filter((x) => x.length).length;

  const setQs = (fn: (q: Question[]) => Question[]) => updateExercise(e.id, (x) => ({ questions: fn(x.questions) }));
  const patchQ = (id: string, patch: Partial<Question>) => setQs((arr) => arr.map((q) => (q.id === id ? { ...q, ...patch } : q)));
  const removeQ = (q: Question) => {
    const before = qs;
    setQs((arr) => arr.filter((x) => x.id !== q.id));
    setUndo(before);
  };

  const regen = (q: Question) => {
    patchQ(q.id, { regenerating: true });
    setTimeout(() => setQs((arr) => arr.map((x) => (x.id === q.id ? regenerateOne(x, e.topic) : x))), 1100);
  };
  const insertAfterType = (type: PracticeType, nq: Question) =>
    setQs((arr) => {
      const last = arr.map((x) => x.type).lastIndexOf(type);
      const copy = [...arr];
      copy.splice(last + 1, 0, nq);
      return copy;
    });
  const move = (q: Question, dir: -1 | 1) =>
    setQs((arr) => {
      const i = arr.findIndex((x) => x.id === q.id);
      const j = i + dir;
      if (j < 0 || j >= arr.length || arr[j].type !== q.type) return arr;
      const c = [...arr];
      [c[i], c[j]] = [c[j], c[i]];
      return c;
    });

  const formatsInOrder = Array.from(new Set(qs.map((q) => q.type)));

  const publish = () => {
    if (allIssues) { setShowIssues(true); return; }
    setSend(true);
  };

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'AI Exercises', to: '/ai' }, { label: e.title }]}
        title={
          editTitle ? (
            <input className="input" autoFocus aria-label="Exercise name" defaultValue={e.title} style={{ fontSize: 18, fontWeight: 700, width: 420 }} onBlur={(x) => { updateExercise(e.id, { title: x.target.value.trim() || e.title }); setEditTitle(false); }} onKeyDown={(x) => { if (x.key === 'Enter') (x.target as HTMLInputElement).blur(); if (x.key === 'Escape') setEditTitle(false); }} />
          ) : (
            <span className="row">
              {e.title}
              <IconButton variant="ghost" size="small" style={{ width: 30, height: 30 }} label="Rename exercise" onClick={() => setEditTitle(true)}><Icon name="edit" /></IconButton>
              {e.status === 'published' ? <Badge tone="success">Published</Badge> : <Badge tone="neutral">Draft</Badge>}
            </span>
          )
        }
        sub={<span className="row" style={{ gap: 8 }}><LevelBadge level={e.level} /> {e.topic}{e.grammar.length ? ' · ' + e.grammar.join(', ') : ''} · {qs.length} questions · <span className="row" style={{ gap: 4 }}><Icon name="check" size={14} /> Saved automatically</span></span>}
        actions={
          <>
            <Menu trigger={(t) => <Button variant="outline" onClick={t} aria-label="More actions">More <Icon name="down" size={14} /></Button>}>
              {(close) => (
                <>
                  <button onClick={() => { close(); const id = duplicateExercise(e.id); toast({ tone: 'ok', text: 'Copy created as a draft. No credits used.', action: { label: 'Open copy', to: `/ai/${id}` } }); }}>
                    <span className="strong">Duplicate</span><span className="hint">Free · an editable copy, this one stays as it is</span>
                  </button>
                  <button onClick={() => { close(); setNewVersion(true); }}>
                    <span className="strong">Generate a new version</span><span className="hint">Replaces all questions · same settings · {e.cost} credit{e.cost > 1 ? 's' : ''}</span>
                  </button>
                  <hr />
                  <button onClick={() => { close(); go(`/ai/new?like=${e.id}`); }}>
                    <span className="strong">New exercise with these settings</span><span className="hint">Keeps this one · you can change anything</span>
                  </button>
                  <button onClick={() => { close(); go('/ai/new'); }}>
                    <span className="strong">New exercise from scratch</span><span className="hint">Keeps this one · empty form</span>
                  </button>
                </>
              )}
            </Menu>
            {e.status === 'published' ? (
              <Button variant="primary" startIcon={<Icon name="send" />} onClick={publish}>Send as homework</Button>
            ) : (
              <Button variant="primary" startIcon={<Icon name="send" />} onClick={publish}>Publish &amp; send</Button>
            )}
          </>
        }
      />
      <div className="page">
        {fresh && (
          <div className="banner ok" role="status">
            <Icon name="check" />
            <span className="grow"><b>Your exercise is ready.</b> Try it on the phone as {s ? s.name.split(' ')[0] : 'the student'} will, fix anything you want — editing and regenerating single questions is free.</span>
            <button className="link-btn" onClick={() => setFresh(false)}>Dismiss</button>
          </div>
        )}
        {e.status === 'published' && (
          <div className="banner info small"><Icon name="info" size={16} /> This exercise is published. Changes show up for students who haven’t started it yet.</div>
        )}
        {(s || g) && (
          <div className="row small muted">
            {s && <><Avatar name={s.name} color={s.color} size={22} /> Made for <b style={{ color: 'var(--ink)' }}>{s.name}</b>{e.personalized ? ' · personalised with their goal and interests' : ''}</>}
            {g && <><Icon name="users" size={16} /> Made for <b style={{ color: 'var(--ink)' }}>{g.name}</b></>}
          </div>
        )}
        <div className="field">
          <label htmlFor="ex-desc">Instructions for the student <span className="muted" style={{ fontWeight: 400 }}>(optional · shown before the first question)</span></label>
          <textarea id="ex-desc" className="textarea" style={{ minHeight: 56 }} placeholder="E.g. Practise the verbs we saw in class. Take your time and listen to the audio twice." value={e.description ?? ''} onChange={(x) => updateExercise(e.id, { description: x.target.value })} />
        </div>
        {undo && (
          <div className="banner warn small">
            <span className="grow">Question deleted.</span>
            <Button variant="outline" size="small" onClick={() => { setQs(() => undo); setUndo(null); }}>Undo</Button>
          </div>
        )}
        {showIssues && allIssues > 0 && (
          <div className="banner bad" role="alert"><Icon name="alert" /> {allIssues} question{allIssues > 1 ? 's need' : ' needs'} a fix before publishing — look for the red notes below.</div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 380px', gap: 24, alignItems: 'start' }}>
          <div className="col" style={{ gap: 20 }}>
            {formatsInOrder.map((type) => {
              const list = qs.map((q, i) => ({ q, i })).filter((x) => x.q.type === type);
              return (
                <section key={type} className="col" style={{ gap: 10 }} aria-label={practiceName(type)}>
                  <div className="spread">
                    <h2 className="section-title">{practiceName(type)} <span className="muted small" style={{ fontWeight: 500 }}>· {list.length} question{list.length > 1 ? 's' : ''}</span></h2>
                    <Menu trigger={(t) => <Button variant="outline" size="small" startIcon={<Icon name="plus" />} onClick={t}>Add question</Button>}>
                      {(close) => (
                        <>
                          <button onClick={() => { close(); const nq = blankQuestion(type); insertAfterType(type, nq); setTimeout(() => setIdx(qs.length), 0); }}>
                            <span className="strong">Write my own</span><span className="hint">Start from an empty question</span>
                          </button>
                          <button onClick={() => { close(); const nq = makeQuestion(type, bankKey(e.topic), Math.floor(Math.random() * 8)); insertAfterType(type, nq); toast({ tone: 'ok', text: 'New question added at the end of this section.' }); }}>
                            <span className="strong" style={{ color: 'var(--ai)' }}>✦ Generate one with AI</span><span className="hint">Free <Badge tone="warning">to confirm</Badge></span>
                          </button>
                        </>
                      )}
                    </Menu>
                  </div>
                  {list.map(({ q, i }, k) => (
                    <QuestionCard
                      key={q.id}
                      q={q}
                      n={i + 1}
                      selected={idx === i}
                      showIssues={showIssues}
                      lang={lang}
                      first={k === 0}
                      last={k === list.length - 1}
                      onSelect={() => setIdx(i)}
                      onPatch={(p) => patchQ(q.id, p)}
                      onRegen={() => regen(q)}
                      onFlag={(r) => patchQ(q.id, { flagged: r })}
                      onDelete={() => removeQ(q)}
                      onMove={(d) => move(q, d)}
                    />
                  ))}
                </section>
              );
            })}
            <button className="card pad row" style={{ borderStyle: 'dashed', cursor: 'pointer', justifyContent: 'center', color: 'var(--navy-2)', fontWeight: 600, background: 'var(--ds-surface)' }} onClick={() => setAddFormat(true)}>
              <Icon name="plus" /> Add another format to this exercise
            </button>
          </div>

          <aside id="student-preview" className="col" style={{ position: 'sticky', top: 16, gap: 10 }} aria-label="Student preview">
            <div className="spread">
              <span className="strong" style={{ color: 'var(--navy)' }}><Icon name="eye" size={16} style={{ verticalAlign: -3 }} /> Preview as student</span>
              <span className="hint">Click a question to jump</span>
            </div>
            <PhonePreview questions={qs} title={e.title} description={e.description} index={idx} onIndex={setIdx} lang={lang} />
          </aside>
        </div>
      </div>

      {send && (
        <SendDrawer
          kind="ai"
          refId={e.id}
          title={e.title}
          publishing={e.status !== 'published'}
          presetDue={e.dueHint}
          origin={e.origin}
          presetStudents={e.forStudentId ? [e.forStudentId] : []}
          presetGroup={e.forGroupId}
          onClose={() => setSend(false)}
          onSent={(id) => {
            updateExercise(e.id, { status: 'published' });
            setSend(false);
            if (id) go(`/homework?sent=${id}`);
            else toast({ tone: 'ok', text: 'Published. You can send it any time from AI Exercises.' });
          }}
        />
      )}
      {newVersion && (
        <Modal
          title="Generate a new version?"
          onClose={() => setNewVersion(false)}
          footer={
            <>
              <Button variant="outline" onClick={() => setNewVersion(false)}>Cancel</Button>
              <Button variant="primary" disabled={balance < e.cost} onClick={() => { retryGeneration(e.id); setNewVersion(false); }}><Icon name="refresh" /> Generate new version · {e.cost} credit{e.cost > 1 ? 's' : ''}</Button>
            </>
          }
        >
          <p style={{ margin: 0 }}>All {qs.length} questions will be <b>replaced</b> by new ones with the same settings. Your edits to them will be lost.</p>
          <div className="banner info small"><Icon name="info" size={16} /> Want to keep this version? Use <b>Duplicate</b> first (free), or just regenerate the questions you don’t like (free).</div>
        </Modal>
      )}
      {addFormat && (
        <AddFormatModal
          existing={formatsInOrder}
          balance={balance}
          onClose={() => setAddFormat(false)}
          onAdd={(t, n) => {
            const key = bankKey(e.topic);
            const nqs = Array.from({ length: n }, (_, i) => makeQuestion(t, key, i));
            updateExercise(e.id, (x) => ({ questions: [...x.questions, ...nqs], formats: [...x.formats, t], counts: { ...x.counts, [t]: n } }));
            setAddFormat(false);
            toast({ tone: 'ok', text: `${n} ${practiceName(t)} questions added. 1 credit used.` });
          }}
        />
      )}
    </>
  );
}

function AddFormatModal({ existing, onClose, onAdd, balance }: { existing: PracticeType[]; onClose: () => void; onAdd: (t: PracticeType, n: number) => void; balance: number }) {
  const [sel, setSel] = useState<PracticeType | null>(null);
  const { spend } = useApp();
  const opts = PRACTICES.filter((p) => !existing.includes(p.id));
  return (
    <Modal
      title="Add another format"
      onClose={onClose}
      width={720}
      footer={
        <>
          <span className="hint grow">1 credit <Badge tone="warning">to confirm</Badge> · balance {balance}</span>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button variant="primary" disabled={!sel} onClick={() => { spend(1); onAdd(sel!, 5); }}><Icon name="spark" /> Generate 5 questions · 1 credit</Button>
        </>
      }
    >
      {opts.length === 0 ? (
        <div className="muted">This exercise already has every format.</div>
      ) : (
        <div className="grid-3">
          {opts.map((p) => (
            <button key={p.id} className={'pick' + (sel === p.id ? ' on' : '')} aria-pressed={sel === p.id} onClick={() => setSel(p.id)} style={{ padding: 10 }}>
              <PracticeMotion type={p.id} />
              <span className="strong">{p.name}</span>
              <span className="small muted">{p.desc}</span>
            </button>
          ))}
        </div>
      )}
    </Modal>
  );
}

function QuestionCard({ q, n, selected, showIssues, lang, first, last, onSelect, onPatch, onRegen, onFlag, onDelete, onMove }: {
  q: Question; n: number; selected: boolean; showIssues: boolean; lang: string; first: boolean; last: boolean;
  onSelect: () => void; onPatch: (p: Partial<Question>) => void; onRegen: () => void; onFlag: (reason: string) => void; onDelete: () => void; onMove: (d: -1 | 1) => void;
}) {
  const issues = issuesOf(q);
  const setOpt = (i: number, v: string) => {
    const old = q.options![i];
    const options = q.options!.map((o, k) => (k === i ? v : o));
    onPatch({ options, answer: q.answer === old ? v : q.answer });
  };
  return (
    <article
      className="card q"
      onClick={onSelect}
      style={{ borderColor: selected ? 'var(--navy-2)' : showIssues && issues.length ? 'var(--ds-badge-danger-border)' : undefined, boxShadow: selected ? '0 0 0 3px rgba(39,93,139,.12)' : undefined, opacity: q.regenerating ? 0.6 : 1 }}
      aria-label={`Question ${n}`}
    >
      <span className="q-num">{n}</span>
      <div className="col grow" style={{ gap: 10 }}>
        {q.regenerating ? (
          <div className="row muted"><Spinner /> Writing a new version…</div>
        ) : (
          <>
            {q.type === 'presentation' ? (
              <div className="row" style={{ flexWrap: 'nowrap' }}>
                <input className="input" style={{ width: 56, fontSize: 22, textAlign: 'center' }} aria-label="Picture (emoji)" value={q.extra} onChange={(x) => onPatch({ extra: x.target.value })} />
                <input className="input" style={{ fontWeight: 700 }} aria-label="Word" value={q.prompt} onChange={(x) => onPatch({ prompt: x.target.value, answer: x.target.value })} />
                <IconButton variant="ghost" size="small" label="Listen" onClick={(x) => { x.stopPropagation(); speak(q.prompt, lang); }}><Icon name="sound" /></IconButton>
              </div>
            ) : (
              <div className="row" style={{ flexWrap: 'nowrap' }}>
                <textarea className="textarea" rows={Math.max(1, Math.ceil(q.prompt.length / 44))} style={{ minHeight: 40, fontWeight: 500 }} aria-label={q.type === 'vocab' ? 'Word' : 'Question'} value={q.prompt} onChange={(x) => onPatch({ prompt: x.target.value, ...(q.type === 'dictation' || q.type === 'pronunciation' ? { answer: x.target.value } : {}) })} />
                {(q.type === 'dictation' || q.type === 'pronunciation') && (
                  <IconButton variant="ghost" size="small" label="Listen to the audio" onClick={(x) => { x.stopPropagation(); speak(q.prompt, lang); }}><Icon name="sound" /></IconButton>
                )}
              </div>
            )}
            {q.type === 'presentation' && (
              <input className="input" aria-label="Example sentence" value={q.example} onChange={(x) => onPatch({ example: x.target.value })} />
            )}
            {q.type === 'tf' && (
              <div className="row">
                <span className="small muted">Correct answer:</span>
                <div className="segmented" role="radiogroup" aria-label="Correct answer">
                  {['True', 'False'].map((v) => <button key={v} role="radio" aria-checked={q.answer === v} className={q.answer === v ? 'on' : ''} onClick={() => onPatch({ answer: v })}>{v}</button>)}
                </div>
              </div>
            )}
            {(q.type === 'gap' || q.type === 'mc' || q.type === 'vocab') && (
              <div className="col" style={{ gap: 6 }} role="radiogroup" aria-label="Options">
                {q.options!.map((o, i) => (
                  <div key={i} className={'opt' + (o === q.answer ? ' correct' : '')}>
                    <input type="radio" name={'c' + q.id} aria-label={`Mark option ${i + 1} as correct`} checked={o === q.answer} onChange={() => onPatch({ answer: o })} style={{ flex: 'none', width: 16 }} />
                    <input aria-label={`Option ${i + 1}`} value={o} onChange={(x) => setOpt(i, x.target.value)} />
                    {o === q.answer ? <span className="ok-tag">✓ Correct</span> : q.options!.length > 2 && (
                      <button className="link-btn" aria-label={`Remove option ${i + 1}`} onClick={() => onPatch({ options: q.options!.filter((_, k) => k !== i) })}><Icon name="x" size={14} /></button>
                    )}
                  </div>
                ))}
                {q.options!.length < 5 && <button className="link-btn small" style={{ alignSelf: 'flex-start' }} onClick={() => onPatch({ options: [...q.options!, ''] })}>+ Add option</button>}
              </div>
            )}
            {q.flagged && (
              <div className="banner warn small" style={{ padding: '6px 10px' }} onClick={(x) => x.stopPropagation()}>
                <Icon name="flag" size={14} /> <span className="grow">Reported: {q.flagged}. Thanks — this goes to the team that tunes the AI.</span>
                <Button variant="outline" size="small" startIcon={<Icon name="refresh" />} onClick={onRegen}>Regenerate (free)</Button>
                <button className="link-btn small" onClick={() => onPatch({ flagged: undefined })}>Undo</button>
              </div>
            )}
            {showIssues && issues.length > 0 && <div className="small" style={{ color: 'var(--bad)' }} role="alert">⚠ {issues.join(' ')}</div>}
          </>
        )}
      </div>
      <div className="row" style={{ gap: 4, flexWrap: 'nowrap', alignSelf: 'flex-start' }}>
        <Menu trigger={(t) => <IconButton variant="ghost" size="small" title="Report a problem" label={`Report a problem with question ${n}`} onClick={(x) => { x.stopPropagation(); t(); }} style={q.flagged ? { color: 'var(--warn)', borderColor: 'var(--warn)' } : undefined}><Icon name="flag" /></IconButton>}>
          {(close) => (
            <>
              <div className="hint" style={{ padding: '6px 10px' }}>What’s wrong with this question?</div>
              {['Wrong correct answer', 'Options don’t make sense', 'Too easy or too hard for the level', 'Unnatural English', 'Off topic'].map((r) => (
                <button key={r} onClick={(x) => { x.stopPropagation(); close(); onFlag(r); }}>{r}</button>
              ))}
            </>
          )}
        </Menu>
        <IconButton variant="ghost" size="small" title="Regenerate this question (free)" label={`Regenerate question ${n}`} disabled={q.regenerating} onClick={(x) => { x.stopPropagation(); onRegen(); }}><Icon name="refresh" /></IconButton>
        <IconButton variant="ghost" size="small" label={`Move question ${n} up`} disabled={first} onClick={(x) => { x.stopPropagation(); onMove(-1); }}><Icon name="up" /></IconButton>
        <IconButton variant="ghost" size="small" label={`Move question ${n} down`} disabled={last} onClick={(x) => { x.stopPropagation(); onMove(1); }}><Icon name="down" /></IconButton>
        <IconButton variant="ghost" size="small" label={`Delete question ${n}`} onClick={(x) => { x.stopPropagation(); onDelete(); }} style={{ color: 'var(--bad)' }}><Icon name="trash" /></IconButton>
      </div>
    </article>
  );
}
