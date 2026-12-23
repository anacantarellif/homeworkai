// Mock data for the prototype. Nothing here comes from the real Flexge API.

export type PracticeType =
  | 'gap'
  | 'mc'
  | 'dictation'
  | 'tf'
  | 'vocab'
  | 'presentation'
  | 'pronunciation'
  | 'writing'
  | 'unscramble'
  | 'gapwrite'
  | 'speaking';

export const PRACTICES: {
  id: PracticeType;
  name: string;
  skill: string;
  desc: string;
  audio?: boolean;
  /** Not an AI Exercises format in Flexge today; kept only so older prototype data still opens. */
  legacy?: boolean;
}[] = [
  // The 7 formats AI Exercises has today.
  { id: 'unscramble', name: 'Unscramble', skill: 'Grammar', desc: 'The student taps the words in order to build the sentence. One extra word doesn’t fit.' },
  { id: 'tf', name: 'True or false', skill: 'Reading', desc: 'The student decides whether a statement is true or false.' },
  { id: 'mc', name: 'Single choice', skill: 'Reading · Grammar', desc: 'One question, one correct option.' },
  { id: 'speaking', name: 'Free speaking', skill: 'Speaking', desc: 'The student hears a question and records a spoken answer.', audio: true },
  { id: 'writing', name: 'Free writing', skill: 'Writing', desc: 'The student writes a short answer; you correct it.' },
  { id: 'gapwrite', name: 'Gap fill writing', skill: 'Listening · Spelling', desc: 'The student hears the sentence and types the missing word.', audio: true },
  { id: 'gap', name: 'Gap fill', skill: 'Grammar · Vocabulary', desc: 'The student completes the sentence by choosing the missing word.' },
  // Older prototype formats (not offered any more).
  { id: 'presentation', name: 'Presentation', skill: 'Vocabulary', desc: 'Introduces each word with a picture and an example sentence.', audio: true, legacy: true },
  { id: 'vocab', name: 'Vocabulary meanings', skill: 'Vocabulary', desc: 'The student matches a word to its meaning.', legacy: true },
  { id: 'dictation', name: 'Dictation', skill: 'Listening', desc: 'The student listens to a sentence and types what they hear.', audio: true, legacy: true },
  { id: 'pronunciation', name: 'Pronunciation', skill: 'Speaking', desc: 'The student reads a sentence aloud and gets feedback.', audio: true, legacy: true },
];

/**
 * Teaching goals as they exist in Flexge today, with today's credit cost.
 * Which formats each goal generates is our reading of the product — to confirm with Product/Tech.
 */
export type TeachingGoalId = 'grammar' | 'reading' | 'listening' | 'pronunciation' | 'writing' | 'vocabulary';
export const TEACHING_GOALS: { id: TeachingGoalId; name: string; credits: number; desc: string; formats: PracticeType[]; /** Formats seen in Flexge today. */ asToday?: boolean }[] = [
  { id: 'grammar', name: 'Grammar and structure', credits: 2, desc: 'Strengthen grammatical accuracy and refine sentence construction with precision and coherence.', formats: ['unscramble', 'gap'], asToday: true },
  { id: 'reading', name: 'Reading comprehension', credits: 2, desc: 'Interpret written texts, identify key concepts, infer meanings and analyse ideas within the text’s structure.', formats: ['tf', 'mc'] },
  { id: 'listening', name: 'Listening comprehension', credits: 4, desc: 'Understand spoken language across different contexts, recognising nuances and variations.', formats: ['gapwrite', 'mc'] },
  { id: 'pronunciation', name: 'Pronunciation practice', credits: 3, desc: 'Work on the articulation of sounds, with phonetic and prosodic aspects, for clear and natural communication.', formats: ['speaking'] },
  { id: 'writing', name: 'Writing production', credits: 2, desc: 'Structured and accurate writing, with correct spelling, grammar and coherence.', formats: ['writing'] },
  { id: 'vocabulary', name: 'Vocabulary practice', credits: 4, desc: 'Identify, understand and retain new words, expressions and terms.', formats: ['gap', 'mc'] },
];
/** Credits for one format: today's cost of the Flexge teaching goal it comes from (to confirm with Product). */
export const formatCredits = (f: PracticeType) => TEACHING_GOALS.find((g) => g.formats.includes(f))?.credits ?? 2;
export const goalName = (id: string) => TEACHING_GOALS.find((g) => g.id === id)?.name ?? id;
/** Goals an old exercise covers, guessed from its formats (first goal that has each format). */
const LEGACY_GOAL: Partial<Record<PracticeType, TeachingGoalId>> = { presentation: 'vocabulary', vocab: 'vocabulary', dictation: 'listening', pronunciation: 'pronunciation' };
export const goalsFromFormats = (formats: PracticeType[]): TeachingGoalId[] =>
  Array.from(new Set(formats.map((f) => LEGACY_GOAL[f] ?? TEACHING_GOALS.find((g) => g.formats.includes(f))?.id).filter(Boolean) as TeachingGoalId[]));

