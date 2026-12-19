import React, { useEffect, useRef, useState } from 'react';
import { go, useApp } from '../store';
import { Avatar as DSAvatar, Badge, Button, IconButton, type BadgeTone } from '../design-system';

/* ---------- icons (simple inline SVGs) ---------- */
const P: Record<string, string> = {
  home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  book: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5',
  spark: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z',
  folder: 'M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z',
  play: 'M7 4l13 8-13 8z',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 7.5M18 14a6 6 0 0 1 4 7',
  clipboard: 'M9 4h6v3H9zM7 5H5v16h14V5h-2M9 12h6M9 16h4',
  chat: 'M4 5h16v11H8l-4 4z',
  target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  check: 'M5 12l5 5 9-10',
  phone: 'M7 2h10v20H7zM11 18h2',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  award: 'M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM8.5 14L7 22l5-3 5 3-1.5-8',
  trophy: 'M8 4h8v5a4 4 0 0 1-8 0zM4 4h4v3a3 3 0 0 1-4 0zM16 4h4v3a3 3 0 0 1-4 0zM12 13v4M8 21h8',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5',
  plus: 'M12 5v14M5 12h14',
  x: 'M6 6l12 12M18 6L6 18',
  chevron: 'M9 6l6 6-6 6',
  back: 'M15 6l-6 6 6 6',
  dots: 'M12 6h.01M12 12h.01M12 18h.01',
  edit: 'M4 20h4L20 8l-4-4L4 16zM14 6l4 4',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  refresh: 'M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  send: 'M3 11l18-8-8 18-2-8z',
  sound: 'M4 9h4l5-4v14l-5-4H4zM17 8a5 5 0 0 1 0 8',
  mic: 'M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3',
  copy: 'M8 8h12v12H8zM4 16V4h12',
  coin: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9 9.5c0-1.4 1.3-2 3-2s3 .7 3 2-1.4 1.8-3 2.3-3 1-3 2.4 1.3 2.3 3 2.3 3-.8 3-2M12 5.5v2M12 16.5v2',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v6M12 7.5h.01',
  alert: 'M12 3l10 18H2zM12 10v5M12 18h.01',
  flag: 'M5 21V4h12l-2 4 2 4H5',
  upload: 'M12 16V4M7 9l5-5 5 5M4 20h16',
  text: 'M4 6h16M4 12h16M4 18h10',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4',
  up: 'M6 15l6-6 6 6',
  down: 'M6 9l6 6 6-6',
};
export function Icon({ name, size = 18, stroke = 1.8, style }: { name: string; size?: number; stroke?: number; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none', ...style }}>
      <path d={P[name] ?? P.info} />
    </svg>
  );
}

export function Avatar({ name, size = 34 }: { name: string; color?: string; size?: number }) {
  return <DSAvatar name={name} size={size <= 24 ? 'tiny' : size <= 32 ? 'small' : 'regular'} />;
}

export const STATUS_TONE: Record<string, BadgeTone> = { ai: 'accent', flexge: 'info', draft: 'neutral', published: 'success', sent: 'info', pending: 'warning', late: 'danger', done: 'success', new: 'info' };

export const LevelBadge = ({ level }: { level: string }) => (
  <Badge tone={level.startsWith('A') ? 'success' : level.startsWith('B') ? 'info' : 'accent'} emphasis="strong" aria-label={`Level ${level}`}>{level}</Badge>
);

export function Link({ to, children, className, style }: { to: string; children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <a href={'#' + to} className={className} style={style}>
      {children}
    </a>
  );
}

/* ---------- overlays ---------- */
export function Drawer({ title, onClose, children, footer, width }: { title: React.ReactNode; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode; width?: number }) {
  useEsc(onClose);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="drawer" role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined} style={width ? { width } : undefined}>
        <div className="drawer-head">
          <h2>{title}</h2>
          <IconButton variant="ghost" size="small" onClick={onClose} label="Close">
            <Icon name="x" />
          </IconButton>
        </div>
        <div className="drawer-body">{children}</div>
        {footer && <div className="drawer-foot">{footer}</div>}
      </aside>
    </div>
  );
}

