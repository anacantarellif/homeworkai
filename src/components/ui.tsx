import React, { useEffect, useRef, useState } from 'react';
import { go, useApp } from '../store';
import { Avatar as DSAvatar, Badge, Button, Dialog, IconButton, Popover, Separator, Sheet, Sonner, Switch, type BadgeTone } from '../design-system';

/* ---------- icons (Lucide, the DS icon set) ---------- */
import {
  AlignLeft, Award, BarChart3, Bell, BookOpen, CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp,
  ClipboardList, BellRing, Coins, ExternalLink, FileText, Link2, Paperclip, Settings, Copy, EllipsisVertical, Eye, Flag, FolderOpen, House, Info, MessageSquare, Mic, Pencil, Play,
  Plus, RefreshCw, Search, Send, Smartphone, Sparkles, Target, Trash2, TriangleAlert, Trophy, Upload, User, Users,
  Volume2, X, type LucideIcon,
} from 'lucide-react';

const ICONS: Record<string, LucideIcon> = {
  home: House, calendar: CalendarDays, book: BookOpen, spark: Sparkles, folder: FolderOpen, play: Play, user: User,
  users: Users, clipboard: ClipboardList, chat: MessageSquare, target: Target, check: Check, phone: Smartphone,
  chart: BarChart3, award: Award, trophy: Trophy, search: Search, plus: Plus, x: X, chevron: ChevronRight,
  back: ChevronLeft, dots: EllipsisVertical, edit: Pencil, trash: Trash2, refresh: RefreshCw, eye: Eye, send: Send,
  sound: Volume2, mic: Mic, copy: Copy, coin: Coins, info: Info, alert: TriangleAlert, flag: Flag, upload: Upload,
  text: AlignLeft, bell: Bell, bellRing: BellRing, clip: Paperclip, file: FileText, link: Link2, external: ExternalLink, settings: Settings, up: ChevronUp, down: ChevronDown,
};

export function Icon({ name, size = 18, stroke = 2, style }: { name: string; size?: number; stroke?: number; style?: React.CSSProperties }) {
  const C = ICONS[name] ?? Info;
  return <C size={size} strokeWidth={stroke} aria-hidden="true" style={{ flex: 'none', ...style }} />;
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

/* ---------- overlays (DS Sheet and Dialog, controlled) ---------- */
export function Drawer({ title, onClose, children, footer }: { title: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode; width?: number }) {
  return <Sheet open onOpenChange={(o) => !o && onClose()} title={title} footer={footer}>{children}</Sheet>;
}

export function Modal({ title, onClose, children, footer, width }: { title: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode; width?: number }) {
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} trigger={<span hidden />} title={title} size={width && width > 520 ? 'wide' : 'regular'} footer={footer}>
      <div className="col" style={{ gap: 'var(--ds-space-3)' }}>{children}</div>
    </Dialog>
  );
}

