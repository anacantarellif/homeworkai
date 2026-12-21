import { useEffect, useRef, useState } from 'react';
import type { Message } from '../data';
import { go, useApp } from '../store';
import { Avatar, Icon, PageHeader } from '../components/ui';
import { Badge, Button, IconButton, SearchInput, Textarea } from '../design-system';

const when = (at: number) => {
  const d = new Date(at);
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  return sameDay ? d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
};
const mmss = (n: number) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;

/**
 * Teacher ↔ student conversations. Corrections of "your own material" homework land here too,
 * as a message linked to the homework — the correction itself lives in the homework.
 */
export default function Messages() {
  const { route, students, student, messages, homeworks, sendMessage, markThreadRead, toast } = useApp();
  const [q, setQ] = useState('');
  const [text, setText] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const all = messages ?? [];

  const withThread = Array.from(new Set(all.map((m) => m.studentId)));
  const last = (sid: string) => all.filter((m) => m.studentId === sid).sort((a, b) => b.at - a.at)[0];
  const list = [...withThread.sort((a, b) => last(b).at - last(a).at), ...students.map((s) => s.id).filter((id) => !withThread.includes(id))]
    .filter((id) => !q.trim() || student(id)!.name.toLowerCase().includes(q.trim().toLowerCase()));
  const sid = route.path[1] ?? withThread.sort((a, b) => last(b).at - last(a).at)[0];
  const s = student(sid);
  const thread = all.filter((m) => m.studentId === sid).sort((a, b) => a.at - b.at);

  useEffect(() => { if (sid && thread.some((m) => !m.read)) markThreadRead(sid); }, [sid, thread.length]);
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }); }, [sid, thread.length]);

  const send = () => {
    if (!text.trim() || !sid) return;
    sendMessage(sid, text.trim());
    setText('');
  };

  return (
    <>
      <PageHeader title="Messages" sub="Talk to your students. Homework corrections show up here too." />
      <div className="page">
        <div className="msg-grid">
          <aside className="msg-list" aria-label="Conversations">
            <SearchInput aria-label="Search students" placeholder="Search a student" value={q} onChange={(e) => setQ(e.target.value)} />
            <ul>
              {list.map((id) => {
                const st = student(id)!;
                const l = last(id);
                const unread = all.filter((m) => m.studentId === id && m.from === 'student' && !m.read).length;
                return (
                  <li key={id}>
                    <a href={`#/messages/${id}`} aria-current={id === sid ? 'page' : undefined}>
                      <Avatar name={st.name} color={st.color} size={32} />
                      <span className="col grow" style={{ gap: 2, minWidth: 0 }}>
                        <span className="spread"><span className="strong">{st.name}</span>{l && <span className="hint">{when(l.at)}</span>}</span>
                        <span className="small muted msg-preview">{l ? (l.auto ? 'Homework corrected' : l.text || (l.audioSeconds ? 'Audio' : '')) : 'No messages yet'}</span>
                      </span>
                      {unread > 0 && <Badge tone="accent" emphasis="strong">{unread}</Badge>}
                    </a>
                  </li>
                );
              })}
            </ul>
          </aside>

          <section className="msg-thread" aria-label={s ? `Conversation with ${s.name}` : 'Conversation'}>
            {s ? (
              <>
                <header className="msg-thread__head">
                  <Avatar name={s.name} color={s.color} size={32} />
                  <span className="strong grow">{s.name}</span>
                  <Button variant="outline" size="small" onClick={() => go(`/students/${s.id}/homework`)}>Homework</Button>
                </header>
                <div className="msg-thread__body">
                  {!thread.length && <div className="muted small" style={{ textAlign: 'center', padding: 24 }}>No messages with {s.name.split(' ')[0]} yet.</div>}
                  {thread.map((m) => <Bubble key={m.id} m={m} hwTitle={homeworks.find((h) => h.id === m.hwId)?.title} first={s.name.split(' ')[0]} onPlay={() => toast({ text: 'Audio playback is simulated in the prototype.' })} />)}
                  <div ref={endRef} />
                </div>
                <div className="msg-thread__compose">
                  <label className="sr-only" htmlFor="msg-text">Message to {s.name}</label>
                  <Textarea id="msg-text" style={{ minHeight: 44 }} placeholder={`Message ${s.name.split(' ')[0]}`} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }} />
                  <IconButton variant="ghost" label="Record audio (simulated)" icon={<Icon name="mic" />} onClick={() => toast({ text: 'Audio messages are simulated in the prototype.' })} />
                  <Button variant="primary" startIcon={<Icon name="send" size={14} />} disabled={!text.trim()} onClick={send}>Send</Button>
                </div>
              </>
            ) : (
              <div className="muted" style={{ padding: 24 }}>Pick a student to start a conversation.</div>
            )}
          </section>
        </div>
      </div>
    </>
  );
}

function Bubble({ m, hwTitle, first, onPlay }: { m: Message; hwTitle?: string; first: string; onPlay: () => void }) {
  const mine = m.from === 'teacher';
  return (
    <div className={'msg-row' + (mine ? ' mine' : '')}>
      <div className={'msg-bubble' + (m.auto ? ' auto' : '')}>
        {m.auto && hwTitle && (
          <a className="msg-hw" href={`#/homework?open=${m.hwId}`}>
            <Icon name="check" size={14} /> <span>Correction for <b>{hwTitle}</b></span>
          </a>
        )}
        {!m.auto && hwTitle && <a className="msg-hw small" href={`#/homework?open=${m.hwId}`}><Icon name="clip" size={14} /> About <b>{hwTitle}</b></a>}
        {m.audioSeconds ? <button className="msg-audio" onClick={onPlay}><Icon name="play" size={14} /> Audio · {mmss(m.audioSeconds)}</button> : null}
        {m.text && <p>{m.text}</p>}
        {m.auto && <span className="hint">{first} also sees this under the homework.</span>}
        <span className="msg-time">{when(m.at)}</span>
      </div>
    </div>
  );
}
