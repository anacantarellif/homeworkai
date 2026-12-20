import { useState } from 'react';
import { LibraryItem, Level, matchLibrary } from '../data';
import { alreadySent, go, sentAgo, studentStatus, useApp } from '../store';
import { Icon, LevelBadge } from './ui';
import SendDrawer from './SendDrawer';
import { Badge, Button } from '../design-system';

/**
 * An insight's next step: first what already exists in the Flexge library
 * (free, ready, reviewed), then "Create with AI" for what the library doesn't cover.
 */
export default function LibrarySuggest({
  need, studentId, aiLink, aiLabel = 'Create with AI', origin = 'insight', compact,
}: {
  need: { grammar?: string; topic?: string; label?: string; level?: Level };
  studentId?: string;
  aiLink: string;
  aiLabel?: string;
  origin?: string;
  compact?: boolean;
}) {
  const matches = matchLibrary(need, compact ? 1 : 2);
  const [send, setSend] = useState<LibraryItem | null>(null);
  const { homeworks } = useApp();
  return (
    <div className="lib-suggest">
      {matches.length > 0 ? (
        <>
          <div className="lib-suggest-head"><Icon name="book" size={14} /> Ready in the Flexge library</div>
          {matches.map(({ item, reason }) => (
            <div key={item.id} className="lib-item">
              <div className="col grow" style={{ gap: 2, minWidth: 0 }}>
                <span className="strong small">{item.title}</span>
                <span className="row" style={{ gap: 6 }}>
                  <LevelBadge level={item.level} />
                  <span className="hint">{item.skill} · {item.minutes} min · {reason}</span>
                  {(() => {
                    const prev = studentId ? alreadySent(homeworks, 'flexge', item.id, studentId) : undefined;
                    if (!prev) return null;
                    const st = studentStatus(prev, studentId!);
                    return <Badge tone={st === 'done' ? 'success' : 'warning'} startIcon={<Icon name="check" />}>Sent {sentAgo(prev.sentDaysAgo)} · {st === 'done' ? 'done' : st === 'late' ? 'overdue' : 'pending'}</Badge>;
                  })()}
                </span>
              </div>
              <Button variant="outline" size="small" startIcon={<Icon name="send" />} onClick={() => setSend(item)}>Send</Button>
            </div>
          ))}
          <div className="row lib-suggest-foot">
            <span className="hint grow">Need something more personalised?</span>
            <Button variant="ghost" size="small" onClick={() => go(`/library?${studentId ? 'student=' + studentId + '&' : ''}q=${encodeURIComponent(need.grammar ?? need.topic ?? '')}`)}>See more in library</Button>
            <Button variant="accent" size="small" startIcon={<Icon name="spark" />} onClick={() => go(aiLink)}>{aiLabel}</Button>
          </div>
        </>
      ) : (
        <div className="row lib-suggest-foot" style={{ borderTop: 0, paddingTop: 0 }}>
          <span className="hint grow"><Badge tone="neutral">Library</Badge> Nothing ready covers this yet — create it with AI.</span>
          <Button variant="accent" size="small" startIcon={<Icon name="spark" />} onClick={() => go(aiLink)}>{aiLabel}</Button>
        </div>
      )}
      {send && (
        <SendDrawer
          kind="flexge" refId={send.id} title={send.title}
          presetStudents={studentId ? [studentId] : []}
          origin={origin}
          onClose={() => setSend(null)}
          onSent={(id) => go(`/homework?sent=${id}`)}
        />
      )}
    </div>
  );
}
