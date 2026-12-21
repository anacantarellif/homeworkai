import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  CREDIT_PER_FORMAT,
  Exercise,
  Message,
  GROUPS,
  Group,
  Homework,
  INITIAL_BALANCE,
  STUDENTS,
  Student,
  ResponseType,
  Submission,
} from './data';
import { generate } from './generator';
import { toast as dsToast } from './design-system';

/* ---------------- dates ---------------- */
export const today = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};
export const addDays = (n: number) => {
  const d = today();
  d.setDate(d.getDate() + n);
  return d;
};
export const fmt = (d: Date) =>
  `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
export const fmtOffset = (n: number) => fmt(addDays(n));
export const toIso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const offsetFromIso = (iso: string) => {
  const [y, m, dd] = iso.split('-').map(Number);
  const d = new Date(y, m - 1, dd);
  return Math.round((d.getTime() - today().getTime()) / 86400000);
};

/* ---------------- routing (hash) ---------------- */
export type Route = { path: string[]; query: Record<string, string> };
const parseHash = (): Route => {
  const raw = window.location.hash.replace(/^#\/?/, '');
  const [p, q = ''] = raw.split('?');
  const query: Record<string, string> = {};
  new URLSearchParams(q).forEach((v, k) => (query[k] = v));
  const path = p.split('/').filter(Boolean);
  return { path: path.length ? path : ['homework'], query };
};
export const go = (to: string) => {
  window.location.hash = to.startsWith('#') ? to : '#' + to;
};

/* ---------------- state ---------------- */
type Toast = { id: number; text: string; tone?: 'ok' | 'bad'; action?: { label: string; to: string } };

type State = {
  exercises: Exercise[];
  homeworks: Homework[];
  balance: number;
  failNext: boolean;
  seenHowItWorks: boolean;
  events: { t: 'started' | 'generated' | 'sent'; from: string; at: number }[];
  notifications: Note[];
  notifyPrefs: NotifyPrefs;
  /** New-teacher scenario (HN2 · HV7): the first generation costs nothing. */
  firstFree: boolean;
  messages: Message[];
  seedVersion?: number;
};

export type Note = { id: string; kind: 'done' | 'late' | 'reminder' | 'sent'; text: string; at: number; read: boolean; to?: string };
export type NotifyPrefs = { done: boolean; late: boolean; digest: boolean };
const HOUR = 3600000;

const seed = (): State => {
  const e1: Exercise = {
    id: 'e1', title: 'Ordering food at a restaurant', status: 'published', createdDaysAgo: 6,
    forStudentId: 's2', level: 'B1', topic: 'Food and restaurants', grammar: [], vocab: ['menu', 'starter', 'bill', 'tip'],
    goal: 'Practise', formats: ['gap', 'tf'], counts: { gap: 4, tf: 4 }, voice: 'us-f', ageGroup: 'Adults',
    questions: generate(['gap', 'tf'], { gap: 4, tf: 4 }, 'food'), cost: 6, teachingGoals: ['vocabulary', 'reading'], source: 'topic', personalized: true,
  };
  const e2: Exercise = {
    id: 'e2', title: 'Daily routine — present simple', status: 'published', createdDaysAgo: 9,
    forStudentId: 's5', level: 'A2', topic: 'Daily routine', grammar: ['Present simple'], vocab: ['commute', 'usually'],
    goal: 'Practise', formats: ['unscramble', 'gapwrite'], counts: { unscramble: 5, gapwrite: 3 }, voice: 'gb-f', ageGroup: 'Adults',
    questions: generate(['unscramble', 'gapwrite'], { unscramble: 5, gapwrite: 3 }, 'routine'), cost: 6, teachingGoals: ['grammar', 'listening'], source: 'topic',
  };
  const e3: Exercise = {
    id: 'e3', title: 'Job interview — past simple', status: 'draft', createdDaysAgo: 1,
    forStudentId: 's1', level: 'A2', topic: 'Job interview', grammar: ['Past simple (irregular verbs)'], vocab: ['interview', 'salary', 'skill'],
    goal: 'Practise', formats: ['unscramble', 'gap'], counts: { unscramble: 5, gap: 3 }, voice: 'br-m', ageGroup: 'Adults',
    questions: generate(['unscramble', 'gap'], { unscramble: 5, gap: 3 }, 'job'), cost: 2, teachingGoals: ['grammar'], source: 'topic', personalized: true,
  };
  const homeworks: Homework[] = [
    { id: 'h1', kind: 'ai', refId: 'e1', title: e1.title, studentIds: ['s2'], sentDaysAgo: 5, dueInDays: 2, doneBy: [], scores: {}, countsForGoal: true, notify: { now: true, reminder: true } },
    { id: 'h6', kind: 'own', refId: '', title: 'Read and record: my last trip', studentIds: ['s1'], sentDaysAgo: 2, dueInDays: 3, doneBy: [], scores: {}, countsForGoal: false, notify: { now: true, reminder: true }, responseType: 'audio',
      message: 'Read the article, then send me a 1-minute audio telling me about your last trip. Use at least 3 verbs in the past simple.',
      attachments: [
        { id: 'a1', kind: 'file', name: 'travel-article-A2.pdf', size: 412000 },
        { id: 'a2', kind: 'link', name: 'BBC Learning English — Past simple', url: 'https://www.bbc.co.uk/learningenglish' },
      ] },
    { id: 'h7', kind: 'own', refId: '', title: 'Write about your weekend', studentIds: ['s2', 's4'], sentDaysAgo: 4, dueInDays: 1, doneBy: ['s4'], scores: {}, countsForGoal: false, notify: { now: true, reminder: true }, responseType: 'text',
      message: 'Write 5–6 sentences about what you did last weekend. Use the past simple and at least two time expressions (on Saturday, later, after that).',
      attachments: [{ id: 'a3', kind: 'file', name: 'weekend-model-text.pdf', size: 188000 }],
      submissions: { s4: { kind: 'text', daysAgo: 1, text: 'On Saturday I have gone to the beach with my sister. After that we eated fish in a small restaurant. Later I watched a film at home. On Sunday I visited my grandparents and we played cards. It was a relaxing weekend.' } } },
    { id: 'h2', kind: 'ai', refId: 'e2', title: e2.title, studentIds: ['s5'], sentDaysAgo: 8, dueInDays: -1, doneBy: [], scores: {} },
    { id: 'h3', kind: 'flexge', refId: 'l3', title: 'Talking about past holidays', studentIds: ['s1'], sentDaysAgo: 6, dueInDays: -2, doneBy: ['s1'], scores: { s1: 80 }, countsForGoal: true },
    { id: 'h4', kind: 'flexge', refId: 'l5', title: 'Present perfect — life experiences', studentIds: ['s2', 's4'], groupId: 'g1', sentDaysAgo: 3, dueInDays: 4, doneBy: ['s4'], scores: { s4: 90 } },
    { id: 'h5', kind: 'flexge', refId: 'l2', title: 'Daily routine — present simple', studentIds: ['s3'], sentDaysAgo: 10, dueInDays: -3, doneBy: ['s3'], scores: { s3: 70 } },
  ];
  const now = Date.now();
  const notifications: Note[] = [
    { id: 'n1', kind: 'done', text: 'Júlia finished “Present perfect — life experiences” · 90%', at: now - 3 * HOUR, read: false, to: '/homework?open=h4' },
    { id: 'n2', kind: 'late', text: 'Rafael missed the due date of “Daily routine — present simple”', at: now - 20 * HOUR, read: false, to: '/homework?open=h2' },
    { id: 'n3', kind: 'reminder', text: 'Automatic reminder sent to Mariana for “Ordering food at a restaurant”', at: now - 26 * HOUR, read: true, to: '/homework?open=h1' },
  ];
  return { exercises: [e3, e2, e1], homeworks, balance: INITIAL_BALANCE, failNext: false, seenHowItWorks: false, events: [], notifications, notifyPrefs: { done: true, late: true, digest: false }, firstFree: false, messages: seedMessages(), seedVersion: SEED_VERSION };
};

const KEY = 'homework-ai-prototype-v1';
/** Bump when new example data is added to seed(). */
const SEED_VERSION = 9;
const seedMessages = (): Message[] => {
  const now = Date.now();
  return [
    { id: 'm1', studentId: 's4', from: 'teacher', text: 'Hi! I sent you a short writing task for the weekend.', at: now - 4 * 24 * HOUR, read: true },
    { id: 'm2', studentId: 's4', from: 'student', text: 'Done! I wrote about my trip to the beach.', at: now - 1 * 24 * HOUR, hwId: 'h7', read: false },
  ];
};

const load = (): State => {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const fresh = seed();
      const saved = JSON.parse(raw);
      const st: State = { ...fresh, ...saved };
      // Example data added in later versions (e.g. Júlia's “Write about your weekend”) must exist even in a browser
      // that opened the prototype before: deck links point straight to them. The teacher's own changes stay as they are;
      // an example deleted on purpose comes back only after a new prototype version.
      if (saved.seedVersion !== SEED_VERSION) {
        const add = <T extends { id: string }>(mine: T[] = [], base: T[]) => [...mine, ...base.filter((b) => !mine.some((m) => m.id === b.id))];
        st.exercises = add(st.exercises, fresh.exercises);
        st.homeworks = add(st.homeworks, fresh.homeworks);
        st.messages = add(st.messages, fresh.messages);
        st.seedVersion = SEED_VERSION;
      }
      // Your own material never counts for the goal / ranking points.
      st.homeworks = st.homeworks.map((h) => (h.kind === 'own' ? { ...h, countsForGoal: false } : h));
      return st;
    }
  } catch {}
  return seed();
};

export type HwStatus = 'pending' | 'late' | 'done';
/** Most recent homework with the same content already given to a student (or group). */
export const alreadySent = (homeworks: Homework[], kind: Homework['kind'], refId: string, sid?: string, gid?: string) =>
  homeworks
    .filter((h) => h.kind === kind && h.refId === refId && ((sid && h.studentIds.includes(sid)) || (gid && h.groupId === gid)))
    .sort((a, b) => a.sentDaysAgo - b.sentDaysAgo)[0];
export const sentAgo = (d: number) => (d === 0 ? 'today' : d === 1 ? 'yesterday' : `${d} days ago`);

export const studentStatus = (h: Homework, sid: string): HwStatus =>
  h.doneBy.includes(sid) ? 'done' : h.dueInDays < 0 ? 'late' : 'pending';
export const hwStatus = (h: Homework): HwStatus => {
  const st = h.studentIds.map((s) => studentStatus(h, s));
  if (st.every((s) => s === 'done')) return 'done';
  if (st.includes('late')) return 'late';
  return 'pending';
};

type Ctx = State & {
  route: Route;
  students: Student[];
  groups: Group[];
  student: (id?: string) => Student | undefined;
  group: (id?: string) => Group | undefined;
  exercise: (id?: string) => Exercise | undefined;
  toasts: Toast[];
  toast: (t: Omit<Toast, 'id'>) => void;
  dismiss: (id: number) => void;
  startGeneration: (e: Omit<Exercise, 'id' | 'status' | 'questions' | 'progress' | 'createdDaysAgo'>) => string;
  retryGeneration: (id: string) => void;
  updateExercise: (id: string, patch: Partial<Exercise> | ((e: Exercise) => Partial<Exercise>)) => void;
  deleteExercise: (id: string) => void;
  duplicateExercise: (id: string) => string;
  sendHomework: (h: Omit<Homework, 'id' | 'sentDaysAgo' | 'doneBy' | 'scores'>) => string;
  updateHomework: (id: string, patch: Partial<Homework>) => void;
  deleteHomework: (id: string) => void;
  setFailNext: (v: boolean) => void;
  spend: (n: number) => void;
  track: (t: 'started' | 'generated' | 'sent', from: string) => void;
  buy: (n: number) => void;
  setSeenHowItWorks: () => void;
  reset: () => void;
  markNotesRead: (id?: string) => void;
  setNotifyPrefs: (p: Partial<NotifyPrefs>) => void;
  simulateDone: () => void;
  simulateNewTeacher: () => void;
  reviewSubmission: (hwId: string, sid: string, feedback: string, audioSeconds?: number) => void;
  sendMessage: (sid: string, text: string) => void;
  markThreadRead: (sid: string) => void;
};

const C = createContext<Ctx>(null as any);
export const useApp = () => useContext(C);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>(load);
  const [route, setRoute] = useState<Route>(parseHash);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const tid = useRef(1);

  useEffect(() => {
    const on = () => {
      setRoute(parseHash());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {}
  }, [state]);

  // Notifications go through the DS Sonner toaster.
  const toast = (t: Omit<Toast, 'id'>) => {
    dsToast(t.text, {
      duration: t.tone === 'bad' ? 15000 : 8000,
      action: t.action ? { label: t.action.label, onClick: () => go(t.action!.to) } : undefined,
    });
  };

  // generation ticker
  const routeRef = useRef(route);
  routeRef.current = route;
  const generating = state.exercises.some((e) => e.status === 'generating');
  useEffect(() => {
    if (!generating) return;
    const iv = setInterval(() => {
      setState((s) => {
        let changed = false;
        const done: Exercise[] = [];
        const exercises = s.exercises.map((e) => {
          if (e.status !== 'generating') return e;
          changed = true;
          const p = Math.min(100, (e.progress ?? 0) + 4 + Math.random() * 6);
          if (p >= 100) {
            if (s.failNext) {
              const f = { ...e, status: 'failed' as const, progress: 100 };
              done.push(f);
              return f;
            }
            const r = { ...e, status: 'draft' as const, progress: 100, questions: generate(e.formats, e.counts, e.topic, e.title) };
            done.push(r);
            return r;
          }
          return { ...e, progress: p };
        });
        if (!changed) return s;
        let balance = s.balance;
        let failNext = s.failNext;
        done.forEach((e) => {
          if (e.status === 'failed') {
            balance += e.cost;
            failNext = false;
            setTimeout(() => toast({ tone: 'bad', text: `“${e.title}” couldn’t be generated. ${e.cost} credits were returned.`, action: { label: 'Try again', to: `/ai/${e.id}/generating` } }), 0);
          } else {
            const onPage = routeRef.current.path[0] === 'ai' && routeRef.current.path[1] === e.id;
            if (!onPage)
              setTimeout(() => toast({ tone: 'ok', text: `“${e.title}” is ready to review.`, action: { label: 'Review', to: `/ai/${e.id}` } }), 0);
          }
        });
        return { ...s, exercises, balance, failNext };
      });
    }, 350);
    return () => clearInterval(iv);
  }, [generating]);

  const value: Ctx = useMemo(
    () => ({
      ...state,
      route,
      students: STUDENTS,
      groups: GROUPS,
      student: (id) => STUDENTS.find((s) => s.id === id),
      group: (id) => GROUPS.find((g) => g.id === id),
      exercise: (id) => state.exercises.find((e) => e.id === id),
      toasts,
      toast,
      dismiss: (id) => setToasts((x) => x.filter((y) => y.id !== id)),
      startGeneration: (e) => {
        const id = 'e' + Date.now().toString(36);
        setState((s) => {
          const free = s.firstFree;
          return {
            ...s,
            firstFree: false,
            balance: s.balance - (free ? 0 : e.cost),
            exercises: [{ ...e, cost: free ? 0 : e.cost, id, status: 'generating', progress: 0, questions: [], createdDaysAgo: 0 }, ...s.exercises],
          };
        });
        return id;
      },
      retryGeneration: (id) =>
        setState((s) => {
          const e = s.exercises.find((x) => x.id === id);
          if (!e) return s;
          return {
            ...s,
            balance: s.balance - e.cost,
            exercises: s.exercises.map((x) => (x.id === id ? { ...x, status: 'generating', progress: 0 } : x)),
          };
        }),
      updateExercise: (id, patch) =>
        setState((s) => ({
          ...s,
          exercises: s.exercises.map((e) => (e.id === id ? { ...e, ...(typeof patch === 'function' ? patch(e) : patch) } : e)),
        })),
      deleteExercise: (id) => setState((s) => ({ ...s, exercises: s.exercises.filter((e) => e.id !== id) })),
      duplicateExercise: (id) => {
        const nid = 'e' + Date.now().toString(36);
        setState((s) => {
          const e = s.exercises.find((x) => x.id === id)!;
          return { ...s, exercises: [{ ...e, id: nid, title: e.title + ' (copy)', status: 'draft', createdDaysAgo: 0 }, ...s.exercises] };
        });
        return nid;
      },
      sendHomework: (h) => {
        const id = 'h' + Date.now().toString(36);
        setState((s) => ({ ...s, homeworks: [{ ...h, id, sentDaysAgo: 0, doneBy: [], scores: {} }, ...s.homeworks] }));
        return id;
      },
      updateHomework: (id, patch) =>
        setState((s) => ({ ...s, homeworks: s.homeworks.map((h) => (h.id === id ? { ...h, ...patch } : h)) })),
      deleteHomework: (id) => setState((s) => ({ ...s, homeworks: s.homeworks.filter((h) => h.id !== id) })),
      setFailNext: (v) => setState((s) => ({ ...s, failNext: v })),
      spend: (n) => setState((s) => ({ ...s, balance: s.balance - n })),
      track: (t, from) => setState((s) => ({ ...s, events: [...(s.events ?? []), { t, from, at: Date.now() }] })),
      buy: (n) => setState((s) => ({ ...s, balance: s.balance + n })),
      setSeenHowItWorks: () => setState((s) => ({ ...s, seenHowItWorks: true })),
      reset: () => {
        setState(seed());
        go('/homework');
      },
      markNotesRead: (id) =>
        setState((s) => ({ ...s, notifications: s.notifications.map((n) => (!id || n.id === id ? { ...n, read: true } : n)) })),
      setNotifyPrefs: (p) => setState((s) => ({ ...s, notifyPrefs: { ...s.notifyPrefs, ...p } })),
      simulateDone: () => {
        const s0 = state;
        const h = s0.homeworks.find((x) => x.studentIds.some((sid) => !x.doneBy.includes(sid)));
        if (!h) return dsToast('Every student has already finished their homework.');
        const sid = h.studentIds.find((x) => !h.doneBy.includes(x))!;
        const score = 70 + Math.round(Math.random() * 3) * 10;
        const first = STUDENTS.find((x) => x.id === sid)!.name.split(' ')[0];
        const text = h.kind === 'own' ? `${first} sent their answer to “${h.title}”` : `${first} finished “${h.title}” · ${score}%`;
        setState((s) => ({
          ...s,
          homeworks: s.homeworks.map((x) =>
            x.id !== h.id ? x
            : x.kind === 'own'
              ? { ...x, doneBy: [...x.doneBy, sid], submissions: x.responseType && x.responseType !== 'none' ? { ...(x.submissions ?? {}), [sid]: sampleSubmission(x.responseType) } : x.submissions }
              : { ...x, doneBy: [...x.doneBy, sid], scores: { ...x.scores, [sid]: score } }),
          notifications: s.notifyPrefs.done ? [{ id: 'n' + Date.now().toString(36), kind: 'done', text, at: Date.now(), read: false, to: `/homework?open=${h.id}` }, ...s.notifications] : s.notifications,
        }));
        if (s0.notifyPrefs.done) dsToast(text, { action: { label: 'See details', onClick: () => go(`/homework?open=${h.id}`) } });
      },
      simulateNewTeacher: () => {
        setState((s) => ({ ...s, balance: 0, firstFree: true }));
        dsToast('You are now a new teacher: 0 credits, first practice free.');
      },
      reviewSubmission: (hwId, sid, feedback, audioSeconds) =>
        setState((s) => {
          const h = s.homeworks.find((x) => x.id === hwId);
          const msg: Message = { id: 'm' + Date.now().toString(36), studentId: sid, from: 'teacher', auto: true, hwId, at: Date.now(), read: true,
            text: feedback || '', audioSeconds };
          return {
            ...s,
            homeworks: s.homeworks.map((x) =>
              x.id === hwId && x.submissions?.[sid] ? { ...x, submissions: { ...x.submissions, [sid]: { ...x.submissions[sid], feedback, feedbackAudio: audioSeconds, reviewed: true } } } : x),
            messages: h ? [...(s.messages ?? []), msg] : s.messages,
          };
        }),
      sendMessage: (sid, text) =>
        setState((s) => ({ ...s, messages: [...(s.messages ?? []), { id: 'm' + Date.now().toString(36), studentId: sid, from: 'teacher', text, at: Date.now(), read: true }] })),
      markThreadRead: (sid) =>
        setState((s) => ({ ...s, messages: (s.messages ?? []).map((m) => (m.studentId === sid ? { ...m, read: true } : m)) })),
    }),
    [state, route, toasts]
  );

  return <C.Provider value={value}>{children}</C.Provider>;
}

export const costFor = (formats: string[]) => formats.length * CREDIT_PER_FORMAT;

const sampleSubmission = (kind: ResponseType): Submission =>
  kind === 'audio' ? { kind, seconds: 64, daysAgo: 0, name: 'answer.m4a' }
  : kind === 'file' ? { kind, daysAgo: 0, name: 'my-answer.pdf' }
  : { kind: 'text', daysAgo: 0, text: 'Last summer I went to Porto Seguro with my friends. We stayed in a small hotel near the beach and we swimmed every day. The best part was the boat trip.' };