export const practiceName = (t: PracticeType) => PRACTICES.find((p) => p.id === t)?.name ?? t;

export type Level = 'A1' | 'A2' | 'B1' | 'B2' | 'C1';
export const LEVELS: Level[] = ['A1', 'A2', 'B1', 'B2', 'C1'];
export const levelColor = (l: string) =>
  l.startsWith('A') ? 'var(--green-lv)' : l.startsWith('B') ? 'var(--blue-lv)' : 'var(--purple-lv)';

export type Student = {
  id: string;
  name: string;
  level: Level;
  age: number;
  goal: string;
  interests: string[];
  difficulties: { label: string; detail: string; accuracy: number; grammar?: string; topic?: string; practice: PracticeType[] }[];
  trail?: { name: string; completedDaysAgo: number };
  lastActivityDays: number;
  color: string;
};

export type Group = { id: string; name: string; level: Level; studentIds: string[] };

export type Question = {
  id: string;
  type: PracticeType;
  prompt: string; // sentence / question / word / statement
  answer: string; // correct option, or 'True' / 'False', or the full sentence
  options?: string[]; // includes the answer
  extra?: string; // emoji for presentation, example sentence, etc.
  example?: string;
  regenerating?: boolean;
  flagged?: string;
};

export type Exercise = {
  id: string;
  title: string;
  status: 'generating' | 'failed' | 'draft' | 'published';
  createdDaysAgo: number;
  forStudentId?: string;
  forGroupId?: string;
  level: Level;
  topic: string;
  grammar: string[];
  vocab: string[];
  goal: string;
  formats: PracticeType[];
  counts: Partial<Record<PracticeType, number>>;
  voice: string;
  /** Age group the AI writes for (Kids / Teens / Adults). */
  ageGroup?: string;
  questions: Question[];
  cost: number;
  progress?: number;
  personalized?: boolean;
  source: 'topic' | 'text' | 'pdf';
  description?: string;
  dueHint?: number;
  origin?: string;
  /** Teaching goals chosen in the wizard (credits are per goal). */
  teachingGoals?: TeachingGoalId[];
  /** Answer to “Would you have sent it as the AI wrote it?” — the confidence KPI (2.4). */
  confidence?: Confidence;
};

export type Confidence = 'as-is' | 'small' | 'rewrote';
export const CONFIDENCE_LABEL: Record<Confidence, string> = { 'as-is': 'Yes, as it was', small: 'After small changes', rewrote: 'No, I changed a lot' };

export type LibraryItem = {
  id: string;
  title: string;
  level: Level;
  skill: string;
  minutes: number;
  tags: string[];
};

export type Attachment = { id: string; kind: 'file' | 'link'; name: string; size?: number; url?: string };
export type HomeworkNotify = { now: boolean; reminder: boolean };
export type Homework = {
  id: string;
  kind: 'ai' | 'flexge' | 'own';
  refId: string; // exercise id or library id
  /** Homework sent together in one go share the same batch. */
  batchId?: string;
  title: string;
  studentIds: string[];
  groupId?: string;
  sentDaysAgo: number;
  dueInDays: number; // negative = past
  doneBy: string[]; // student ids
  scores: Record<string, number>;
  message?: string; // instructions for the student
  countsForGoal?: boolean;
  attachments?: Attachment[];
  notify?: HomeworkNotify;
  /** Own material: what the student sends back (none = just read or watch). */
  responseType?: ResponseType;
  /** Own material: what each student sent and the teacher's feedback. */
  submissions?: Record<string, Submission>;
};

