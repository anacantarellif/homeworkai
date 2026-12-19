import React, { useEffect, useRef, useState } from 'react';
import { go, useApp } from '../store';
import { Avatar as DSAvatar, Badge, Button, Dialog, IconButton, Popover, Separator, Sheet, Sonner, type BadgeTone } from '../design-system';

/* ---------- icons (Lucide, the DS icon set) ---------- */
import {
  AlignLeft, Award, BarChart3, Bell, BookOpen, CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp,
  ClipboardList, Coins, Copy, EllipsisVertical, Eye, Flag, FolderOpen, House, Info, MessageSquare, Mic, Pencil, Play,
  Plus, RefreshCw, Search, Send, Smartphone, Sparkles, Target, Trash2, TriangleAlert, Trophy, Upload, User, Users,
  Volume2, X, type LucideIcon,
} from 'lucide-react';

const ICONS: Record<string, LucideIcon> = {
  home: House, calendar: CalendarDays, book: BookOpen, spark: Sparkles, folder: FolderOpen, play: Play, user: User,
  users: Users, clipboard: ClipboardList, chat: MessageSquare, target: Target, check: Check, phone: Smartphone,
  chart: BarChart3, award: Award, trophy: Trophy, search: Search, plus: Plus, x: X, chevron: ChevronRight,
  back: ChevronLeft, dots: EllipsisVertical, edit: Pencil, trash: Trash2, refresh: RefreshCw, eye: Eye, send: Send,
  sound: Volume2, mic: Mic, copy: Copy, coin: Coins, info: Info, alert: TriangleAlert, flag: Flag, upload: Upload,
  text: AlignLeft, bell: Bell, up: ChevronUp, down: ChevronDown,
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
          <div className="spread"><span className="muted">Each practice format</span><span>1 credit <Badge tone="warning">to confirm</Badge></span></div>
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