export function useEsc(fn: () => void) {
  useEffect(() => {
    const on = (e: KeyboardEvent) => e.key === 'Escape' && fn();
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [fn]);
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
        <NotificationsBell />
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
      <div className="muted small">Each teaching goal has its own cost (Grammar 2, Reading 2, Writing 2, Pronunciation 3, Listening 4, Vocabulary 4). Editing, regenerating single questions and sending are free.</div>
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
  const { balance, firstFree } = useApp();
  const [how, setHow] = useState(false);
  const [buyOpen, setBuyOpen] = useState(false);
  const [pillOpen, setPillOpen] = useState(false);
  const low = balance < LOW_BALANCE;
  return (
    <>
      <Popover
        label="AI credits"
        align="end"
        open={pillOpen}
        onOpenChange={setPillOpen}
        trigger={
          <Button variant={low ? 'secondary' : 'outline'} startIcon={<Icon name="coin" />} aria-label={`AI credits: ${balance}`}>
            {balance.toLocaleString('en-US')} credits
          </Button>
        }
      >
        <div className="col">
          <div className="strong">AI credits</div>
          <div className="spread"><span className="muted">Balance</span><span className="strong">{balance.toLocaleString('en-US')}</span></div>
          {firstFree && <div className="banner ai small"><Icon name="spark" size={14} /> Your first practice is free.</div>}
          <div className="spread"><span className="muted">Each teaching goal</span><span>2–4 credits</span></div>
          <div className="spread"><span className="muted">Regenerating 1 question</span><span>Free</span></div>
          <div className="spread"><span className="muted">If generation fails</span><span>Refunded</span></div>
          <Separator />
          {low && <Badge tone="warning">Low balance — enough for {balance} format{balance === 1 ? '' : 's'}</Badge>}
          <Button variant="primary" size="small" onClick={() => { setPillOpen(false); setBuyOpen(true); }}>Buy credits</Button>
          <Button variant="outline" size="small" onClick={() => { setPillOpen(false); setHow(true); }}>How AI Exercises work</Button>
        </div>
      </Popover>
      {how && <HowItWorks onClose={() => setHow(false)} />}
      {buyOpen && <BuyCredits onClose={() => setBuyOpen(false)} />}
    </>
  );
}

export function HowItWorks({ onClose }: { onClose: () => void }) {
  const steps = [
    ['user', 'Choose who it’s for', 'Pick a student or group. We use their level, goal and difficulties to personalise it.'],
    ['text', 'Tell us what to practise', 'Any topic, a grammar point or a text you paste.'],
    ['spark', 'Pick the teaching goals', 'Grammar, reading, listening, pronunciation, writing or vocabulary. Each goal costs 2–4 credits; you see the formats before generating.'],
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
  return <Sonner />;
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


/* ---------- teacher notifications ---------- */
const ago = (t: number) => {
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return 'Just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? 'Yesterday' : `${d} days ago`;
};
const NOTE_LOOK: Record<string, { icon: string; bg: string; fg: string }> = {
  done: { icon: 'check', bg: 'var(--ds-status-teal-soft)', fg: 'var(--ds-status-teal)' },
  late: { icon: 'alert', bg: 'var(--ds-status-amber-soft)', fg: 'var(--ds-status-amber)' },
  reminder: { icon: 'bellRing', bg: 'var(--ds-primary-soft)', fg: 'var(--ds-primary)' },
  sent: { icon: 'send', bg: 'var(--ds-primary-soft)', fg: 'var(--ds-primary)' },
};

export function NotificationsBell() {
  const { notifications, markNotesRead, notifyPrefs, setNotifyPrefs } = useApp();
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState(false);
  const list = notifications ?? [];
  const unread = list.filter((n) => !n.read).length;
  return (
    <Popover
      label="Notifications"
      align="end"
      open={open}
      onOpenChange={(v) => { setOpen(v); if (!v) setSettings(false); }}
      trigger={
        <span className="bell-wrap">
          <IconButton variant="outline" label={unread ? `Notifications, ${unread} unread` : 'Notifications'} icon={<Icon name="bell" />} />
          {unread > 0 && <span className="bell-count" aria-hidden="true">{unread}</span>}
        </span>
      }
    >
      <div className="notes">
        <div className="notes-head">
          <span className="strong">{settings ? 'Notify me when…' : 'Notifications'}</span>
          <span className="row" style={{ gap: 4 }}>
            {!settings && unread > 0 && <Button variant="ghost" size="small" onClick={() => markNotesRead()}>Mark all as read</Button>}
            <IconButton variant="ghost" size="small" label={settings ? 'Back to notifications' : 'Notification settings'} icon={<Icon name={settings ? 'back' : 'settings'} />} onClick={() => setSettings((v) => !v)} />
          </span>
        </div>
        {settings ? (
          <div className="col" style={{ gap: 12, padding: '4px 4px 8px' }}>
            {([
              ['done', 'A student finishes homework', 'With their score and a link to the mistakes.'],
              ['late', 'A student misses the due date', 'So you can send a reminder or extend it.'],
              ['digest', 'Daily email summary', 'One email at 8am with yesterday’s activity.'],
            ] as const).map(([k, t, d]) => (
              <label key={k} className="row" style={{ cursor: 'pointer', flexWrap: 'nowrap', alignItems: 'flex-start' }}>
                <span className="col grow" style={{ gap: 0 }}><span>{t}</span><span className="hint">{d}</span></span>
                <Switch checked={notifyPrefs[k]} onChange={(e) => setNotifyPrefs({ [k]: e.target.checked })} />
              </label>
            ))}
          </div>
        ) : list.length === 0 ? (
          <div className="muted small" style={{ padding: 16, textAlign: 'center' }}>Nothing new. You’ll see here when students finish or miss homework.</div>
        ) : (
          <div className="col" style={{ gap: 0, maxHeight: 380, overflow: 'auto' }}>
            {list.map((n) => {
              const look = NOTE_LOOK[n.kind];
              return (
                <button key={n.id} className={'note' + (n.read ? '' : ' unread')} onClick={() => { markNotesRead(n.id); setOpen(false); if (n.to) go(n.to); }}>
                  <span className="note-ic" style={{ background: look.bg, color: look.fg }}><Icon name={look.icon} size={14} /></span>
                  <span className="col grow" style={{ gap: 2 }}>
                    <span className="note-text small">{n.text}</span>
                    <span className="hint">{ago(n.at)}</span>
                  </span>
                  {!n.read && <span className="note-dot" aria-label="Unread" />}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </Popover>
  );
}

/** Bottom bar shown while items are selected, to send them together. */
export function SelectBar({ count, onClear, onSend, label = 'Send together' }: { count: number; onClear: () => void; onSend: () => void; label?: string }) {
  if (!count) return null;
  return (
    <div className="select-bar" role="region" aria-label="Selection">
      <span className="grow">{count} selected</span>
      <Button variant="ghost" size="small" style={{ color: '#fff' }} onClick={onClear}>Clear</Button>
      <Button variant="outline" size="small" startIcon={<Icon name="send" size={14} />} onClick={onSend}>{label}</Button>
    </div>
  );
}

/** Row inside the page (not in the header) with the page's own actions — same place as in the Flexge dashboard. */
export function PageToolbar({ left, children }: { left?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="page-toolbar">
      <div className="row grow" style={{ gap: 8, minWidth: 0 }}>{left}</div>
      <div className="row" style={{ gap: 8 }}>{children}</div>
    </div>
  );
}

/** Free monthly allowance that comes with the plan (Skills Test today). Simulated. */
export const MONTHLY_FREE = 115;
export const RESETS_ON = 'Dec 24, 2026';

/**
 * AI credits card, same shape as the Skills Test credits card.
 * Hypothesis (HV8, to validate): Skills Test AI credits and AI Exercises credits are one balance.
 * Monthly credits are used first, then purchased ones.
 */
export function CreditsCard() {
  const { balance, firstFree } = useApp();
  const [buyOpen, setBuyOpen] = useState(false);
  const [how, setHow] = useState(false);
  const monthly = Math.min(balance, MONTHLY_FREE);
  const purchased = Math.max(0, balance - MONTHLY_FREE);
  const low = balance < LOW_BALANCE;
  return (
    <section className="credits-card" aria-label="AI credits">
      <div className="credits-card__head">
        <span className="strong">AI credits</span>
        <span className="muted small">One balance for AI Exercises and Skills Test</span>
        <Badge tone="warning">to validate · HV8</Badge>
      </div>
      <div className="credits-card__cols">
        <div className="credits-card__col">
          <span className="small muted">Free monthly credits</span>
          <div className="spread"><span className="strong">{monthly} / {MONTHLY_FREE}</span><span className="small muted">Resets on {RESETS_ON}</span></div>
          <div className="credits-bar"><span style={{ width: `${(monthly / MONTHLY_FREE) * 100}%` }} /></div>
        </div>
        <div className="credits-card__col">
          <span className="small muted">Purchased credits</span>
          <div className="spread"><span className="strong">{purchased}</span><span className="small muted">Used after the monthly ones</span></div>
          <div className="credits-bar purchased"><span style={{ width: purchased ? '100%' : '0%' }} /></div>
        </div>
        <div className="credits-card__actions">
          <Popover
            label="How credits work"
            align="end"
            trigger={<Button variant="ghost" size="small" endIcon={<Icon name="down" />}>View details</Button>}
          >
            <div className="col" style={{ gap: 8, maxWidth: 300 }}>
              <div className="strong">How credits work</div>
              <div className="spread small"><span className="muted">AI Exercise · each teaching goal</span><span>2–4 credits</span></div>
              <div className="spread small"><span className="muted">Skills Test · each test session</span><span>As today</span></div>
              <div className="spread small"><span className="muted">Regenerating 1 question</span><span>Free</span></div>
              <div className="spread small"><span className="muted">If generation fails</span><span>Refunded</span></div>
              {firstFree && <div className="banner ai small"><Icon name="spark" size={14} /> Your first practice is free.</div>}
              <Separator />
              <span className="hint">Today these are two separate balances. Sharing them is a hypothesis still to be checked with product and tech (HV8).</span>
              <Button variant="outline" size="small" onClick={() => setHow(true)}>How AI Exercises work</Button>
            </div>
          </Popover>
          <Button variant={low ? 'primary' : 'outline'} size="small" startIcon={<Icon name="coin" size={14} />} onClick={() => setBuyOpen(true)}>Buy credits</Button>
        </div>
      </div>
      {low && <div className="banner warn small" style={{ marginTop: 12 }}><Icon name="alert" size={16} /> Low balance — enough for {balance} format{balance === 1 ? '' : 's'}.</div>}
      {how && <HowItWorks onClose={() => setHow(false)} />}
      {buyOpen && <BuyCredits onClose={() => setBuyOpen(false)} />}
    </section>
  );
}
