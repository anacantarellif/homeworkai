import { useEffect, useState } from 'react';
import { Question, practiceName } from '../data';
import { Icon, speak } from './ui';
import { Button, Input, Spinner, Textarea, Toggle } from '../design-system';

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();

// Interactive "student view". Used before publishing, so the teacher sees exactly what the student gets.
export default function PhonePreview({ questions, title, description, index, onIndex, lang = 'en-US' }: { questions: Question[]; title: string; description?: string; index: number; onIndex: (i: number) => void; lang?: string }) {
  const [sel, setSel] = useState<string | null>(null);
  const [typed, setTyped] = useState('');
  const [checked, setChecked] = useState(false);
  const [rec, setRec] = useState<'idle' | 'rec' | 'done'>('idle');
  const [picked, setPicked] = useState<number[]>([]);
  const [score, setScore] = useState<Record<string, boolean>>({});

  useEffect(() => { setSel(null); setTyped(''); setChecked(false); setRec('idle'); setPicked([]); }, [index, questions[index]?.id]);

  const done = index >= questions.length;
  const q = questions[index];

  if (!questions.length) {
    return <div className="phone"><div className="muted" style={{ margin: 'auto', textAlign: 'center' }}>No questions yet.</div></div>;
  }

  if (done) {
    const right = Object.values(score).filter(Boolean).length;
    return (
      <div className="phone" style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
        <div style={{ fontSize: 48 }}>🎉</div>
        <div className="strong" style={{ fontSize: 18 }}>Homework complete!</div>
        <div className="muted">{right} of {questions.filter((x) => x.type !== 'presentation').length} correct</div>
        <Button variant="primary" onClick={() => { setScore({}); onIndex(0); }}>Start again</Button>
      </div>
    );
  }

  const isRight = (() => {
    if (q.type === 'dictation') return norm(typed) === norm(q.answer || q.prompt);
    if (q.type === 'pronunciation') return rec === 'done';
    if (q.type === 'presentation') return true;
    if (q.type === 'writing' || q.type === 'speaking') return q.type === 'writing' || rec === 'done';
    if (q.type === 'gapwrite') return norm(typed) === norm(q.answer);
    if (q.type === 'unscramble') {
      const fixed = (q.extra ?? '').split(',').filter(Boolean).map(Number);
      const moving = q.answer.trim().split(/\s+/).filter((_, i) => !fixed.includes(i));
      return picked.map((i) => q.options![i]).join(' ') === moving.join(' ');
    }
    return sel === q.answer;
  })();

  const canCheck = q.type === 'presentation' || q.type === 'pronunciation' || q.type === 'speaking' ? rec === 'done' || q.type === 'presentation' : q.type === 'dictation' || q.type === 'writing' || q.type === 'gapwrite' ? typed.trim().length > 0 : q.type === 'unscramble' ? picked.length === q.answer.trim().split(/\s+/).length - (q.extra ?? '').split(',').filter(Boolean).length : !!sel;

  const check = () => {
    if (q.type === 'presentation') { next(); return; }
    setChecked(true);
    setScore((s) => ({ ...s, [q.id]: isRight }));
  };
  const next = () => onIndex(index + 1);

  const gapParts = q.prompt.split('___');

  return (
    <div className="phone" aria-label="Student preview">
      <div className="spread small muted">
        <span className="strong" style={{ color: 'var(--navy)' }}>{title}</span>
        <span>{index + 1}/{questions.length}</span>
      </div>
      <div className="progress"><span style={{ width: `${(index / questions.length) * 100}%`, background: 'var(--green-lv)' }} /></div>
      {index === 0 && description?.trim() && (
        <div className="banner info small" style={{ padding: '8px 10px' }}><Icon name="chat" size={14} /> {description}</div>
      )}
      <div className="small muted" style={{ textTransform: 'uppercase', letterSpacing: '.05em', fontWeight: 700 }}>{practiceName(q.type)}</div>

      <div className="col grow" style={{ gap: 12, overflowY: 'auto', minHeight: 0 }}>
        {q.type === 'gap' && (
          <>
            <div className="small muted">Complete the sentence.</div>
            <div style={{ fontSize: 18, lineHeight: 1.6 }}>
              {gapParts[0]}
              <span style={{ display: 'inline-block', minWidth: 60, borderBottom: '2px solid var(--navy-2)', textAlign: 'center', color: checked ? (isRight ? 'var(--ok)' : 'var(--bad)') : 'var(--navy)', fontWeight: 700 }}>{sel ?? '\u00a0'}</span>
              {gapParts[1]}
            </div>
            <div className="row">
              {q.options?.map((o) => (
                <Toggle size="small" roundness="round" pressed={sel === o} key={o} disabled={checked} onClick={() => setSel(o)}>{o}</Toggle>
              ))}
            </div>
          </>
        )}

        {(q.type === 'mc' || q.type === 'vocab' || q.type === 'tf') && (
          <>
            <div className="small muted">{q.type === 'vocab' ? 'What does this word mean?' : q.type === 'tf' ? 'True or false?' : 'Choose the correct answer.'}</div>
            <div style={{ fontSize: q.type === 'vocab' ? 24 : 17, fontWeight: q.type === 'vocab' ? 700 : 500, color: q.type === 'vocab' ? 'var(--navy)' : undefined }}>{q.prompt}</div>
            <div className={q.type === 'tf' ? 'grid-2' : 'col'}>
              {q.options?.map((o) => {
                const st = checked ? (o === q.answer ? ' right' : o === sel ? ' wrong' : '') : sel === o ? ' sel' : '';
                return (
                  <button key={o} className={'answer' + st} disabled={checked} onClick={() => setSel(o)} style={{ textAlign: 'left' }}>{o}</button>
                );
              })}
            </div>
          </>
        )}

        {q.type === 'dictation' && (
          <>
            <div className="small muted">Listen and type what you hear.</div>
            <Button variant="primary" size="large" style={{ alignSelf: 'center', borderRadius: 30 }} onClick={() => speak(q.prompt, lang)}>
              <Icon name="sound" /> Play
            </Button>
            <Textarea placeholder="Type here…" value={typed} disabled={checked} onChange={(e) => setTyped(e.target.value)} />
            {checked && !isRight && <div className="small"><span className="muted">Correct: </span>{q.prompt}</div>}
          </>
        )}

        {q.type === 'unscramble' && (() => {
          const words = q.answer.trim().split(/\s+/);
          const fixed = (q.extra ?? '').split(',').filter(Boolean).map(Number);
          let k = 0;
          return (
            <>
              <div className="small muted">Tap the words and build the sentence.</div>
              <div className="uns-sentence">
                {words.map((w, i) => {
                  if (fixed.includes(i)) return <b key={i}>{w}</b>;
                  const slot = k++;
                  const opt = picked[slot];
                  return (
                    <button key={i} className={'uns-slot' + (opt != null ? ' filled' : '') + (checked ? (isRight ? ' ok' : ' bad') : '')} disabled={checked || opt == null} onClick={() => setPicked((p) => p.slice(0, slot))} aria-label={opt != null ? `Remove ${q.options![opt]}` : 'Empty'}>
                      {opt != null ? q.options![opt] : '\u00a0'}
                    </button>
                  );
                })}
              </div>
              <div className="row" style={{ gap: 6 }}>
                {q.options!.map((o, i) => (
                  <Toggle key={i} size="small" pressed={picked.includes(i)} disabled={checked || picked.includes(i)} onClick={() => setPicked((p) => [...p, i])}>{o}</Toggle>
                ))}
              </div>
              {checked && !isRight && <div className="small"><span className="muted">Correct: </span>{q.answer}</div>}
            </>
          );
        })()}

        {q.type === 'gapwrite' && (
          <>
            <div className="small muted">Listen and type the missing word.</div>
            <Button variant="primary" size="small" style={{ alignSelf: 'flex-start', borderRadius: 30 }} onClick={() => speak(q.prompt.replace('___', q.answer), lang)}><Icon name="sound" /> Play</Button>
            <div style={{ fontSize: 18, lineHeight: 1.6 }}>{gapParts[0]}<Input aria-label="Missing word" value={typed} disabled={checked} onChange={(e) => setTyped(e.target.value)} style={{ display: 'inline-block', width: 110, margin: '0 4px' }} />{gapParts[1]}</div>
            {checked && !isRight && <div className="small"><span className="muted">Correct: </span>{q.answer}</div>}
          </>
        )}

        {q.type === 'speaking' && (
          <>
            <div className="small muted">Listen to the question and answer out loud.</div>
            <div style={{ fontSize: 17, fontWeight: 600 }}>{q.prompt}</div>
            <Button variant="ghost" size="small" style={{ alignSelf: 'flex-start' }} onClick={() => speak(q.prompt, lang)}>▶ Listen to the question</Button>
            <Button variant="outline" size="large" style={{ alignSelf: 'center', borderRadius: 40, width: 80, height: 80, background: rec === 'rec' ? 'var(--bad)' : rec === 'done' ? 'var(--green-lv)' : 'var(--ds-surface)', color: rec === 'idle' ? 'var(--bad)' : 'var(--ds-surface)', borderColor: rec === 'done' ? 'var(--green-lv)' : 'var(--bad)' }} aria-label={rec === 'rec' ? 'Recording' : 'Record'} disabled={checked} onClick={() => { setRec('rec'); setTimeout(() => setRec('done'), 1600); }}>
              {rec === 'rec' ? <Spinner /> : <Icon name={rec === 'done' ? 'check' : 'mic'} size={26} />}
            </Button>
            <div className="small muted" style={{ textAlign: 'center' }}>{rec === 'idle' ? 'Tap to record (simulated)' : rec === 'rec' ? 'Recording…' : 'Recorded'}</div>
          </>
        )}

        {q.type === 'writing' && (
          <>
            <div className="small muted">Write your answer. Your teacher will correct it.</div>
            <div style={{ fontSize: 16, fontWeight: 600 }}>{q.prompt}</div>
            <Textarea placeholder="Write here…" style={{ minHeight: 100 }} value={typed} disabled={checked} onChange={(e) => setTyped(e.target.value)} />
          </>
        )}

        {q.type === 'pronunciation' && (
          <>
            <div className="small muted">Read the sentence aloud.</div>
            <div style={{ fontSize: 18, fontWeight: 600 }}>{q.prompt}</div>
            <Button variant="ghost" size="small" style={{ alignSelf: 'flex-start' }} onClick={() => speak(q.prompt, lang)}>▶ Listen first</Button>
            <Button variant="outline" size="large" style={{ alignSelf: 'center', borderRadius: 40, width: 80, height: 80, background: rec === 'rec' ? 'var(--bad)' : rec === 'done' ? 'var(--green-lv)' : 'var(--ds-surface)', color: rec === 'idle' ? 'var(--bad)' : 'var(--ds-surface)', borderColor: rec === 'done' ? 'var(--green-lv)' : 'var(--bad)' }} aria-label={rec === 'rec' ? 'Recording' : 'Record'} disabled={checked} onClick={() => { setRec('rec'); setTimeout(() => setRec('done'), 1600); }}
            >
              {rec === 'rec' ? <Spinner /> : <Icon name={rec === 'done' ? 'check' : 'mic'} size={26} />}
            </Button>
            <div className="small muted" style={{ textAlign: 'center' }}>{rec === 'idle' ? 'Tap to record (simulated)' : rec === 'rec' ? 'Listening…' : 'Recorded'}</div>
          </>
        )}

        {q.type === 'presentation' && (
          <div className="col" style={{ alignItems: 'center', textAlign: 'center', gap: 10, marginTop: 20 }}>
            <div style={{ fontSize: 64 }}>{q.extra}</div>
            <div style={{ fontSize: 26, fontWeight: 700, color: 'var(--navy)' }}>{q.prompt}</div>
            <Button variant="ghost" size="small" onClick={() => speak(q.prompt, lang)}>▶ Listen</Button>
            <div className="muted">“{q.example}”</div>
          </div>
        )}
      </div>

      {checked && (
        <div className={'banner ' + (isRight ? 'ok' : 'bad')} role="status">
          <Icon name={isRight ? 'check' : 'x'} /> {isRight ? (q.type === 'pronunciation' ? 'Great pronunciation!' : q.type === 'writing' ? 'Sent! Your teacher will correct it.' : q.type === 'speaking' ? 'Recorded! Your teacher will listen to it.' : 'Correct!') : `Not quite. Answer: ${q.answer}`}
        </div>
      )}
      {checked || q.type === 'presentation' ? (
        <Button variant="primary" size="large" onClick={next}>{index === questions.length - 1 ? 'Finish' : 'Next'}</Button>
      ) : (
        <Button variant="primary" size="large" disabled={!canCheck} onClick={check}>Check</Button>
      )}
    </div>
  );
}
