import { useEffect, useState } from 'react';
import { PRACTICES, PracticeType, Question, TEACHING_GOALS, TeachingGoalId, VOICES, goalName, goalsFromFormats, practiceName } from '../data';
import { blankQuestion, makeQuestion, bankKey, regenerateOne, unscramble } from '../generator';
import { go, useApp } from '../store';
import { Avatar, Icon, LevelBadge, Modal, PageHeader, Stepper, speak } from '../components/ui';
import PhonePreview from '../components/PhonePreview';
import PracticeMotion from '../components/PracticeMotion';
import SendDrawer from '../components/SendDrawer';
import { Badge, Button, DropdownMenu, IconButton, Input, Radio, SegmentedControl, Spinner, Textarea } from '../design-system';

const issuesOf = (q: Question): string[] => {
  const out: string[] = [];
  if (!q.prompt.trim()) out.push('The question is empty.');
  if (q.type === 'gap' && !q.prompt.includes('___')) out.push('Add ___ where the gap goes.');
  if (q.type === 'gapwrite' && !q.prompt.includes('___')) out.push('Add ___ where the gap goes.');
  if (q.type === 'gapwrite' && !q.answer.trim()) out.push('Write the missing word.');
  if (q.type === 'unscramble' && q.prompt.trim().split(/\s+/).length < 4) out.push('Write a sentence with at least 4 words.');
  if (q.type === 'unscramble' && q.example && q.prompt.trim().toLowerCase().split(/\s+/).includes(q.example.trim().toLowerCase())) out.push('The extra word is already in the sentence — pick one that doesn’t fit.');
  if (q.options && q.type !== 'unscramble') {
    if (q.options.some((o) => !o.trim())) out.push('An option is empty.');
    if (new Set(q.options.map((o) => o.trim().toLowerCase())).size !== q.options.length) out.push('Two options are the same.');
    if (!q.options.includes(q.answer)) out.push('Mark the correct option.');
  }
  return out;
};

