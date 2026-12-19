import { useState } from 'react';
import { Exercise, practiceName } from '../data';
import { go, useApp } from '../store';
import { Avatar, HowItWorks, Icon, LevelBadge, Menu, Modal, PageHeader } from '../components/ui';
import SendDrawer from '../components/SendDrawer';
import { Badge, Button, IconButton, Spinner } from '../design-system';

export default function AiList() {
  const { exercises, student, group, homeworks, seenHowItWorks, setSeenHowItWorks, deleteExercise, duplicateExercise, updateExercise, toast } = useApp();
  const [how, setHow] = useState(false);
  const [send, setSend] = useState<Exercise | null>(null);
  const [del, setDel] = useState<Exercise | null>(null);
  const [tab, setTab] = useState<'all' | 'draft' | 'published'>('all');

  const rows = exercises.filter((e) => tab === 'all' || (tab === 'draft' ? e.status !== 'published' : e.status === 'published'));

  return (
    <>
      <PageHeader
        title="AI Exercises"
        sub="Practices made by AI for your students. You review everything before sending."
        actions={
          <>
            <Button variant="ghost" onClick={() => setHow(true)}><Icon name="info" /> How it works</Button>
            <Button variant="primary" onClick={() => go('/ai/new')}><Icon name="plus" /> Create exercise</Button>
          </>
        }
      />
      <div className="page">
        {!seenHowItWorks && (
          <div className="banner ai">
            <Icon name="spark" />
            <span className="grow"><b>New here?</b> Pick a student, a topic and the formats — AI writes the practice, you review it as the student will see it, and send it as homework.</span>
            <Button variant="outline" size="small" onClick={() => setHow(true)}>See how it works</Button>
            <button className="link-btn small" onClick={setSeenHowItWorks}>Dismiss</button>
          </div>
        )}

        <div className="segmented" role="tablist" style={{ alignSelf: 'flex-start' }}>
          {(['all', 'draft', 'published'] as const).map((k) => (
            <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>
              {k === 'all' ? 'All' : k === 'draft' ? 'Drafts' : 'Published'}
            </button>
          ))}
        </div>

        <div className="col" style={{ gap: 10 }}>
          {rows.map((e) => {
            const s = student(e.forStudentId);
            const g = group(e.forGroupId);
            const sentTo = homeworks.filter((h) => h.kind === 'ai' && h.refId === e.id);
            const open = () => go(e.status === 'generating' || e.status === 'failed' ? `/ai/${e.id}/generating` : `/ai/${e.id}`);
            return (
              <article key={e.id} className="card" style={{ padding: '14px 18px' }}>
                <div className="row" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
                  <span style={{ width: 40, height: 40, borderRadius: 10, background: 'var(--ai-soft)', color: 'var(--ai)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}><Icon name="spark" /></span>
                  <div className="col grow" style={{ gap: 6 }}>
                    <div className="row">
                      <button className="link-btn strong" style={{ textDecoration: 'none', color: 'var(--ink)', fontSize: 15 }} onClick={open}>{e.title}</button>
                      {e.status === 'published' && <Badge tone="success">Published</Badge>}
                      {e.status === 'draft' && <Badge tone="neutral">Draft</Badge>}
                      {e.status === 'failed' && <Badge tone="danger">Failed · credits returned</Badge>}
                      {e.status === 'generating' && <Badge tone="accent"><Spinner /> Generating {Math.round(e.progress ?? 0)}%</Badge>}
                    </div>
                    <div className="row small muted" style={{ gap: 12 }}>
                      <LevelBadge level={e.level} />
                      <span>{e.formats.map(practiceName).join(' · ')}</span>
                      {e.questions.length > 0 && <span>{e.questions.length} questions</span>}
                      <span>{e.createdDaysAgo === 0 ? 'Created today' : `Created ${e.createdDaysAgo} days ago`}</span>
                    </div>
                    <div className="row small" style={{ gap: 8 }}>
                      {s && <span className="row" style={{ gap: 6 }}><Avatar name={s.name} color={s.color} size={20} /> Made for {s.name}</span>}
                      {g && <span className="row" style={{ gap: 6 }}><Icon name="users" size={16} /> Made for {g.name}</span>}
                      {sentTo.length > 0 ? (
                        <a href="#/homework" style={{ textDecoration: 'none' }}><Badge tone="info">Sent as homework · {sentTo.length}×</Badge></a>
                      ) : e.status === 'published' ? (
                        <Badge tone="warning">Not sent yet</Badge>
                      ) : null}
                    </div>
                  </div>
                  <div className="row" style={{ flexWrap: 'nowrap' }}>
                    {e.status === 'draft' && <Button variant="primary" size="small" onClick={open}>Review</Button>}
                    {e.status === 'published' && <Button variant="primary" size="small" onClick={() => setSend(e)}><Icon name="send" size={14} /> Send</Button>}
                    {(e.status === 'generating' || e.status === 'failed') && <Button variant="outline" size="small" onClick={open}>See status</Button>}
                    {(e.status === 'draft' || e.status === 'published') && (
                      <Button variant="outline" size="small" title="Free — makes an editable copy" onClick={() => { const id = duplicateExercise(e.id); toast({ tone: 'ok', text: 'Copy created as a draft. No credits used.', action: { label: 'Open', to: `/ai/${id}` } }); }}>
                        <Icon name="copy" size={14} /> Duplicate
                      </Button>
                    )}
                    <Menu trigger={(t) => <IconButton variant="ghost" size="small" label={`More actions for ${e.title}`} onClick={t}><Icon name="dots" /></IconButton>}>
                      {(close) => (
                        <>
                          {(e.status === 'draft' || e.status === 'published') && (
                            <>
                              <button onClick={() => { close(); go(`/ai/${e.id}`); }}>
                                <span className="strong">Edit</span><span className="hint">Change questions, add or regenerate</span>
                              </button>
                              <button onClick={() => { close(); go(`/ai/${e.id}?preview=1`); }}>
                                <span className="strong">Preview as student</span>
                              </button>
                            </>
                          )}
                          <button onClick={() => { close(); go(`/ai/new?like=${e.id}`); }}>
                            <span className="strong">Create a new one like this</span><span className="hint">Same settings, new questions (uses credits)</span>
                          </button>
                          <hr />
                          <button style={{ color: 'var(--bad)' }} onClick={() => { close(); setDel(e); }}>Delete</button>
                        </>
                      )}
                    </Menu>
                  </div>
                </div>
              </article>
            );
          })}
          {!rows.length && <div className="card pad muted" style={{ textAlign: 'center' }}>Nothing here yet.</div>}
        </div>
      </div>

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