export type ResponseType = 'none' | 'text' | 'audio' | 'file';
export const RESPONSE_LABEL: Record<ResponseType, string> = { none: 'Nothing to send', text: 'A written answer', audio: 'An audio recording', file: 'A file' };
export type Submission = { kind: Exclude<ResponseType, 'none'>; text?: string; name?: string; seconds?: number; daysAgo: number; feedback?: string; /** Length of the teacher's audio feedback, in seconds (recording is simulated). */ feedbackAudio?: number; reviewed?: boolean };

/** One message in the teacher ↔ student conversation (Messages). `hwId` links it to a homework. */
export type Message = { id: string; studentId: string; from: 'teacher' | 'student'; text: string; at: number; hwId?: string; audioSeconds?: number; auto?: boolean; read?: boolean };

export const STUDENTS: Student[] = [
  {
    id: 's1',
    name: 'Lucas Andrade',
    level: 'A2',
    age: 24,
    goal: 'Get ready for job interviews in English',
    interests: ['Football', 'Video games', 'Technology'],
    difficulties: [
      { label: 'Past simple — irregular verbs', detail: '42% correct in the last 3 lessons', accuracy: 42, grammar: 'Past simple (irregular verbs)', topic: 'Job interview', practice: ['gap', 'mc'] },
      { label: 'Listening — numbers and dates', detail: '51% correct in listening activities', accuracy: 51, topic: 'Job interview', practice: ['dictation'] },
    ],
    trail: { name: 'A2 · Unit 4 — Work and jobs', completedDaysAgo: 1 },
    lastActivityDays: 0,
    color: 'var(--ds-color-flexge-blue-500)',
  },
  {
    id: 's2',
    name: 'Mariana Costa',
    level: 'B1',
    age: 31,
    goal: 'Travel to Canada next year',
    interests: ['Travel', 'Cooking', 'TV series'],
    difficulties: [
      { label: 'Present perfect × past simple', detail: '55% correct in grammar activities', accuracy: 55, grammar: 'Present perfect', topic: 'Travel', practice: ['gap', 'tf'] },
      { label: 'Pronunciation — "th" sound', detail: 'Flagged in 6 speaking activities', accuracy: 60, topic: 'Travel', practice: ['pronunciation'] },
    ],
    lastActivityDays: 2,
    color: 'var(--ds-color-rose-500)',
  },
  {
    id: 's3',
    name: 'Pedro Lima',
    level: 'A1',
    age: 45,
    goal: 'Take part in business meetings',
    interests: ['Wine', 'Cycling', 'Business'],
    difficulties: [
      { label: 'Present simple — 3rd person', detail: '48% correct in the last 2 lessons', accuracy: 48, grammar: 'Present simple', topic: 'Daily routine', practice: ['gap', 'mc'] },
    ],
    lastActivityDays: 6,
    color: 'var(--ds-color-teal-600)',
  },
  {
    id: 's4',
    name: 'Júlia Ferreira',
    level: 'B2',
    age: 28,
    goal: 'IELTS — band 7',
    interests: ['Climate', 'Books', 'Podcasts'],
    difficulties: [
      { label: 'Academic vocabulary', detail: '63% correct in vocabulary activities', accuracy: 63, topic: 'Environment', practice: ['vocab', 'presentation'] },
    ],
    lastActivityDays: 1,
    color: 'var(--ds-color-flexge-violet-500)',
  },
  {
    id: 's5',
    name: 'Rafael Souza',
    level: 'A2',
    age: 19,
    goal: 'Understand series without subtitles',
    interests: ['Music', 'Anime', 'Skateboarding'],
    difficulties: [
      { label: 'Listening — connected speech', detail: '45% correct in listening activities', accuracy: 45, topic: 'Daily routine', practice: ['dictation'] },
    ],
    lastActivityDays: 4,
    color: 'var(--ds-color-amber-600)',
  },
];

// Mistakes students made in homework (mock). Used for "mistakes in one place".

