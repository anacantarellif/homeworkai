// Mock data for the prototype. Nothing here comes from the real Flexge API.

export type PracticeType =
  | 'gap'
  | 'mc'
  | 'dictation'
  | 'tf'
  | 'vocab'
  | 'presentation'
  | 'pronunciation';

export const PRACTICES: {
  id: PracticeType;
  name: string;
  skill: string;
  desc: string;
  audio?: boolean;
}[] = [
  { id: 'presentation', name: 'Presentation', skill: 'Vocabulary', desc: 'Introduces each word with a picture and an example sentence.', audio: true },
  { id: 'gap', name: 'Gap fill', skill: 'Grammar', desc: 'The student completes a sentence by choosing the missing word.' },
  { id: 'mc', name: 'Multiple choice', skill: 'Grammar · Reading', desc: 'One question, four options, one correct answer.' },
  { id: 'vocab', name: 'Vocabulary meanings', skill: 'Vocabulary', desc: 'The student matches a word to its meaning.' },
  { id: 'tf', name: 'True or false', skill: 'Reading', desc: 'The student decides whether a statement is true or false.' },
  { id: 'dictation', name: 'Dictation', skill: 'Listening', desc: 'The student listens to a sentence and types what they hear.', audio: true },
  { id: 'pronunciation', name: 'Pronunciation', skill: 'Speaking', desc: 'The student reads a sentence aloud and gets feedback.', audio: true },
];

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
  questions: Question[];
  cost: number;
  progress?: number;
  personalized?: boolean;
  source: 'topic' | 'text' | 'pdf';
};

export type LibraryItem = {
  id: string;
  title: string;
  level: Level;
  skill: string;
  minutes: number;
  tags: string[];
};

export type Homework = {
  id: string;
  kind: 'ai' | 'flexge';
  refId: string; // exercise id or library id
  title: string;
  studentIds: string[];
  groupId?: string;
  sentDaysAgo: number;
  dueInDays: number; // negative = past
  doneBy: string[]; // student ids
  scores: Record<string, number>;
  message?: string;
};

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
    color: '#2c7be5',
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
    color: '#d6336c',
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
    color: '#0ca678',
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
    color: '#ae3ec9',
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
    color: '#f08c00',
  },
];

export const GROUPS: Group[] = [
  { id: 'g1', name: 'Saturday conversation', level: 'B1', studentIds: ['s2', 's4'] },
  { id: 'g2', name: 'A2 evening class', level: 'A2', studentIds: ['s1', 's5'] },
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
];

export const TOPIC_SUGGESTIONS = ['Job interview', 'Travel', 'Food and restaurants', 'Daily routine', 'Environment', 'Shopping', 'Health and fitness', 'Technology'];
export const GRAMMAR_BY_LEVEL: Record<Level, string[]> = {
  A1: ['Verb to be', 'Present simple', 'There is / there are', 'Can / can’t'],
  A2: ['Past simple (irregular verbs)', 'Present continuous', 'Going to', 'Comparatives'],
  B1: ['Present perfect', 'Past continuous', 'First conditional', 'Modals of obligation'],
  B2: ['Second conditional', 'Passive voice', 'Reported speech', 'Relative clauses'],
  C1: ['Inversion', 'Mixed conditionals', 'Cleft sentences', 'Advanced passives'],
};

export const VOICES = [
  { id: 'us-f', label: 'Emma · American', lang: 'en-US' },
  { id: 'us-m', label: 'James · American', lang: 'en-US' },
  { id: 'gb-f', label: 'Olivia · British', lang: 'en-GB' },
  { id: 'au-m', label: 'Jack · Australian', lang: 'en-AU' },
];

export const CREDIT_PER_FORMAT = 1; // to confirm with Product
export const INITIAL_BALANCE = 120;