export default function Review() {
  const { route, exercise, student, group, updateExercise, toast, balance, duplicateExercise, retryGeneration } = useApp();
  const [newVersion, setNewVersion] = useState(false);
  const [panel, setPanel] = useState<'preview' | 'prompt'>('preview');
  const e = exercise(route.path[1]);
  const [idx, setIdx] = useState(0);
  const [editTitle, setEditTitle] = useState(false);
  const [send, setSend] = useState(false);
  const [addFormat, setAddFormat] = useState(false);
  const [genMore, setGenMore] = useState<PracticeType | null>(null);
  const [genCount, setGenCount] = useState(3);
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
            <Input autoFocus aria-label="Exercise name" defaultValue={e.title} style={{ fontSize: 18, fontWeight: 700, width: 420 }} onBlur={(x) => { updateExercise(e.id, { title: x.target.value.trim() || e.title }); setEditTitle(false); }} onKeyDown={(x) => { if (x.key === 'Enter') (x.target as HTMLInputElement).blur(); if (x.key === 'Escape') setEditTitle(false); }} />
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
            <DropdownMenu
              label="More actions"
              align="end"
              trigger={<Button variant="outline" aria-label="More actions" endIcon={<Icon name="down" />}>More</Button>}
              items={[
                { id: 'dup', label: 'Duplicate', description: 'Free · an editable copy, this one stays as it is', icon: <Icon name="copy" />, onSelect: () => { const id = duplicateExercise(e.id); toast({ tone: 'ok', text: 'Copy created as a draft. No credits used.', action: { label: 'Open copy', to: `/ai/${id}` } }); } },
                { id: 'ver', label: 'Generate a new version', description: `Replaces all questions · same settings · ${e.cost} credit${e.cost > 1 ? 's' : ''}`, icon: <Icon name="refresh" />, onSelect: () => setNewVersion(true) },
                { id: 'sep', separator: true },
                { id: 'like', label: 'New exercise with these settings', description: 'Keeps this one · you can change anything', icon: <Icon name="spark" />, onSelect: () => go(`/ai/new?like=${e.id}`) },
                { id: 'new', label: 'New exercise from scratch', description: 'Keeps this one · empty form', icon: <Icon name="plus" />, onSelect: () => go('/ai/new') },
              ]}
            />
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
            <Button variant="ghost" size="small" onClick={() => setFresh(false)}>Dismiss</Button>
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
          <Textarea id="ex-desc" style={{ minHeight: 56 }} placeholder="E.g. Practise the verbs we saw in class. Take your time and listen to the audio twice." value={e.description ?? ''} onChange={(x) => updateExercise(e.id, { description: x.target.value })} />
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

        <div className="review-grid">
          <div className="col" style={{ gap: 20, minWidth: 0 }}>
            {formatsInOrder.map((type) => {
              const list = qs.map((q, i) => ({ q, i })).filter((x) => x.q.type === type);
              return (
                <section key={type} className="col" style={{ gap: 10 }} aria-label={practiceName(type)}>
                  <div className="spread">
                    <h2 className="section-title">{practiceName(type)} <span className="muted small" style={{ fontWeight: 500 }}>· {list.length} question{list.length > 1 ? 's' : ''}</span></h2>
                    <DropdownMenu
                      label="Add question"
                      align="end"
                      trigger={<Button variant="outline" size="small" startIcon={<Icon name="plus" />}>Add question</Button>}
                      items={[
                        { id: 'own', label: 'Write my own', description: 'Start from an empty question', icon: <Icon name="edit" />, onSelect: () => { const nq = blankQuestion(type); insertAfterType(type, nq); setTimeout(() => setIdx(qs.length), 0); } },
                        { id: 'ai', label: 'Generate more with AI', description: 'Choose how many · free (to confirm)', icon: <Icon name="spark" />, onSelect: () => setGenMore(type) },
                      ]}
                    />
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

          <aside id="student-preview" className="col review-preview" aria-label="Preview and prompt">
            <SegmentedControl label="Right panel" value={panel} onValueChange={(v) => setPanel(v as any)} items={[{ value: 'preview', label: 'Student view' }, { value: 'prompt', label: 'Your prompt' }]} />
            {panel === 'preview' ? (
              <>
                <span className="hint">Click a question to jump to it</span>
                <PhonePreview questions={qs} title={e.title} description={e.description} index={idx} onIndex={setIdx} lang={lang} />
              </>
            ) : (
              <div className="prompt-panel col">
                <dl>
                  <dt>Teaching goals</dt><dd>{(e.teachingGoals ?? goalsFromFormats(e.formats)).map(goalName).join(', ')}</dd>
                  <dt>Purpose</dt><dd>{e.goal || '—'}</dd>
                  <dt>Accent</dt><dd>{VOICES.find((v) => v.id === e.voice)?.accent ?? '—'} · {VOICES.find((v) => v.id === e.voice)?.name}</dd>
                  <dt>Age group</dt><dd>{e.ageGroup ?? '—'}</dd>
                  <dt>{e.source === 'topic' ? 'Topic' : e.source === 'pdf' ? 'From your material' : 'From your text'}</dt><dd>{e.topic || '—'}</dd>
                  {e.vocab.length > 0 && <><dt>Vocabulary</dt><dd className="row" style={{ gap: 4 }}>{e.vocab.map((v) => <Badge key={v}>{v}</Badge>)}</dd></>}
                  {e.grammar.length > 0 && <><dt>Grammar</dt><dd>{e.grammar.join(', ')}</dd></>}
                  <dt>Level</dt><dd><LevelBadge level={e.level} /></dd>
                  <dt>Formats</dt><dd>{e.formats.map(practiceName).join(' · ')}</dd>
                </dl>
                <p className="hint" style={{ margin: 0 }}>Fixing one question is free — use “Regenerate” on the question. These options remake the whole exercise.</p>
                <Button variant="outline" startIcon={<Icon name="edit" />} onClick={() => go(`/ai/new?like=${e.id}`)}>Edit prompt (keeps this one)</Button>
                <Button variant="ghost" startIcon={<Icon name="refresh" />} onClick={() => setNewVersion(true)}>Regenerate all · {e.cost} credit{e.cost > 1 ? 's' : ''}</Button>
              </div>
            )}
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
          presetMessage={e.description ?? ''}
          onMessageChange={(v) => updateExercise(e.id, { description: v })}
          askConfidence={e.status !== 'published' && e.confidence == null}
          onConfidence={(c) => updateExercise(e.id, { confidence: c })}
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
      {genMore && (
        <Modal
          title={`Generate more ${practiceName(genMore)} questions`}
          onClose={() => setGenMore(null)}
          footer={
            <>
              <Button variant="outline" onClick={() => setGenMore(null)}>Cancel</Button>
              <Button
                variant="accent"
                startIcon={<Icon name="spark" />}
                onClick={() => {
                  const key = bankKey(e.topic);
                  const start = Math.floor(Math.random() * 8);
                  // Avoid repeating questions already in the exercise (the prototype's bank is small).
                  const seen = new Set(qs.map((x) => x.prompt));
                  const nqs: Question[] = [];
                  for (let i = 0; nqs.length < genCount && i < 40; i++) {
                    const cand = makeQuestion(genMore, key, start + i);
                    if (!seen.has(cand.prompt) || i >= 20) { seen.add(cand.prompt); nqs.push(cand); }
                  }
                  setQs((arr) => {
                    const last = arr.map((x) => x.type).lastIndexOf(genMore);
                    const copy = [...arr];
                    copy.splice(last + 1, 0, ...nqs);
                    return copy;
                  });
                  toast({ tone: 'ok', text: `${genCount} new question${genCount > 1 ? 's' : ''} added at the end of ${practiceName(genMore)}.` });
                  setGenMore(null);
                }}
              >
                Generate {genCount} question{genCount > 1 ? 's' : ''}
              </Button>
            </>
          }
        >
          <div className="spread">
            <span className="label">How many questions?</span>
            <Stepper label="questions" value={genCount} min={1} max={10} onChange={setGenCount} />
          </div>
          <div className="hint">Same topic, level and settings as the rest of the exercise. They go to the end of the {practiceName(genMore)} section and you can edit or delete any of them. Free <Badge tone="warning">to confirm</Badge></div>
        </Modal>
      )}
      {addFormat && (
        <AddFormatModal
          existing={formatsInOrder}
          goals={e.teachingGoals ?? goalsFromFormats(e.formats)}
          balance={balance}
          onClose={() => setAddFormat(false)}
          onAdd={(t, n, newGoal, paid) => {
            const key = bankKey(e.topic);
            const nqs = Array.from({ length: n }, (_, i) => makeQuestion(t, key, i));
            updateExercise(e.id, (x) => ({ questions: [...x.questions, ...nqs], formats: [...x.formats, t], counts: { ...x.counts, [t]: n }, teachingGoals: newGoal ? [...(x.teachingGoals ?? goalsFromFormats(x.formats)), newGoal] : x.teachingGoals }));
            setAddFormat(false);
            toast({ tone: 'ok', text: `${n} ${practiceName(t)} questions added. ${paid ? `${paid} credits used (${goalName(newGoal!)}).` : 'Free — it’s part of a goal you already chose.'}` });
          }}
        />
      )}
    </>
  );
}

function AddFormatModal({ existing, goals, onClose, onAdd, balance }: { existing: PracticeType[]; goals: TeachingGoalId[]; onClose: () => void; onAdd: (t: PracticeType, n: number, newGoal: TeachingGoalId | undefined, paid: number) => void; balance: number }) {
  const [sel, setSel] = useState<PracticeType | null>(null);
  const [count, setCount] = useState(5);
  const { spend } = useApp();
  const opts = PRACTICES.filter((p) => !p.legacy && !existing.includes(p.id));
  // A format from a goal already in the exercise is free; one from a new goal costs that goal's credits.
  const priceOf = (t: PracticeType) => {
    if (TEACHING_GOALS.some((g) => goals.includes(g.id) && g.formats.includes(t))) return { cost: 0, goal: undefined };
    const g = TEACHING_GOALS.find((x) => x.formats.includes(t))!;
    return { cost: g.credits, goal: g.id };
  };
  const price = sel ? priceOf(sel) : null;
  return (
    <Modal
      title="Add another format"
      onClose={onClose}
      width={720}
      footer={
        <>
          <span className="hint grow">{price ? (price.cost ? `${price.cost} credits · adds ${goalName(price.goal!)}` : 'Free · part of a goal you chose') : 'Pick a format'} · balance {balance}</span>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <span className="row" style={{ gap: 'var(--ds-space-2)' }}><span className="small">Questions</span><Stepper label="questions" value={count} min={1} max={15} onChange={setCount} /></span>
          <Button variant="accent" startIcon={<Icon name="spark" />} disabled={!sel || (price?.cost ?? 0) > balance} onClick={() => { const pr = priceOf(sel!); if (pr.cost) spend(pr.cost); onAdd(sel!, count, pr.goal, pr.cost); }}>Generate {count}{price ? (price.cost ? ` · ${price.cost} credits` : ' · free') : ''}</Button>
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
                <Input style={{ width: 56, fontSize: 22, textAlign: 'center' }} aria-label="Picture (emoji)" value={q.extra} onChange={(x) => onPatch({ extra: x.target.value })} />
                <Input style={{ fontWeight: 700 }} aria-label="Word" value={q.prompt} onChange={(x) => onPatch({ prompt: x.target.value, answer: x.target.value })} />
                <IconButton variant="ghost" size="small" label="Listen" onClick={(x) => { x.stopPropagation(); speak(q.prompt, lang); }}><Icon name="sound" /></IconButton>
              </div>
            ) : (
              <div className="row" style={{ flexWrap: 'nowrap' }}>
                <Textarea rows={Math.max(1, Math.ceil(q.prompt.length / 44))} style={{ minHeight: 40, fontWeight: 500 }} aria-label={q.type === 'vocab' ? 'Word' : q.type === 'unscramble' ? 'Correct sentence' : 'Question'} value={q.prompt} onChange={(x) => onPatch(q.type === 'unscramble' ? (({ id, ...rest }) => rest)(unscramble(x.target.value, 0, q.example)) : { prompt: x.target.value, ...(q.type === 'dictation' || q.type === 'pronunciation' ? { answer: x.target.value } : {}) })} />
                {(q.type === 'dictation' || q.type === 'pronunciation' || q.type === 'speaking' || q.type === 'gapwrite') && (
                  <IconButton variant="ghost" size="small" label="Listen to the audio" onClick={(x) => { x.stopPropagation(); speak(q.type === 'gapwrite' ? q.prompt.replace('___', q.answer) : q.prompt, lang); }}><Icon name="sound" /></IconButton>
                )}
              </div>
            )}
            {q.type === 'presentation' && (
              <Input aria-label="Example sentence" value={q.example} onChange={(x) => onPatch({ example: x.target.value })} />
            )}
            {q.type === 'gapwrite' && (
              <div className="row small" style={{ gap: 8, flexWrap: 'nowrap' }}>
                <span className="muted" style={{ whiteSpace: 'nowrap' }}>Missing word</span>
                <Input aria-label="Missing word" style={{ maxWidth: 180 }} value={q.answer} onChange={(x) => onPatch({ answer: x.target.value })} />
              </div>
            )}
            {q.type === 'unscramble' && (() => {
              const fixed = (q.extra ?? '').split(',').filter(Boolean).map(Number);
              return (
                <div className="col" style={{ gap: 6 }}>
                  <div className="uns-sentence small">{q.prompt.trim().split(/\s+/).map((w, i) => fixed.includes(i) ? <b key={i}>{w}</b> : <span key={i} className="uns-slot filled" style={{ cursor: 'default' }}>{w}</span>)}</div>
                  <div className="row small" style={{ gap: 8, flexWrap: 'nowrap' }}>
                    <span className="muted" style={{ whiteSpace: 'nowrap' }}>Extra word (doesn’t fit)</span>
                    <Input aria-label="Extra word" style={{ maxWidth: 180 }} value={q.example ?? ''} onChange={(x) => onPatch((({ id, ...rest }) => rest)(unscramble(q.prompt, 0, x.target.value.trim() || undefined)))} />
                  </div>
                  <span className="hint">Bold words stay in place; the student orders the rest.</span>
                </div>
              );
            })()}
            {q.type === 'tf' && (
              <div className="row">
                <span className="small muted">Correct answer:</span>
                <SegmentedControl label="Correct answer" value={q.answer} onValueChange={(v) => onPatch({ answer: v })} items={[{ value: 'True', label: 'True' }, { value: 'False', label: 'False' }]} />
              </div>
            )}
            {(q.type === 'gap' || q.type === 'mc' || q.type === 'vocab') && (
              <div className="col" style={{ gap: 6 }} role="radiogroup" aria-label="Options">
                {q.options!.map((o, i) => (
                  <div key={i} className={'opt' + (o === q.answer ? ' correct' : '')}>
                    <Radio name={'c' + q.id} aria-label={`Mark option ${i + 1} as correct`} checked={o === q.answer} onChange={() => onPatch({ answer: o })} />
                    <Input aria-label={`Option ${i + 1}`} value={o} onChange={(x) => setOpt(i, x.target.value)} />
                    {o === q.answer ? <span className="ok-tag">✓ Correct</span> : q.options!.length > 2 && (
                      <IconButton variant="ghost-muted" size="small" label={`Remove option ${i + 1}`} icon={<Icon name="x" />} onClick={() => onPatch({ options: q.options!.filter((_, k) => k !== i) })} />
                    )}
                  </div>
                ))}
                {q.options!.length < 5 && <Button variant="ghost" size="small" style={{ alignSelf: 'flex-start' }} onClick={() => onPatch({ options: [...q.options!, ''] })}>+ Add option</Button>}
              </div>
            )}
            {q.flagged && (
              <div className="banner warn small" style={{ padding: '6px 10px' }} onClick={(x) => x.stopPropagation()}>
                <Icon name="flag" size={14} /> <span className="grow">Reported: {q.flagged}. Thanks — this goes to the team that tunes the AI.</span>
                <Button variant="outline" size="small" startIcon={<Icon name="refresh" />} onClick={onRegen}>Regenerate (free)</Button>
                <Button variant="ghost" size="small" onClick={() => onPatch({ flagged: undefined })}>Undo</Button>
              </div>
            )}
            {showIssues && issues.length > 0 && <div className="small" style={{ color: 'var(--bad)' }} role="alert">⚠ {issues.join(' ')}</div>}
          </>
        )}
      </div>
      <div className="row" style={{ gap: 4, flexWrap: 'nowrap', alignSelf: 'flex-start' }}>
        <span onClick={(x) => x.stopPropagation()}>
          <DropdownMenu
            label="What’s wrong with this question?"
            align="end"
            trigger={<IconButton variant={q.flagged ? 'secondary' : 'ghost'} size="small" title="Report a problem" label={`Report a problem with question ${n}`} icon={<Icon name="flag" />} />}
            items={['Wrong correct answer', 'Options don’t make sense', 'Too easy or too hard for the level', 'Unnatural English', 'Off topic'].map((r) => ({ id: r, label: r, onSelect: () => onFlag(r) }))}
          />
        </span>
        <IconButton variant="ghost" size="small" title="Regenerate this question (free)" label={`Regenerate question ${n}`} disabled={q.regenerating} onClick={(x) => { x.stopPropagation(); onRegen(); }}><Icon name="refresh" /></IconButton>
        <IconButton variant="ghost" size="small" label={`Move question ${n} up`} disabled={first} onClick={(x) => { x.stopPropagation(); onMove(-1); }}><Icon name="up" /></IconButton>
        <IconButton variant="ghost" size="small" label={`Move question ${n} down`} disabled={last} onClick={(x) => { x.stopPropagation(); onMove(1); }}><Icon name="down" /></IconButton>
        <IconButton variant="ghost" size="small" label={`Delete question ${n}`} onClick={(x) => { x.stopPropagation(); onDelete(); }} style={{ color: 'var(--bad)' }}><Icon name="trash" /></IconButton>
      </div>
    </article>
  );
}