/* More students so the prototype feels like a real teacher's base (20+). */
const MORE: [string, Level, string, string[], string?][] = [
  ['Ana Beatriz Rocha', 'B2', 'Work meetings with the US team', ['Marketing', 'Series', 'Coffee'], 'Present perfect'],
  ['Bruno Carvalho', 'A1', 'Travel to Orlando with the family', ['Theme parks', 'Cars'], 'Verb to be'],
  ['Camila Nunes', 'B1', 'Pass the IELTS', ['Books', 'Yoga'], 'Modals of obligation'],
  ['Daniel Moreira', 'A2', 'Talk to clients at the hotel', ['Hotels', 'Football'], 'Past simple (irregular verbs)'],
  ['Eduarda Pinto', 'C1', 'Present at international conferences', ['Science', 'Podcasts'], 'Inversion'],
  ['Felipe Martins', 'B1', 'Move to Canada', ['Hiking', 'Cooking'], 'First conditional'],
  ['Gabriela Alves', 'A2', 'Understand series without subtitles', ['Series', 'K-pop'], 'Present continuous'],
  ['Henrique Barros', 'B2', 'Job interview at a tech company', ['Technology', 'Chess'], 'Second conditional'],
  ['Isabela Ribeiro', 'A1', 'Help her kids with English homework', ['Family', 'Gardening'], 'Present simple'],
  ['João Pedro Dias', 'B1', 'Play online games with friends abroad', ['Video games', 'Anime'], 'Past continuous'],
  ['Larissa Teixeira', 'B2', 'Write reports for headquarters', ['Fashion', 'Travel'], 'Passive voice'],
  ['Matheus Cardoso', 'A2', 'Exchange program in Ireland', ['Surf', 'Music'], 'Going to'],
  ['Natália Gomes', 'C1', 'Medical residency abroad', ['Medicine', 'Running'], 'Mixed conditionals'],
  ['Otávio Lopes', 'B1', 'Sell to international buyers', ['Sales', 'Barbecue'], 'Present perfect'],
  ['Paula Mendes', 'A2', 'Travel through Europe', ['Travel', 'Photography'], 'Comparatives'],
  ['Renato Freitas', 'B2', 'Lead calls with suppliers', ['Logistics', 'Cycling'], 'Reported speech'],
  ['Sabrina Castro', 'A1', 'Start English from zero', ['Dogs', 'Baking'], 'There is / there are'],
  ['Thiago Ramos', 'B1', 'Get a remote job', ['Programming', 'Basketball'], 'Modals of obligation'],
  ['Vitória Azevedo', 'A2', 'Talk to her new in-laws', ['Weddings', 'Dancing'], 'Past simple (irregular verbs)'],
];
const COLORS = ['var(--ds-color-flexge-blue-500)', 'var(--ds-color-teal-700)', 'var(--ds-color-flexge-violet-600)', 'var(--ds-color-amber-700)', 'var(--ds-color-slate-500)'];
STUDENTS.push(
  ...MORE.map(([name, level, goal, interests, grammar], i): Student => ({
    id: 's' + (i + 6), name, level, age: 18 + ((i * 7) % 30), goal, interests,
    difficulties: grammar ? [{ label: grammar, detail: `${45 + ((i * 3) % 20)}% correct in the last lessons`, accuracy: 45 + ((i * 3) % 20), grammar, practice: ['gap'] }] : [],
    lastActivityDays: i % 6,
    color: COLORS[i % COLORS.length],
  })),
);

export const MISTAKES: Record<string, { q: string; given: string; correct: string; topic: string }[]> = {
  s1: [
    { q: 'Yesterday I ___ to the interview by bus.', given: 'goed', correct: 'went', topic: 'Past simple (irregular verbs)' },
    { q: 'She ___ me a lot of questions.', given: 'asked me', correct: 'asked', topic: 'Past simple' },
    { q: 'The interview is on the ___ of May.', given: 'fiveth', correct: 'fifth', topic: 'Numbers and dates' },
  ],
  s2: [
    { q: 'I ___ to Canada twice.', given: 'went', correct: 'have been', topic: 'Present perfect' },
    { q: 'Have you ever ___ maple syrup?', given: 'tried it', correct: 'tried', topic: 'Present perfect' },
  ],
  s3: [
    { q: 'He ___ in a bank.', given: 'work', correct: 'works', topic: 'Present simple' },
    { q: '___ she start at nine?', given: 'Do', correct: 'Does', topic: 'Present simple' },
  ],
  s4: [
    { q: 'Carbon ___ is the CO₂ you produce.', given: 'print', correct: 'footprint', topic: 'Environment vocabulary' },
  ],
  s5: [
    { q: 'Listen: “wanna go out tonight?”', given: 'want go out tonight', correct: 'want to go out tonight', topic: 'Connected speech' },
    { q: 'She ___ to school by skateboard.', given: 'go', correct: 'goes', topic: 'Present simple' },
  ],
};

