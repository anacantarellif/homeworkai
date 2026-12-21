import { useEffect, useMemo, useState } from 'react';
import { ACCENTS, AGE_GROUPS, GRAMMAR_BY_LEVEL, LEVELS, Level, PRACTICES, PracticeType, TEACHING_GOALS, TeachingGoalId, goalName, goalsFromFormats, TOPIC_CATALOG, TOPIC_SUGGESTIONS, TOPICS_BY_LEVEL, VOCAB_POPULAR, VOICES, practiceName } from '../data';
import { allVocab, suggestedVocab } from '../generator';
import SuggestPicker from '../components/SuggestPicker';
import SendDrawer from '../components/SendDrawer';
import { LibraryItem, matchLibrary } from '../data';
import { go, useApp } from '../store';
import { Avatar, BuyCredits, Icon, LOW_BALANCE, LevelBadge, PageHeader, Stepper, speak } from '../components/ui';
import PracticeMotion from '../components/PracticeMotion';
import { Badge, Button, Checkbox, IconButton, Input, SearchInput, SegmentedControl, Select, Switch, Textarea, Toggle } from '../design-system';

const STEPS = ['For whom', 'What to practise', 'Formats'];

export default function Wizard() {
  const { route, students, groups, student, group, exercise, balance, startGeneration, track, firstFree } = useApp();
  const origin = route.query.from || (route.query.like ? 'like' : 'menu');
  useEffect(() => { track('started', origin); }, []);
  const q = route.query;
  const like = exercise(q.like);
  const pre = student(q.student ?? like?.forStudentId);

  // Coming from a student's or group's page, "for whom" is already answered: start at "What to practise".
  const skipWho = !!((q.student && pre) || (q.group && group(q.group)));
  const [step, setStep] = useState(skipWho ? 1 : 0);
  const [fromProfile, setFromProfile] = useState(skipWho);
  useEffect(() => { if (step === 0) setFromProfile(false); }, [step]);
  const [target, setTarget] = useState<'student' | 'group' | 'none'>(q.group || like?.forGroupId ? 'group' : 'student');
  const [sid, setSid] = useState<string | undefined>(pre?.id);
  const [gid, setGid] = useState<string | undefined>(q.group ?? like?.forGroupId);
  const [personalize, setPersonalize] = useState(true);
  const [level, setLevel] = useState<Level | ''>(pre?.level ?? like?.level ?? '');
  const [goal, setGoal] = useState(q.goal ?? like?.goal ?? 'Practise');
  const [source, setSource] = useState<'topic' | 'text' | 'pdf'>(q.source === 'pdf' || q.source === 'text' ? q.source : 'topic');
  const [topic, setTopic] = useState(q.topic ?? like?.topic ?? '');
  const [text, setText] = useState('');
  const [pdf, setPdf] = useState(q.pdf ?? '');
  const [grammar, setGrammar] = useState<string[]>(q.grammar ? [q.grammar] : like?.grammar ?? []);
  const [vocab, setVocab] = useState<string[]>(q.vocab ? q.vocab.split(',') : like?.vocab ?? []);
  const [who, setWho] = useState('');
  const [libSend, setLibSend] = useState<LibraryItem | null>(null);
  const [libHidden, setLibHidden] = useState('');
  const [formats, setFormats] = useState<PracticeType[]>((q.practice?.split(',') as PracticeType[]) ?? like?.formats ?? []);
  const [goals, setGoals] = useState<TeachingGoalId[]>(() => like?.teachingGoals ?? goalsFromFormats((q.practice?.split(',') as PracticeType[]) ?? like?.formats ?? []));
  const [counts, setCounts] = useState<Partial<Record<PracticeType, number>>>(like?.counts ?? {});
  const [voice, setVoice] = useState(like?.voice ?? 'us-f');
  const [ageGroup, setAgeGroup] = useState(like?.ageGroup ?? (pre && pre.age < 13 ? 'Kids' : pre && pre.age < 18 ? 'Teens' : 'Adults'));
  const voiceObj = VOICES.find((v) => v.id === voice) ?? VOICES[0];
  const accent = voiceObj.accent;
  const [errors, setErrors] = useState<string[]>([]);
  const [buyOpen, setBuyOpen] = useState(false);

  const s = target === 'student' ? student(sid) : undefined;
  const g = target === 'group' ? group(gid) : undefined;

  // auto-fill level from the student or group
  useEffect(() => { if (s) setLevel(s.level); }, [sid, target]);
  useEffect(() => { if (g) setLevel(g.level); }, [gid, target]);

  const vocabSuggestions = useMemo(() => suggestedVocab(topic, source === 'text' ? text : pdf), [topic, text, pdf, source]);
  const subject = source === 'topic' ? topic.trim() : source === 'text' ? 'Your text' : pdf ? pdf.replace(/\.pdf$/i, '') : '';
  // Credits are per teaching goal, as in Flexge today.
  const listCost = goals.reduce((a, id) => a + (TEACHING_GOALS.find((t) => t.id === id)?.credits ?? 0), 0);
  // New-teacher scenario (HV7): the first practice costs nothing.
  const cost = firstFree ? 0 : listCost;
  const totalQ = formats.reduce((a, f) => a + (counts[f] ?? 5), 0);
  const hasAudio = formats.some((f) => PRACTICES.find((p) => p.id === f)?.audio);
  const rawTitle = [source === 'topic' ? topic.trim() : subject, grammar[0]].filter(Boolean).join(' — ') || 'Untitled exercise';
  const autoTitle = rawTitle.charAt(0).toUpperCase() + rawTitle.slice(1);

  const validate = (i: number) => {
    const e: string[] = [];
    if (i === 0) {
      if (target === 'student' && !sid) e.push('Choose a student, or select “No one yet”.');
      if (target === 'group' && !gid) e.push('Choose a group.');
      if (!level) e.push('Choose a level.');
    }
    if (i === 1) {
      if (source === 'topic' && !topic.trim()) e.push('Write a topic or pick a suggestion.');
      if (source === 'text' && text.trim().length < 40) e.push('Paste a text with at least 40 characters.');
      if (source === 'pdf' && !pdf) e.push('Upload a PDF.');
    }
    if (i === 1 && !goals.length) e.push('Choose at least one teaching goal.');
    if (i === 2 && !formats.length) e.push('Choose at least one format.');
    if (i === 2) goals.forEach((id) => { const t = TEACHING_GOALS.find((x) => x.id === id)!; if (!t.formats.some((f) => formats.includes(f))) e.push(`Pick at least one format for ${t.name}.`); });
    return e;
  };
  const goStep = (i: number) => {
    for (let k = 0; k < i; k++) {
      const e = validate(k);
      if (e.length) { setStep(k); setErrors(e); return; }
    }
    setErrors([]);
    setStep(i);
  };

  const submit = () => {
    const e = [0, 1, 2].flatMap(validate);
    if (e.length) { goStep(2); setErrors(validate(2).length ? validate(2) : e); return; }
    if (cost > balance) return;
    const id = startGeneration({
      title: autoTitle,
      forStudentId: target === 'student' ? sid : undefined,
      forGroupId: target === 'group' ? gid : undefined,
      level: level as Level,
      topic: source === 'topic' ? topic.trim() : subject + ' ' + text.slice(0, 200),
      grammar, vocab, goal, teachingGoals: goals,
      formats, counts: Object.fromEntries(formats.map((f) => [f, counts[f] ?? 5])),
      voice, ageGroup, cost, personalized: !!s && personalize, source,
      dueHint: q.due ? Number(q.due) : undefined,
      origin,
    });
    track('generated', origin);
    go(`/ai/${id}/generating`);
  };

  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const toggleFormat = (f: PracticeType) => {
    setErrors([]);
    if (formats.includes(f)) { setFormats((x) => x.filter((y) => y !== f)); return; }
    setFormats((x) => [...x, f]);
    if (!TEACHING_GOALS.some((t) => goals.includes(t.id) && t.formats.includes(f))) {
      const t = TEACHING_GOALS.find((x) => x.formats.includes(f))!;
      setGoals((g) => [...g, t.id]);
    }
  };
  const toggleGoal = (id: TeachingGoalId) => {
    const t = TEACHING_GOALS.find((x) => x.id === id)!;
    if (goals.includes(id)) {
      const rest = goals.filter((x) => x !== id);
      const keep = new Set(rest.flatMap((r) => TEACHING_GOALS.find((x) => x.id === r)!.formats));
      setGoals(rest);
      setFormats((f) => f.filter((x) => !t.formats.includes(x) || keep.has(x)));
    } else {
      setGoals([...goals, id]);
      setFormats((f) => Array.from(new Set([...f, ...t.formats])));
    }
    setErrors([]);
  };
  const fromLabel = q.from === 'recommendation' ? `Pre-filled from ${pre?.name.split(' ')[0]}’s difficulties` : q.from === 'trail' ? `Pre-filled to review the trail ${pre?.name.split(' ')[0]} just completed` : q.from === 'library' ? 'Pre-filled from your library search' : q.from === 'planner' ? `Pre-filled from your next class with ${pre?.name.split(' ')[0]} — due on the day of the class` : q.from === 'lesson' ? `Pre-filled from your class with ${pre?.name.split(' ')[0]}` : q.from === 'mistakes' ? `Pre-filled from ${pre?.name.split(' ')[0]}’s mistakes in homework` : q.from === 'own-material' ? `Pre-filled from the material you just sent${q.title ? ` (“${q.title}”)` : ''}` : like ? `Same settings as “${like.title}”` : '';

  return (
    <>
      <PageHeader title="Create AI Exercise" crumbs={[{ label: 'AI Exercises', to: '/ai' }, { label: 'Create' }]} />
      <div className="page" style={{ paddingBottom: 100 }}>
        <ol className="stepper" aria-label="Steps">
          {STEPS.map((t, i) => (
            <li key={t} className="row" style={{ gap: 6 }}>
              {i > 0 && <span className="line" />}
              <button className={i === step ? 'current' : i < step ? 'done' : ''} aria-current={i === step ? 'step' : undefined} onClick={() => goStep(i)}>
                <span className="dot">{i < step ? '✓' : i + 1}</span> {t}
              </button>
            </li>
          ))}
        </ol>

        {fromLabel && (
          <div className="banner ai small"><Icon name="spark" size={16} /> {fromLabel}. You can change anything.</div>
        )}

        <div className="wizard-grid">
          <div className="col" style={{ gap: 18 }}>
            {errors.length > 0 && (
              <div className="banner bad" role="alert"><Icon name="alert" /> {errors.join(' ')}</div>
            )}

            {/* ---------- STEP 1 ---------- */}
            {step === 0 && (
              <section className="card pad col" style={{ gap: 18 }}>
                <div>
                  <h2 className="section-title">Who is this exercise for?</h2>
                  <div className="hint">We use their level, goal and difficulties to personalise the questions.</div>
                </div>
                <div style={{ alignSelf: 'flex-start' }}><SegmentedControl label="Exercise for" value={target} onValueChange={(v) => { setTarget(v as any); setErrors([]); }} items={[{ value: 'student', label: 'A student' }, { value: 'group', label: 'A group' }, { value: 'none', label: 'No one yet' }]} /></div>

                {target !== 'none' && (
                  <div className="pick-search">
                    <div style={{ width: 340, maxWidth: '100%' }}>
                      <SearchInput aria-label={target === 'student' ? 'Search students' : 'Search groups'} placeholder={target === 'student' ? 'Search by name, level or goal' : 'Search groups'} value={who} onChange={(e) => setWho(e.target.value)} />
                    </div>
                    <span className="hint">{target === 'student' ? `${students.length} students` : `${groups.length} groups`}{s && target === 'student' ? ` · selected: ${s.name}` : g && target === 'group' ? ` · selected: ${g.name}` : ''}</span>
                  </div>
                )}
                {target === 'student' && (() => {
                  const nq = who.trim().toLowerCase();
                  const list = students.filter((st) => !nq || [st.name, st.level, st.goal, ...st.interests].join(' ').toLowerCase().includes(nq));
                  const sel = students.find((x) => x.id === sid);
                  const rows = sel && !list.includes(sel) ? [sel, ...list] : list;
                  return rows.length ? (
                    <div className="grid-auto pick-scroll" role="radiogroup" aria-label="Student">
                      {rows.map((st) => (
                        <button key={st.id} role="radio" aria-checked={sid === st.id} className={'pick' + (sid === st.id ? ' on' : '')} onClick={() => { setSid(st.id); setErrors([]); }} style={{ flexDirection: 'row', alignItems: 'center' }}>
                          <Avatar name={st.name} color={st.color} />
                          <span className="col grow" style={{ gap: 0, minWidth: 0 }}>
                            <span className="strong">{st.name}</span>
                            <span className="hint">{st.level} · {st.goal}</span>
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : <div className="muted small">No student matches “{who}”. <button className="link-btn" onClick={() => setWho('')}>Clear search</button></div>;
                })()}
                {target === 'group' && (() => {
                  const nq = who.trim().toLowerCase();
                  const list = groups.filter((gr) => !nq || `${gr.name} ${gr.level}`.toLowerCase().includes(nq));
                  return list.length ? (
                    <div className="grid-auto" role="radiogroup" aria-label="Group">
                      {list.map((gr) => (
                        <button key={gr.id} role="radio" aria-checked={gid === gr.id} className={'pick' + (gid === gr.id ? ' on' : '')} onClick={() => { setGid(gr.id); setErrors([]); }}>
                          <span className="row"><Icon name="users" /><span className="strong">{gr.name}</span></span>
                          <span className="hint">{gr.level} · {gr.studentIds.length} students</span>
                        </button>
                      ))}
                    </div>
                  ) : <div className="muted small">No group matches “{who}”. <button className="link-btn" onClick={() => setWho('')}>Clear search</button></div>;
                })()}
                {target === 'none' && <div className="banner info small"><Icon name="info" size={16} /> The exercise goes to your AI Exercises. You can send it to anyone later.</div>}

                {s && (
                  <div className="card" style={{ padding: 14, background: 'var(--ds-status-violet-soft)', borderColor: 'var(--ai-line)' }}>
                    <label className="row" style={{ cursor: 'pointer', flexWrap: 'nowrap' }}>
                      <Switch checked={personalize} onChange={(e) => setPersonalize(e.target.checked)} />
                      <span className="strong">Personalise with {s.name.split(' ')[0]}’s profile</span>
                    </label>
                    {personalize && (
                      <div className="col small" style={{ marginTop: 10, gap: 6 }}>
                        <div><span className="muted">Goal: </span>{s.goal}</div>
                        <div><span className="muted">Interests: </span>{s.interests.join(', ')}</div>
                        <div className="row" style={{ gap: 6 }}>
                          <span className="muted">Needs help with:</span>
                          {s.difficulties.map((d) => (
                            <Button variant="outline" size="small" roundness="round" key={d.label} style={{ height: 26 }} onClick={() => { if (d.grammar) setGrammar((x) => (x.includes(d.grammar!) ? x : [...x, d.grammar!])); if (d.topic && !topic) setTopic(d.topic); setFormats((f) => Array.from(new Set([...f, ...d.practice]))); }}>
                              + {d.label}
                            </Button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="field">
                  <span className="label" id="lvl">Level</span>
                  <div className="row" role="radiogroup" aria-labelledby="lvl" style={{ gap: 6 }}>
                    {LEVELS.map((l) => (
                      <Toggle size="small" roundness="round" pressed={level === l} key={l} role="radio" aria-checked={level === l} onClick={() => { setLevel(l); setErrors([]); }}>{l}</Toggle>
                    ))}
                    {(s || g) && <span className="hint">From {s ? s.name.split(' ')[0] + '’s profile' : 'the group'}</span>}
                  </div>
                </div>
              </section>
            )}

            {/* ---------- STEP 2 ---------- */}
            {step === 1 && (
              <section className="card pad col" style={{ gap: 20 }}>
                <div>
                  <h2 className="section-title">What should {s ? s.name.split(' ')[0] : 'the student'} practise?</h2>
                  <div className="hint">Write anything — a topic, a situation, a grammar point. Or start from a text.</div>
                  {fromProfile && (s || g) && (
                    <div className="row small" style={{ gap: 8, marginTop: 8 }}>
                      {target === 'student' && s ? <><Avatar name={s.name} color={s.color} size={22} /><span>For <b>{s.name}</b> · {s.level}</span></> : g ? <><Icon name="users" size={16} /><span>For <b>{g.name}</b> · {g.level}</span></> : null}
                      <button className="link-btn" onClick={() => setStep(0)}>Change</button>
                    </div>
                  )}
                </div>

                <div className="field">
                  <span className="label">Purpose of this exercise</span>
                  <div style={{ alignSelf: 'flex-start' }}><SegmentedControl label="Purpose" value={goal} onValueChange={setGoal} items={[{ value: 'Introduce', label: 'Introduce new content' }, { value: 'Practise', label: 'Practise' }, { value: 'Review', label: 'Review' }]} /></div>
                </div>

                <div className="field">
                  <span className="label">Teaching goals</span>
                  <span className="hint">Pick one or more — the formats come in the next step. Each goal costs what it costs today. <Badge tone="warning">several goals at once · to validate</Badge></span>
                  <div className="col" role="group" aria-label="Teaching goals" style={{ gap: 6 }}>
                    {TEACHING_GOALS.map((t) => {
                      const on = goals.includes(t.id);
                      return (
                        <label key={t.id} className={'goal-pick goal-pick__head' + (on ? ' on' : '')}>
                          <Checkbox checked={on} onCheckedChange={() => toggleGoal(t.id)} aria-label={t.name} />
                          <span className="col grow" style={{ gap: 2 }}>
                            <span className="row" style={{ gap: 8 }}><span className="strong">{t.name}</span><Badge tone="accent">{t.credits} credits</Badge></span>
                            <span className="small muted">{t.desc}</span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="field">
                  <span className="label">Start from</span>
                  <div style={{ alignSelf: 'flex-start' }}><SegmentedControl label="Start from" value={source} onValueChange={(v) => { setSource(v as any); setErrors([]); }} items={[{ value: 'topic', label: 'A topic' }, { value: 'text', label: 'A text I paste' }, { value: 'pdf', label: 'A PDF' }]} /></div>
                </div>

                {source === 'topic' && (
                  <div className="field">
                    <label htmlFor="topic">Topic</label>
                    <SuggestPicker
                      mode="single" id="topic" label="Topic"
                      placeholder="Search or write a topic — e.g. ordering coffee in Toronto"
                      catalog={TOPIC_CATALOG}
                      value={topic}
                      onChange={(v) => { setTopic(v); setErrors([]); }}
                      createLabel={(q) => `Use “${q}” as a new topic`}
                      chips={[
                        { label: s && personalize ? `Recommended for ${s.name.split(' ')[0]}` : `Recommended for ${level || 'the level'}`, icon: 'spark', items: s && personalize ? Array.from(new Set([...s.difficulties.map((d) => d.topic).filter(Boolean) as string[], ...s.interests])).slice(0, 5) : level ? TOPICS_BY_LEVEL[level] : [] },
                      ]}
                    />
                  </div>
                )}
                {source === 'text' && (
                  <div className="field">
                    <label htmlFor="ptext">Your text</label>
                    <Textarea id="ptext" style={{ minHeight: 150 }} placeholder="Paste an article, a dialogue, notes from class…" value={text} onChange={(e) => { setText(e.target.value); setErrors([]); }} />
                    <div className="hint">{text.trim().length} characters · questions will be about this text.</div>
                  </div>
                )}
                {source === 'pdf' && (
                  <div className="field">
                    <span className="label">PDF</span>
                    <label className="card col" style={{ alignItems: 'center', padding: 24, borderStyle: 'dashed', cursor: 'pointer', gap: 6 }}>
                      <Icon name="upload" size={24} />
                      <span className="strong">{pdf || 'Choose a PDF'}</span>
                      <span className="hint">Up to 10 pages · prototype: content is simulated</span>
                      <input type="file" accept="application/pdf" className="sr-only" onChange={(e) => { setPdf(e.target.files?.[0]?.name ?? ''); setErrors([]); }} />
                    </label>
                  </div>
                )}

                <div className="field">
                  <label className="label" htmlFor="grammar">Grammar focus <span className="muted" style={{ fontWeight: 400 }}>(optional)</span></label>
                  <SuggestPicker
                    mode="multi" id="grammar" label="Grammar"
                    placeholder="Search grammar — e.g. present perfect, conditionals"
                    catalog={Array.from(new Set(Object.values(GRAMMAR_BY_LEVEL).flat()))}
                    value={grammar}
                    onChange={setGrammar}
                    createLabel={(q) => `Add “${q}” as a grammar point`}
                    chips={[
                      { label: s && personalize && s.difficulties.some((d) => d.grammar) ? `Recommended for ${s.name.split(' ')[0]}` : `Recommended for ${level || 'the level'}`, icon: 'spark', items: Array.from(new Set([...(s && personalize ? s.difficulties.map((d) => d.grammar).filter(Boolean) as string[] : []), ...(level ? GRAMMAR_BY_LEVEL[level] : [])])).slice(0, 5) },
                    ]}
                  />
                  <div className="hint">Leave empty to practise the topic in general.</div>
                </div>

                <div className="field">
                  <label className="label" htmlFor="vocab">Vocabulary <span className="muted" style={{ fontWeight: 400 }}>(optional)</span></label>
                  <SuggestPicker
                    mode="multi" id="vocab" label="Vocabulary"
                    placeholder="Search a word, or type a new one + Enter"
                    catalog={allVocab()}
                    value={vocab}
                    onChange={setVocab}
                    createLabel={(q) => `Add “${q}”`}
                    chips={[
                      { label: (source === 'topic' ? topic : text || pdf) ? 'Recommended for this topic' : 'Recommended (write a topic first)', icon: 'spark', items: (source === 'topic' ? topic : text || pdf) ? vocabSuggestions.slice(0, 6) : [] },
                      { label: `Popular at ${level || 'this level'}`, icon: 'trophy', items: level ? VOCAB_POPULAR[level] : VOCAB_POPULAR.A2 },
                    ]}
                  />
                  <div className="hint">{topic || text || pdf ? 'Words recommended from the topic appear above — click to include.' : 'Write a topic to get recommended words.'}</div>
                </div>
                {(() => {
                  if (source !== 'topic' || (!topic.trim() && !grammar.length)) return null;
                  const m = matchLibrary({ grammar: grammar[0], topic, label: topic, level: (level || undefined) as Level | undefined }, 2);
                  const key = m.map((x) => x.item.id).join(',');
                  if (!m.length || libHidden === key) return null;
                  return (
                    <div className="card" style={{ padding: 14, background: 'var(--ds-primary-soft)', borderColor: 'var(--ds-color-flexge-blue-200)' }}>
                      <div className="spread" style={{ alignItems: 'flex-start' }}>
                        <span className="row strong" style={{ gap: 6 }}><Icon name="book" size={16} /> This is already in the Flexge library</span>
                        <IconButton label="Dismiss library suggestion" variant="ghost" size="small" icon={<Icon name="x" />} onClick={() => setLibHidden(key)} />
                      </div>
                      <div className="hint" style={{ marginBottom: 8 }}>Ready-made and reviewed by our pedagogy team. Sending it uses no credits — or keep going to create a personalised version with AI.</div>
                      <div className="col" style={{ gap: 6 }}>
                        {m.map(({ item, reason }) => (
                          <div key={item.id} className="lib-item" style={{ background: 'var(--ds-surface)' }}>
                            <div className="col grow" style={{ gap: 2, minWidth: 0 }}>
                              <span className="strong small">{item.title}</span>
                              <span className="hint">{item.level} · {item.skill} · {item.minutes} min · {reason}</span>
                            </div>
                            <Button variant="outline" size="small" startIcon={<Icon name="send" />} onClick={() => setLibSend(item)}>Send this instead</Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}

              </section>
            )}

            {/* ---------- STEP 3 ---------- */}
            {step === 2 && (
              <section className="card pad col" style={{ gap: 18 }}>
                <div>
                  <h2 className="section-title">How should {s ? s.name.split(' ')[0] : 'the student'} practise?</h2>
                  <div className="hint">The formats of your teaching goals come selected. Switch any off, or add another — a format from a goal you didn’t pick adds that goal’s credits.</div>
                </div>
                <div className="grid-auto grid-auto-formats" role="group" aria-label="Practice formats">
                  {PRACTICES.filter((p) => !p.legacy).map((p) => {
                    const on = formats.includes(p.id);
                    const inGoal = TEACHING_GOALS.find((t) => goals.includes(t.id) && t.formats.includes(p.id));
                    const other = TEACHING_GOALS.find((t) => t.formats.includes(p.id))!;
                    return (
                      <div key={p.id} className={'pick' + (on ? ' on' : '')} style={{ cursor: 'default', padding: 10 }}>
                        <button onClick={() => toggleFormat(p.id)} aria-pressed={on} style={{ all: 'unset', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 8 }}>
                          <PracticeMotion type={p.id} />
                          <span className="spread">
                            <span className="strong">{p.name}</span>
                            <span style={{ width: 22, height: 22, borderRadius: 6, border: '2px solid ' + (on ? 'var(--navy)' : 'var(--line-2)'), background: on ? 'var(--navy)' : 'var(--ds-surface)', color: 'var(--ds-surface)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 13 }}>{on ? '✓' : ''}</span>
                          </span>
                          <span className="hint" style={{ fontWeight: 600, color: 'var(--navy-2)' }}>{inGoal ? inGoal.name : `${other.name} · +${other.credits} credits`}</span>
                          <span className="small muted">{p.desc}</span>
                        </button>
                        {on && (
                          <div className="spread" style={{ borderTop: '1px solid var(--line)', paddingTop: 8 }}>
                            <span className="small">Questions</span>
                            <Stepper label={`${p.name} questions`} value={counts[p.id] ?? 5} onChange={(n) => setCounts((c) => ({ ...c, [p.id]: n }))} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                <span className="hint">Which formats belong to each goal <Badge tone="warning">to confirm</Badge> — Grammar → Unscramble is what Flexge shows today.</span>

                <div className="card col" style={{ padding: 14, gap: 12, boxShadow: 'none' }}>
                  <div className="spread"><span className="strong">Settings</span>{hasAudio && <span className="hint">This exercise has audio — the accent is what the student hears.</span>}</div>
                  <div className="grid-3" style={{ gap: 12 }}>
                    <div className="field">
                      <label htmlFor="wz-accent">Accent</label>
                      <Select id="wz-accent" value={accent} onChange={(x) => { const a = x.target.value; setVoice(VOICES.find((v) => v.accent === a)!.id); }}>
                        {ACCENTS.map((a) => <option key={a} value={a}>{a}</option>)}
                      </Select>
                    </div>
                    <div className="field">
                      <label htmlFor="wz-char">Character (storyteller’s voice)</label>
                      <div className="row" style={{ gap: 6, flexWrap: 'nowrap' }}>
                        <Select id="wz-char" value={voice} onChange={(x) => setVoice(x.target.value)}>
                          {VOICES.filter((v) => v.accent === accent).map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
                        </Select>
                        <IconButton variant="outline" label={`Play ${voiceObj.name}’s voice`} onClick={() => speak('Hi! I will read the sentences in your exercise.', voiceObj.lang)}><Icon name="play" /></IconButton>
                      </div>
                    </div>
                    <div className="field">
                      <label htmlFor="wz-age">Age group</label>
                      <Select id="wz-age" value={ageGroup} onChange={(x) => setAgeGroup(x.target.value)}>
                        {AGE_GROUPS.map((a) => <option key={a} value={a}>{a}</option>)}
                      </Select>
                    </div>
                  </div>
                  <span className="hint">Characters for each accent and the age-group options <Badge tone="warning">to confirm</Badge> — Flexge today shows Brazilian · Will and Adults.</span>
                </div>
              </section>
            )}
          </div>

          {/* ---------- SUMMARY ---------- */}
          <aside className="card pad col wizard-summary" style={{ gap: 12 }} aria-label="Summary">
            <div className="strong" style={{ color: 'var(--navy)' }}>Summary</div>
            <Row k="For">{s ? <span className="row" style={{ gap: 6 }}><Avatar name={s.name} color={s.color} size={20} />{s.name}</span> : g ? g.name : target === 'none' ? 'No one yet' : '—'}</Row>
            <Row k="Level">{level ? <LevelBadge level={level} /> : '—'}</Row>
            <Row k="Purpose">{goal}</Row>
            <Row k="Accent">{accent} · {voiceObj.name}</Row>
            <Row k="Age group">{ageGroup}</Row>
            <Row k="Teaching goals">{goals.length ? goals.map(goalName).join(", ") : "—"}</Row>
            <Row k={source === 'topic' ? 'Topic' : 'Source'}>{subject || '—'}</Row>
            {grammar.length > 0 && <Row k="Grammar">{grammar.join(', ')}</Row>}
            {vocab.length > 0 && <Row k="Vocabulary">{vocab.length} words</Row>}
            <Row k="Formats">{formats.length ? formats.map(practiceName).join(', ') : '—'}</Row>
            {formats.length > 0 && <Row k="Questions">{totalQ}</Row>}
            <hr style={{ border: 0, borderTop: '1px solid var(--line)', width: '100%', margin: 0 }} />
            <div className="spread"><span className="strong">Cost</span><span className="strong" style={{ color: 'var(--ai)' }}>{cost} credit{cost === 1 ? '' : 's'}</span></div>
            {firstFree ? (
              <div className="banner ai small"><Icon name="spark" size={16} /><span className="grow"><b>Your first practice is free.</b> {listCost > 0 ? `It would cost ${listCost} credit${listCost === 1 ? '' : 's'}.` : ''} Try it before buying credits. <Badge tone="warning">to confirm · HV7</Badge></span></div>
            ) : (
              <div className="hint">{goals.length ? goals.map((id) => `${goalName(id)} ${TEACHING_GOALS.find((t) => t.id === id)!.credits}`).join(" + ") + " credits." : "Pick a teaching goal."} Editing and regenerating single questions is free. If generation fails, credits come back.</div>
            )}
            <div className="spread small"><span className="muted">Balance after</span><span>{(balance - cost).toLocaleString('en-US')}</span></div>
            {cost > balance ? (
              <div className="banner bad small"><span className="grow">Not enough credits.</span><Button variant="outline" size="small" onClick={() => setBuyOpen(true)}>Buy credits</Button></div>
            ) : balance - cost < LOW_BALANCE ? (
              <div className="banner warn small"><span className="grow">Low balance after this one.</span><Button variant="ghost" size="small" onClick={() => setBuyOpen(true)}>Buy credits</Button></div>
            ) : null}
          </aside>
        </div>
      </div>

      {buyOpen && <BuyCredits onClose={() => setBuyOpen(false)} />}
      <div className="footer-bar">
        <Button variant="outline" onClick={() => (step === 0 || (step === 1 && fromProfile) ? history.back() : goStep(step - 1))}><Icon name="back" size={16} /> {step === 0 || (step === 1 && fromProfile) ? 'Cancel' : 'Back'}</Button>
        <span className="muted small">Step {step + 1} of 3</span>
        {step < 2 ? (
          <Button variant="primary" onClick={() => { const e = validate(step); if (e.length) setErrors(e); else goStep(step + 1); }}>
            Next: {STEPS[step + 1]} <Icon name="chevron" size={16} />
          </Button>
        ) : (
          <Button variant="accent" disabled={cost> balance} onClick={submit}>
            <Icon name="spark" /> {firstFree ? 'Generate · free' : `Generate · ${cost} credit${cost === 1 ? '' : 's'}`}
          </Button>
        )}
      </div>
      {libSend && (
        <SendDrawer kind="flexge" refId={libSend.id} title={libSend.title} presetStudents={sid && target === 'student' ? [sid] : []} presetGroup={target === 'group' ? gid : undefined} origin="ai-wizard-library"
          onClose={() => setLibSend(null)} onSent={(id) => go(`/homework?sent=${id}`)} />
      )}
    </>
  );
}

const Row = ({ k, children }: { k: string; children: React.ReactNode }) => (
  <div className="spread small" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
    <span className="muted" style={{ flex: 'none' }}>{k}</span>
    <span style={{ textAlign: 'right', minWidth: 0 }}>{children}</span>
  </div>
);
