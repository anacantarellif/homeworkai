import { useState } from 'react';
import { Exercise, practiceName } from '../data';
import { go, useApp } from '../store';
import { Avatar, HowItWorks, Icon, LevelBadge, Menu, Modal, PageHeader } from '../components/ui';
import SendDrawer from '../components/SendDrawer';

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
        title={<span className="row">AI Exercises <span className="badge ai">BETA</span></span>}
        sub="Practices made by AI for your students. You review everything before sending."
        actions={
          <>
            <button className="btn ghost" onClick={() => setHow(true)}><Icon name="info" /> How it works</button>
            <button className="btn primary" onClick={() => go('/ai/new')}><Icon name="plus" /> Create exercise</button>
          </>
        }
      />
      <div className="page">
        {!seenHowItWorks && (
          <div className="banner ai">
            <Icon name="spark" />
            <span className="grow"><b>New here?</b> Pick a student, a topic and the formats — AI writes the practice, you review it as the student will see it, and send it as homework.</span>
            <button className="btn sm ai" onClick={() => setHow(true)}>See how it works</button>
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
                      {e.status === 'published' && <span className="badge published">Published</span>}
                      {e.status === 'draft' && <span className="badge draft">Draft</span>}
                      {e.status === 'failed' && <span className="badge late">Failed · credits returned</span>}
                      {e.status === 'generating' && <span className="badge ai"><span className="spinner" style={{ width: 10, height: 10 }} /> Generating {Math.round(e.progress ?? 0)}%</span>}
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
                        <a href="#/homework" className="badge sent" style={{ textDecoration: 'none' }}>Sent as homework · {sentTo.length}×</a>
                      ) : e.status === 'published' ? (
                        <span className="badge pending">Not sent yet</span>
                      ) : null}
                    </div>
                  </div>
                  <div className="row" style={{ flexWrap: 'nowrap' }}>
                    {e.status === 'draft' && <button className="btn sm primary" onClick={open}>Review</button>}
                    {e.status === 'published' && <button className="btn sm primary" onClick={() => setSend(e)}><Icon name="send" size={14} /> Send</button>}
                    {(e.status === 'generating' || e.status === 'failed') && <button className="btn sm" onClick={open}>See status</button>}
                    {(e.status === 'draft' || e.status === 'published') && (
                      <button className="btn sm" title="Free — makes an editable copy" onClick={() => { const id = duplicateExercise(e.id); toast({ tone: 'ok', text: 'Copy created as a draft. No credits used.', action: { label: 'Open', to: `/ai/${id}` } }); }}>
                        <Icon name="copy" size={14} /> Duplicate
                      </button>
                    )}
                    <Menu trigger={(t) => <button className="icon-btn" aria-label={`More actions for ${e.title}`} onClick={t}><Icon name="dots" /></button>}>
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
        <Modal title="Delete this exercise?" onClose={() => setDel(null)} footer={<><button className="btn" onClick={() => setDel(null)}>Cancel</button><button className="btn danger primary" onClick={() => { deleteExercise(del.id); setDel(null); toast({ text: 'Exercise deleted.' }); }}>Delete</button></>}>
          <p style={{ margin: 0 }}>“{del.title}” will be removed. Homework already sent with it stays with the students. Credits are not returned.</p>
        </Modal>
      )}
    </>
  );
}