export const GROUPS: Group[] = [
  { id: 'g1', name: 'Saturday conversation', level: 'B1', studentIds: ['s2', 's4'] },
  { id: 'g2', name: 'A2 evening class', level: 'A2', studentIds: ['s1', 's5'] },
  { id: 'g3', name: 'Business English — Tuesday', level: 'B2', studentIds: ['s6', 's13', 's16', 's21'] },
  { id: 'g4', name: 'Kids & parents (A1)', level: 'A1', studentIds: ['s7', 's14', 's22'] },
  { id: 'g5', name: 'IELTS prep', level: 'B1', studentIds: ['s8', 's11', 's19'] },
];

export const LIBRARY: LibraryItem[] = [
  { id: 'l1', title: 'At the restaurant — ordering food', level: 'A2', skill: 'Speaking', minutes: 12, tags: ['food', 'restaurant', 'ordering'] },
  { id: 'l2', title: 'Daily routine — present simple', level: 'A1', skill: 'Grammar', minutes: 10, tags: ['routine', 'present simple', 'daily'] },
  { id: 'l3', title: 'Talking about past holidays', level: 'A2', skill: 'Grammar', minutes: 15, tags: ['travel', 'holidays', 'past simple'] },
  { id: 'l4', title: 'At the airport', level: 'B1', skill: 'Listening', minutes: 14, tags: ['travel', 'airport'] },
  { id: 'l5', title: 'Present perfect — life experiences', level: 'B1', skill: 'Grammar', minutes: 12, tags: ['present perfect', 'experiences'] },
  { id: 'l6', title: 'Describing your job', level: 'A2', skill: 'Vocabulary', minutes: 10, tags: ['work', 'job', 'professions'] },
  { id: 'l7', title: 'Climate change — reading', level: 'B2', skill: 'Reading', minutes: 18, tags: ['environment', 'climate'] },
  { id: 'l8', title: 'Numbers, prices and dates', level: 'A1', skill: 'Listening', minutes: 8, tags: ['numbers', 'dates', 'prices'] },
  { id: 'l9', title: 'Making plans with "going to"', level: 'A2', skill: 'Grammar', minutes: 11, tags: ['future', 'plans', 'going to'] },
  { id: 'l10', title: 'Irregular verbs in the past — at work', level: 'A2', skill: 'Grammar', minutes: 12, tags: ['past simple', 'irregular verbs', 'work', 'job'] },
  { id: 'l11', title: 'Job interviews — talking about your experience', level: 'B1', skill: 'Speaking', minutes: 15, tags: ['job interview', 'work', 'experience', 'past simple'] },
  { id: 'l12', title: 'Present perfect or past simple?', level: 'B1', skill: 'Grammar', minutes: 13, tags: ['present perfect', 'past simple', 'travel'] },
  { id: 'l13', title: 'The "th" sound — pronunciation drill', level: 'A2', skill: 'Pronunciation', minutes: 8, tags: ['pronunciation', 'th sound', 'speaking'] },
  { id: 'l14', title: 'He works, she goes — 3rd person -s', level: 'A1', skill: 'Grammar', minutes: 9, tags: ['present simple', '3rd person', 'routine'] },
  { id: 'l15', title: 'Connected speech — listening practice', level: 'A2', skill: 'Listening', minutes: 10, tags: ['listening', 'connected speech', 'daily'] },
  { id: 'l16', title: 'Academic words — the environment', level: 'B2', skill: 'Vocabulary', minutes: 14, tags: ['academic vocabulary', 'environment', 'vocabulary'] },
  { id: 'l17', title: 'First conditional — if it rains…', level: 'B1', skill: 'Grammar', minutes: 11, tags: ['first conditional', 'conditionals', 'future'] },
  { id: 'l18', title: 'Second conditional — what would you do?', level: 'B2', skill: 'Grammar', minutes: 12, tags: ['second conditional', 'conditionals'] },
  { id: 'l19', title: 'Passive voice in business reports', level: 'B2', skill: 'Grammar', minutes: 14, tags: ['passive voice', 'business', 'reports'] },
  { id: 'l20', title: 'Must, have to, should', level: 'B1', skill: 'Grammar', minutes: 10, tags: ['modals of obligation', 'modals'] },
  { id: 'l21', title: 'Present continuous — what are you doing?', level: 'A2', skill: 'Grammar', minutes: 9, tags: ['present continuous', 'daily'] },
  { id: 'l22', title: 'Numbers and dates on the phone', level: 'A2', skill: 'Listening', minutes: 9, tags: ['numbers', 'dates', 'listening', 'phone calls'] },
];

