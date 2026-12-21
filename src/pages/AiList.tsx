import { useState } from 'react';
import { ACCENTS, Exercise, LEVELS, PRACTICES, VOICES, practiceName } from '../data';
import { go, useApp } from '../store';
import { Avatar, HowItWorks, Icon, LevelBadge, CreditsCard, Modal, PageHeader, PageToolbar, SelectBar } from '../components/ui';
import SendDrawer from '../components/SendDrawer';
import { Badge, Button, Checkbox, DropdownMenu, IconButton, SearchInput, SegmentedControl, Select, Spinner, Toggle } from '../design-system';

export default function AiList() {
  const { exercises, student, group, homeworks, seenHowItWorks, setSeenHowItWorks, deleteExercise, duplicateExercise, updateExercise, toast } = useApp();
  const [how, setHow] = useState(false);
  const [send, setSend] = useState<Exercise | null>(null);
  const [del, setDel] = useState<Exercise | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [sendMany, setSendMany] = useState(false);
  const toggle = (id: string) => setPicked((x) => (x.includes(id) ? x.filter((y) => y !== id) : [...x, id]));
  const [tab, setTab] = useState<'all' | 'draft' | 'published'>('all');

  // Filters (structure of today's AI-Exercises Studio, simplified)
  const [q, setQ] = useState('');
  const [level, setLevel] = useState<string>('');
  const [format, setFormat] = useState<string>('');
  const [who, setWho] = useState<string>('');
  const [accentF, setAccentF] = useState<string>('');
  const filtered = exercises.filter((e) =>
    (tab === 'all' || (tab === 'draft' ? e.status !== 'published' : e.status === 'published')) &&
    (!q.trim() || (e.title + ' ' + e.topic + ' ' + e.grammar.join(' ') + ' ' + e.vocab.join(' ')).toLowerCase().includes(q.trim().toLowerCase())) &&
    (!level || e.level === level) &&
    (!format || e.formats.includes(format as any)) &&
    (!who || e.forStudentId === who || e.forGroupId === who) &&
    (!accentF || VOICES.find((v) => v.id === e.voice)?.accent === accentF));
  const anyFilter = !!(q || level || format || who || accentF || tab !== 'all');
  const clear = () => { setQ(''); setLevel(''); setFormat(''); setWho(''); setAccentF(''); setTab('all'); };
  const people = Array.from(new Set(exercises.map((e) => e.forStudentId ?? e.forGroupId).filter(Boolean))) as string[];

  return (
    <>
      <PageHeader
        title="AI Exercises"
        sub="Practices made by AI for your students. You review everything before sending."
      />
      <div className="page">
        <CreditsCard />
        {!seenHowItWorks && (
          <div className="banner ai">
            <Icon name="spark" />
            <span className="grow"><b>New here?</b> Pick a student, a topic and the formats — AI writes the practice, you review it as the student will see it, and send it as homework.</span>
            <Button variant="outline" size="small" onClick={() => setHow(true)}>See how it works</Button>
            <Button variant="ghost" size="small" onClick={setSeenHowItWorks}>Dismiss</Button>
          </div>
        )}

        <PageToolbar left={<span className="small muted">{filtered.length} exercise{filtered.length === 1 ? '' : 's'}</span>}>
          <Button variant="ghost" onClick={() => setHow(true)}><Icon name="info" /> How it works</Button>
          <Button variant="primary" onClick={() => go('/ai/new')}><Icon name="plus" /> Create exercise</Button>
        </PageToolbar>

        <div className="ai-list-grid">
          <aside className="ai-filters" aria-label="Filters">
            <div className="spread"><span className="strong">Filters</span>{anyFilter && <button className="link-btn small" onClick={clear}>Clear</button>}</div>
            <SearchInput aria-label="Search exercises" placeholder="Search title, topic, grammar" value={q} onChange={(x) => setQ(x.target.value)} />
            <div className="field">
              <span className="label">Status</span>
              <SegmentedControl label="Status" value={tab} onValueChange={(v) => setTab(v as any)} items={[{ value: 'all', label: 'All' }, { value: 'draft', label: 'Drafts' }, { value: 'published', label: 'Published' }]} />
            </div>
            <div className="field">
              <span className="label" id="lv-l">Level</span>
              <div className="row" role="group" aria-labelledby="lv-l" style={{ gap: 6 }}>
                {LEVELS.map((l) => <Toggle key={l} size="small" roundness="round" pressed={level === l} onClick={() => setLevel(level === l ? '' : l)}>{l}</Toggle>)}
              </div>
            </div>
            <div className="field">
              <label className="label" htmlFor="f-format">Format</label>
              <Select id="f-format" value={format} onChange={(x) => setFormat(x.target.value)}>
                <option value="">All formats</option>
                {PRACTICES.filter((p) => !p.legacy).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </Select>
            </div>
            <div className="field">
              <label className="label" htmlFor="f-accent">Accent</label>
              <Select id="f-accent" value={accentF} onChange={(x) => setAccentF(x.target.value)}>
                <option value="">All accents</option>
                {ACCENTS.map((a) => <option key={a} value={a}>{a}</option>)}
              </Select>
            </div>
            <div className="field">
              <label className="label" htmlFor="f-who">Made for</label>
              <Select id="f-who" value={who} onChange={(x) => setWho(x.target.value)}>
                <option value="">Anyone</option>
                {people.map((id) => <option key={id} value={id}>{student(id)?.name ?? group(id)?.name ?? id}</option>)}
              </Select>
            </div>
          </aside>

          <div className="col" style={{ gap: 10 }}>
            {filtered.map((e) => {
              const s = student(e.forStudentId);
              const g = group(e.forGroupId);
              const sentTo = homeworks.filter((h) => h.kind === 'ai' && h.refId === e.id);
              const open = () => go(e.status === 'generating' || e.status === 'failed' ? `/ai/${e.id}/generating` : `/ai/${e.id}`);
              return (
                <article key={e.id} className={`ai-card lvl-${e.level[0].toLowerCase()}${picked.includes(e.id) ? ' is-selected' : ''}`}>
                  {e.status === 'published'
                    ? <Checkbox aria-label={`Select ${e.title}`} checked={picked.includes(e.id)} onCheckedChange={() => toggle(e.id)} />
                    : <span style={{ width: 16, flex: 'none' }} title="Publish it first to send it with others" />}
                  <span className="ai-card__level" aria-label={`Level ${e.level}`}>{e.level}</span>
                  <div className="col grow" style={{ gap: 6, minWidth: 0 }}>
                    <div className="row" style={{ gap: 8 }}>
                      <button className="link-btn strong ai-card__title" onClick={open}>{e.title}</button>
                      {e.status === 'published' && <Badge tone="success">Published</Badge>}
                      {e.status === 'draft' && <Badge tone="neutral">Draft</Badge>}
                      {e.status === 'failed' && <Badge tone="danger">Failed · credits returned</Badge>}
                      {e.status === 'generating' && <Badge tone="accent"><Spinner /> Generating {Math.round(e.progress ?? 0)}%</Badge>}
                    </div>
                    <div className="small muted">{e.formats.map(practiceName).join(' · ')}{e.questions.length > 0 ? ` · ${e.questions.length} questions` : ''}{e.topic ? ` · ${e.topic}` : ''}{e.grammar.length ? ` · ${e.grammar.join(', ')}` : ''}{VOICES.find((v) => v.id === e.voice) ? ` · ${VOICES.find((v) => v.id === e.voice)!.accent} accent` : ''}</div>
                    <div className="row small muted" style={{ gap: 10 }}>
                      {s && <span className="row" style={{ gap: 6 }}><Avatar name={s.name} color={s.color} size={18} /> {s.name}</span>}
                      {g && <span className="row" style={{ gap: 6 }}><Icon name="users" size={14} /> {g.name}</span>}
                      <span>{e.createdDaysAgo === 0 ? 'Created today' : `Created ${e.createdDaysAgo} days ago`}</span>
                      {sentTo.length > 0 && <a href="#/homework" className="small">Sent as homework · {sentTo.length}×</a>}
                    </div>
                  </div>
                  <div className="row ai-card__actions" style={{ flexWrap: 'nowrap', gap: 6 }}>
                    {e.status === 'draft' && <Button variant="primary" size="small" onClick={open}>Review</Button>}
                    {e.status === 'published' && <Button variant="primary" size="small" onClick={() => setSend(e)}><Icon name="send" size={14} /> Send</Button>}
                    {(e.status === 'generating' || e.status === 'failed') && <Button variant="outline" size="small" onClick={open}>See status</Button>}
                    {(e.status === 'draft' || e.status === 'published') && (
                      <IconButton variant="ghost" size="small" label={`Preview ${e.title} as the student`} icon={<Icon name="eye" />} onClick={() => go(`/ai/${e.id}?preview=1`)} />
                    )}
                    <DropdownMenu
                      label={`More actions for ${e.title}`}
                      align="end"
                      trigger={<IconButton variant="ghost" size="small" label={`More actions for ${e.title}`} icon={<Icon name="dots" />} />}
                      items={[
                        ...(e.status === 'draft' || e.status === 'published'
                          ? [
                              { id: 'edit', label: 'Edit', description: 'Change questions, add or regenerate', icon: <Icon name="edit" />, onSelect: () => go(`/ai/${e.id}`) },
                              { id: 'dup', label: 'Duplicate', description: 'Free — an editable copy', icon: <Icon name="copy" />, onSelect: () => { const id = duplicateExercise(e.id); toast({ tone: 'ok', text: 'Copy created as a draft. No credits used.', action: { label: 'Open', to: `/ai/${id}` } }); } },
                            ]
                          : []),
                        { id: 'like', label: 'Create a new one like this', description: 'Same settings, new questions (uses credits)', icon: <Icon name="spark" />, onSelect: () => go(`/ai/new?like=${e.id}`) },
                        { id: 'sep', separator: true },
                        { id: 'del', label: 'Delete', destructive: true, icon: <Icon name="trash" />, onSelect: () => setDel(e) },
                      ]}
                    />
                  </div>
                </article>
              );
            })}
            {!filtered.length && (
              <div className="card pad col" style={{ alignItems: 'center', gap: 8, textAlign: 'center' }}>
                <span className="muted">{anyFilter ? 'No exercise matches these filters.' : 'Nothing here yet.'}</span>
                {anyFilter ? <Button variant="outline" size="small" onClick={clear}>Clear filters</Button> : <Button variant="primary" size="small" onClick={() => go('/ai/new')}>Create exercise</Button>}
              </div>
            )}
            <SelectBar count={picked.length} onClear={() => setPicked([])} onSend={() => setSendMany(true)} />
          </div>
        </div>
      </div>

      {sendMany && (
        <SendDrawer kind="ai" refId={picked[0]} title="" origin="ai-list" items={picked.map((id) => ({ kind: 'ai' as const, refId: id, title: exercises.find((x) => x.id === id)!.title }))} onClose={() => setSendMany(false)} onSent={(id) => { setSendMany(false); setPicked([]); go(`/homework?sent=${id}`); }} />
      )}
      {how && <HowItWorks onClose={() => { setHow(false); setSeenHowItWorks(); }} />}
      {send && (
        <SendDrawer kind="ai" origin={send.origin} presetDue={send.dueHint} refId={send.id} title={send.title} presetStudents={send.forStudentId ? [send.forStudentId] : []} presetGroup={send.forGroupId} onClose={() => setSend(null)} onSent={(id) => { updateExercise(send.id, { status: 'published' }); go(`/homework?sent=${id}`); }} />
      )}
      {del && (
        <Modal title="Delete this exercise?" onClose={() => setDel(null)} footer={<><Button variant="outline" onClick={() => setDel(null)}>Cancel</Button><Button variant="destructive" onClick={() => { deleteExercise(del.id); setDel(null); toast({ text: 'Exercise deleted.' }); }}>Delete</Button></>}>
          <p style={{ margin: 0 }}>“{del.title}” will be removed. Homework already sent with it stays with the students. Credits are not returned.</p>
        </Modal>
      )}
    </>
  );
}