export function Modal({ title, onClose, children, footer, width }: { title: React.ReactNode; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode; width?: number }) {
  useEsc(onClose);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" style={width ? { width } : undefined}>
        <div className="spread">
          <h2>{title}</h2>
          <IconButton variant="ghost" size="small" onClick={onClose} label="Close">
            <Icon name="x" />
          </IconButton>
        </div>
        {children}
        {footer && <div className="row" style={{ justifyContent: 'flex-end' }}>{footer}</div>}
      </div>
    </div>
  );
}

export function useEsc(fn: () => void) {
  useEffect(() => {
    const on = (e: KeyboardEvent) => e.key === 'Escape' && fn();
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [fn]);
}

export function Menu({ trigger, children, align = 'right' }: { trigger: (open: () => void) => React.ReactNode; children: (close: () => void) => React.ReactNode; align?: 'left' | 'right' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const on = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', on);
    return () => document.removeEventListener('mousedown', on);
  }, [open]);
  return (
    <div ref={ref} style={{ position: 'relative', display: 'inline-block' }}>
      {trigger(() => setOpen((o) => !o))}
      {open && (
        <div className="menu" style={{ top: 'calc(100% + 6px)', [align]: 0 } as any} role="menu">
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

/* ---------- header ---------- */
export function PageHeader({ title, crumbs, actions, sub }: { title: React.ReactNode; crumbs?: { label: string; to?: string }[]; actions?: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <header className="page-header">
      <div className="col" style={{ gap: 2 }}>
        {crumbs && (
          <nav className="crumbs" aria-label="Breadcrumb">
            {crumbs.map((c, i) => (
              <span key={i}>
                {c.to ? <a href={'#' + c.to}>{c.label}</a> : c.label}
                {i < crumbs.length - 1 && ' / '}
              </span>
            ))}
          </nav>
        )}
        <h1>{title}</h1>
        {sub && <div className="muted small">{sub}</div>}
      </div>
      <div className="row">
        {actions}
        <CreditsPill />
      </div>
    </header>
  );
}

export function BuyCredits({ onClose }: { onClose: () => void }) {
  const { buy, toast, balance } = useApp();
  const packs = [{ n: 50, ex: '≈ 25 exercises' }, { n: 200, ex: '≈ 100 exercises' }, { n: 500, ex: '≈ 250 exercises' }];
  const [sel, setSel] = useState(200);
  return (
    <Modal title="Buy AI credits" onClose={onClose} width={560} footer={<><span className="hint grow">Prices and packs <Badge tone="warning">to confirm · P8</Badge></span><Button variant="outline" onClick={onClose}>Cancel</Button><Button variant="primary" onClick={() => { buy(sel); toast({ tone: 'ok', text: `${sel} credits added (simulated). Balance: ${(balance + sel).toLocaleString('en-US')}.` }); onClose(); }}>Buy {sel} credits</Button></>}>
      <div className="muted small">An exercise with 2 formats uses 2 credits. Editing, regenerating single questions and sending are free.</div>
      <div className="grid-3" role="radiogroup" aria-label="Credit pack">
        {packs.map((p) => (
          <button key={p.n} role="radio" aria-checked={sel === p.n} className={'pick' + (sel === p.n ? ' on' : '')} onClick={() => setSel(p.n)} style={{ alignItems: 'center', textAlign: 'center' }}>
            <span style={{ fontSize: 22, fontWeight: 700, color: 'var(--navy)' }}>{p.n}</span>
            <span className="small">credits</span>
            <span className="hint">{p.ex}</span>
          </button>
        ))}
      </div>
    </Modal>
  );
}

export const LOW_BALANCE = 10;

export function CreditsPill() {
  const { balance } = useApp();
  const [how, setHow] = useState(false);
  const [buyOpen, setBuyOpen] = useState(false);
  const low = balance < LOW_BALANCE;
  return (
    <>
      <Menu
        trigger={(t) => (
          <Button variant="outline" startIcon={<Icon name="coin" />} onClick={t} aria-label={`AI credits: ${balance}`} style={low ? { borderColor: 'var(--warn)', color: 'var(--warn)', background: 'var(--warn-soft)' } : undefined}>{balance.toLocaleString('en-US')} credits
          </Button>
        )}
      >
        {(close) => (
          <div style={{ padding: 8, width: 290 }} className="col">
            <div className="strong">AI credits</div>
            <div className="spread"><span className="muted">Balance</span><span className="strong">{balance.toLocaleString('en-US')}</span></div>
            <div className="spread"><span className="muted">Each practice format</span><span>1 credit <Badge tone="warning">to confirm</Badge></span></div>
            <div className="spread"><span className="muted">Regenerating 1 question</span><span>Free</span></div>
            <div className="spread"><span className="muted">If generation fails</span><span>Refunded</span></div>
            <hr style={{ border: 0, borderTop: '1px solid var(--line)', width: '100%' }} />
            {low && <div className="banner warn small">Low balance — enough for {balance} format{balance === 1 ? '' : 's'}.</div>}
            <Button variant="primary" size="small" onClick={() => { close(); setBuyOpen(true); }}>Buy credits</Button>
            <Button variant="outline" size="small" onClick={() => { close(); setHow(true); }}>How AI Exercises work</Button>
          </div>
        )}
      </Menu>
      {how && <HowItWorks onClose={() => setHow(false)} />}
      {buyOpen && <BuyCredits onClose={() => setBuyOpen(false)} />}
    </>
  );
}

export function HowItWorks({ onClose }: { onClose: () => void }) {
  const steps = [
    ['user', 'Choose who it’s for', 'Pick a student or group. We use their level, goal and difficulties to personalise it.'],
    ['text', 'Tell us what to practise', 'Any topic, a grammar point or a text you paste.'],
    ['spark', 'Pick the formats', 'See a preview of each practice type. You pay 1 credit per format.'],
    ['eye', 'Review as the student', 'Edit, regenerate one question or add your own — for free.'],
    ['send', 'Send as homework', 'Set a due date and follow it in Homework.'],
  ];
  return (
    <Modal title="How AI Exercises work" onClose={onClose} width={560} footer={<Button variant="primary" onClick={onClose}>Got it</Button>}>
      <ol className="col" style={{ listStyle: 'none', padding: 0, margin: 0, gap: 12 }}>
        {steps.map(([ic, t, d], i) => (
          <li key={i} className="row" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
            <span style={{ width: 34, height: 34, borderRadius: 8, background: 'var(--ai-soft)', color: 'var(--ai)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
              <Icon name={ic} />
            </span>
            <div>
              <div className="strong">{i + 1}. {t}</div>
              <div className="muted">{d}</div>
            </div>
          </li>
        ))}
      </ol>
    </Modal>
  );
}

/* ---------- toasts ---------- */
export function Toasts() {
  const { toasts, dismiss } = useApp();
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={'toast ' + (t.tone ?? '')}>
          <Icon name={t.tone === 'bad' ? 'alert' : t.tone === 'ok' ? 'check' : 'info'} />
          <span className="grow">{t.text}</span>
          {t.action && (
            <Button variant="outline" size="small" style={{ background: 'var(--ds-surface)' }} onClick={() => { go(t.action!.to); dismiss(t.id); }}>
              {t.action.label}
            </Button>
          )}
          <button className="link-btn" style={{ color: 'var(--ds-surface)' }} aria-label="Dismiss" onClick={() => dismiss(t.id)}>
            <Icon name="x" size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}

/* ---------- date input showing DD/MM/YYYY ---------- */
export function DateField({ value, onChange, id }: { value: string; onChange: (iso: string) => void; id?: string }) {
  return <input id={id} type="date" className="input" value={value} onChange={(e) => onChange(e.target.value)} lang="en-GB" />;
}

export function Stepper({ value, onChange, min = 1, max = 15, label }: { value: number; onChange: (n: number) => void; min?: number; max?: number; label: string }) {
  return (
    <div className="row" style={{ gap: 6, flexWrap: 'nowrap' }}>
      <IconButton variant="ghost" size="small" type="button" style={{ width: 28, height: 28 }} label={`Fewer ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)}>−</IconButton>
      <span style={{ minWidth: 22, textAlign: 'center', fontWeight: 600 }} aria-live="polite">{value}</span>
      <IconButton variant="ghost" size="small" type="button" style={{ width: 28, height: 28 }} label={`More ${label}`} disabled={value>= max} onClick={() => onChange(value + 1)}>+</IconButton>
    </div>
  );
}

export function speak(text: string, lang = 'en-US') {
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.rate = 0.92;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  } catch {}
}