/* ---------- library matching for insights ---------- */
const LV = ['A1', 'A2', 'B1', 'B2', 'C1'];
const clean = (x: string) => x.toLowerCase().replace(/\(.*?\)/g, ' ').replace(/[—–-]/g, ' ').replace(/\s+/g, ' ').trim();
export type LibraryMatch = { item: LibraryItem; reason: string };
/** Ranks Flexge library content for a need (grammar point, topic, skill words), closest level first. */
export function matchLibrary(need: { grammar?: string; topic?: string; label?: string; level?: Level }, limit = 2): LibraryMatch[] {
  const g = need.grammar ? clean(need.grammar) : '';
  const t = need.topic ? clean(need.topic) : '';
  const words = need.label ? clean(need.label).split(' ').filter((w) => w.length > 3) : [];
  const scored = LIBRARY.map((item) => {
    const tags = item.tags.map(clean);
    const title = clean(item.title);
    let score = 0;
    let reason = '';
    if (g && tags.some((x) => x === g || g.includes(x) || x.includes(g))) { score += 4; reason = 'Same grammar point'; }
    const hits = words.filter((w) => tags.some((x) => x.includes(w)) || title.includes(w) || clean(item.skill).includes(w));
    if (hits.length) { score += 1.5 * hits.length; if (!reason) reason = 'Same skill'; }
    if (t && tags.some((x) => t.includes(x) || x.includes(t.split(' ')[0]))) { score += 1; if (!reason) reason = 'Same topic'; }
    if (need.level) {
      const d = Math.abs(LV.indexOf(item.level) - LV.indexOf(need.level));
      score += d === 0 ? 1 : d === 1 ? 0.3 : -1;
    }
    return { item, reason, score };
  });
  return scored.filter((x) => x.score >= 2.5).sort((a, b) => b.score - a.score).slice(0, limit).map(({ item, reason }) => ({ item, reason }));
}

export const TOPIC_CATALOG = [
  'Job interview', 'Travel', 'Food and restaurants', 'Daily routine', 'Environment', 'Shopping', 'Health and fitness', 'Technology',
  'Football', 'Video games', 'Music', 'Movies and series', 'Family', 'Hotels', 'At the airport', 'Business meetings', 'Phone calls',
  'Emails at work', 'Small talk', 'Weather', 'Holidays and celebrations', 'Housing and renting', 'Money and banking', 'Social media',
  'Sports', 'Cooking', 'Books', 'Science', 'Medicine', 'Sales and negotiation', 'Customer service', 'Studying abroad', 'Online games',
  'Fashion', 'Pets', 'Transport', 'Directions in a city', 'Ordering coffee', 'Doctor’s appointment', 'Presentations',
];
export const TOPICS_BY_LEVEL: Record<Level, string[]> = {
  A1: ['Family', 'Daily routine', 'Food and restaurants', 'Weather'],
  A2: ['Travel', 'Shopping', 'At the airport', 'Hotels'],
  B1: ['Job interview', 'Health and fitness', 'Studying abroad', 'Social media'],
  B2: ['Business meetings', 'Environment', 'Sales and negotiation', 'Presentations'],
  C1: ['Science', 'Presentations', 'Business meetings', 'Medicine'],
};
export const GRAMMAR_POPULAR = ['Present perfect', 'Past simple (irregular verbs)', 'Present simple', 'First conditional', 'Modals of obligation'];
export const VOCAB_POPULAR: Record<Level, string[]> = {
  A1: ['family', 'breakfast', 'weekend', 'favourite', 'house'],
  A2: ['ticket', 'cheap', 'luggage', 'menu', 'appointment'],
  B1: ['deadline', 'colleague', 'skill', 'booking', 'improve'],
  B2: ['negotiate', 'outcome', 'stakeholder', 'reliable', 'trend'],
  C1: ['nuance', 'leverage', 'compelling', 'scrutiny', 'feasible'],
};
export const TOPIC_SUGGESTIONS = ['Job interview', 'Travel', 'Food and restaurants', 'Daily routine', 'Environment', 'Shopping', 'Health and fitness', 'Technology'];
export const GRAMMAR_BY_LEVEL: Record<Level, string[]> = {
  A1: ['Verb to be', 'Present simple', 'There is / there are', 'Can / can’t'],
  A2: ['Past simple (irregular verbs)', 'Present continuous', 'Going to', 'Comparatives'],
  B1: ['Present perfect', 'Past continuous', 'First conditional', 'Modals of obligation'],
  B2: ['Second conditional', 'Passive voice', 'Reported speech', 'Relative clauses'],
  C1: ['Inversion', 'Mixed conditionals', 'Cleft sentences', 'Advanced passives'],
};

/** Storyteller characters by accent. Accent matters a lot to teachers; Brazilian + Will is what Flexge shows today, the rest is to confirm. */
export const VOICES = [
  { id: 'us-f', name: 'Emma', accent: 'American', lang: 'en-US', label: 'Emma · American' },
  { id: 'us-m', name: 'James', accent: 'American', lang: 'en-US', label: 'James · American' },
  { id: 'gb-f', name: 'Olivia', accent: 'British', lang: 'en-GB', label: 'Olivia · British' },
  { id: 'au-m', name: 'Jack', accent: 'Australian', lang: 'en-AU', label: 'Jack · Australian' },
  { id: 'br-m', name: 'Will', accent: 'Brazilian', lang: 'pt-BR', label: 'Will · Brazilian' },
];
export const ACCENTS = Array.from(new Set(VOICES.map((v) => v.accent)));
export const AGE_GROUPS = ['Kids', 'Teens', 'Adults'];

export const CREDIT_PER_FORMAT = 1; // to confirm with Product
export const INITIAL_BALANCE = 120;

// Lesson records (mock) — what the teacher logged in class. Phase 2: depends on P4 and on Tech confirming lessons are saved.
export type Lesson = {
  id: string;
  studentId: string;
  daysAgo: number; // 0 = today
  minutes: number;
  title: string;
  topics: string[];
  grammar: string[];
  vocab: string[];
  notes: string;
  toPractise: string[];
};
export const LESSONS: Lesson[] = [
  {
    id: 'ls1', studentId: 's1', daysAgo: 0, minutes: 60, title: 'Talking about your work experience',
    topics: ['Job interview'], grammar: ['Past simple (irregular verbs)'], vocab: ['interview', 'skill', 'colleague', 'apply'],
    notes: 'Role-play of an interview for a junior developer position. Lucas was more confident than last week but still avoids irregular verbs.',
    toPractise: ['Irregular past forms (went, took, gave)', 'Talking about strengths with examples'],
  },
  {
    id: 'ls2', studentId: 's2', daysAgo: 2, minutes: 45, title: 'Planning a trip to Canada',
    topics: ['Travel'], grammar: ['Present perfect'], vocab: ['layover', 'booking', 'itinerary', 'luggage'],
    notes: 'Mariana described past trips. Mixed present perfect and past simple a few times.',
    toPractise: ['Present perfect × past simple', 'The “th” sound'],
  },
  {
    id: 'ls3', studentId: 's5', daysAgo: 1, minutes: 60, title: 'Music and free time',
    topics: ['Daily routine'], grammar: ['Present simple'], vocab: ['usually', 'schedule', 'nap'],
    notes: 'Listened to a short interview with a skater. Rafael understood the gist but missed connected speech.',
    toPractise: ['Connected speech: wanna, gonna', 'Third person -s'],
  },
];

// Upcoming classes (mock) for the Planner. Phase 2: depends on P4.
export const UPCOMING: { id: string; studentId: string; inDays: number; time: string; plan: string }[] = [
  { id: 'u1', studentId: 's1', inDays: 2, time: '19:00', plan: 'Mock interview — part 2' },
  { id: 'u2', studentId: 's2', inDays: 1, time: '08:30', plan: 'At the airport' },
  { id: 'u3', studentId: 's3', inDays: 3, time: '12:00', plan: 'Introducing your company' },
  { id: 'u4', studentId: 's5', inDays: 4, time: '17:30', plan: 'Describing your weekend' },
  { id: 'u5', studentId: 's4', inDays: 5, time: '20:00', plan: 'IELTS Writing Task 2 — environment' },
];

/** One item to send as homework (several can go in one send). */
export type SendItem = { kind: 'ai' | 'flexge'; refId: string; title: string };
