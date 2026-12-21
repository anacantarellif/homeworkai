// Fake "AI" generator: picks content from a small hand-written bank by topic.
// In the real product this would be the LLM call. Distractors stay in the same word class
// (a quality issue found in the as-is analysis).
import type { PracticeType, Question } from './data';

type Bank = {
  gap: [string, string, string[]][];
  mc: [string, string, string[]][];
  tf: [string, boolean][];
  dictation: string[];
  vocab: [string, string, string[]][];
  presentation: [string, string, string][];
};

const BANKS: Record<string, Bank> = {
  job: {
    gap: [
      ['I ___ as a sales assistant for two years.', 'worked', ['work', 'working']],
      ['Last year I ___ a course in project management.', 'took', ['take', 'taken']],
      ['She ___ the job offer yesterday.', 'accepted', ['accepts', 'accepting']],
      ['We ___ a new team leader last month.', 'hired', ['hire', 'hiring']],
      ['I ___ my CV to five companies last week.', 'sent', ['send', 'sended']],
      ['He ___ very nervous before the interview.', 'felt', ['feel', 'feeled']],
      ['They ___ me about my strengths and weaknesses.', 'asked', ['ask', 'asking']],
      ['I ___ my degree in 2022.', 'got', ['get', 'getted']],
    ],
    mc: [
      ['What is a good answer to "Why do you want this job?"', 'Because I can grow and use my skills here.', ['Because it is near my house.', 'I don’t know.', 'Because I need money now.']],
      ['Which word describes someone who works well with others?', 'team player', ['deadline', 'salary', 'résumé']],
      ['"I’m available to start ___ January."', 'in', ['on', 'at', 'by']],
      ['Which question is polite at the end of an interview?', 'What are the next steps?', ['How much do I earn?', 'Are we done?', 'Can I go now?']],
      ['The money you receive every month for your work is your…', 'salary', ['shift', 'skill', 'boss']],
      ['Choose the correct past form: "Yesterday I ___ an email to HR."', 'wrote', ['writed', 'write', 'written']],
    ],
    tf: [
      ['A "deadline" is the last day to finish a task.', true],
      ['"Full-time" means you work only in the mornings.', false],
      ['A "résumé" is a document about your experience.', true],
      ['"To be fired" means to get a promotion.', false],
      ['"Skills" are the things you are good at doing.', true],
      ['An "internship" is always a permanent job.', false],
    ],
    dictation: [
      'I worked in customer service for three years.',
      'My biggest strength is solving problems.',
      'I can start on the fifteenth of January.',
      'I enjoy working in a team.',
      'Could you tell me more about the role?',
      'I finished my degree in twenty twenty-two.',
    ],
    vocab: [
      ['deadline', 'the last moment to finish something', ['a type of contract', 'a meeting with your boss', 'a day off work']],
      ['salary', 'the money you earn for your job', ['the hours you work', 'a list of your skills', 'your manager']],
      ['skill', 'something you are good at doing', ['a job advert', 'a mistake at work', 'a holiday']],
      ['interview', 'a meeting to decide if you get a job', ['a long holiday', 'a type of email', 'your first salary']],
      ['colleague', 'a person you work with', ['a customer', 'a job offer', 'your office']],
      ['apply', 'to ask formally for a job', ['to leave a job', 'to finish work', 'to earn money']],
    ],
    presentation: [
      ['interview', '🤝', 'I have a job interview on Monday.'],
      ['salary', '💰', 'The salary for this job is good.'],
      ['deadline', '⏰', 'The deadline for the report is Friday.'],
      ['colleague', '👩‍💼', 'My colleagues are very friendly.'],
      ['skill', '🛠️', 'Communication is an important skill.'],
      ['apply', '📨', 'I want to apply for this position.'],
    ],
  },
  travel: {
    gap: [
      ['I ___ never been to Canada.', 'have', ['has', 'had']],
      ['We ___ just checked in at the hotel.', 'have', ['are', 'did']],
      ['She has ___ to Paris three times.', 'been', ['went', 'go']],
      ['Have you ever ___ a plane alone?', 'taken', ['took', 'take']],
      ['They ___ already booked the tickets.', 'have', ['are', 'were']],
      ['I’ve ___ my passport! I can’t find it.', 'lost', ['lose', 'losed']],
      ['How long have you ___ in Toronto?', 'been', ['be', 'was']],
    ],
    mc: [
      ['Where do you show your boarding pass?', 'at the gate', ['at the baggage claim', 'at the hotel', 'at the taxi rank']],
      ['"I’d like a ___ ticket, please — I’m coming back on Sunday."', 'return', ['single', 'lonely', 'double']],
      ['Which sentence is correct?', 'I have visited Montreal twice.', ['I have visit Montreal twice.', 'I visited Montreal twice times.', 'I have visiting Montreal twice.']],
      ['Where do you collect your suitcase after the flight?', 'baggage claim', ['check-in desk', 'security', 'duty free']],
      ['"Is breakfast ___ in the price?"', 'included', ['including', 'include', 'includes']],
      ['The document you need to enter another country is a…', 'visa', ['receipt', 'menu', 'map']],
    ],
    tf: [
      ['"Check-in" is when you arrive and register at a hotel.', true],
      ['A "one-way ticket" lets you go and come back.', false],
      ['"Jet lag" is tiredness after a long flight.', true],
      ['"Carry-on" luggage goes under the plane.', false],
      ['A "layover" is a stop between two flights.', true],
      ['"Sightseeing" means staying in your hotel room.', false],
    ],
    dictation: [
      'I have never been to Canada before.',
      'Could you tell me where the gate is?',
      'We have booked a room for three nights.',
      'The flight leaves at half past seven.',
      'I would like a window seat, please.',
      'Have you ever tried maple syrup?',
    ],
    vocab: [
      ['luggage', 'the bags you take on a trip', ['a hotel room', 'a type of ticket', 'a travel guide']],
      ['layover', 'a stop between two flights', ['a cheap hotel', 'a delayed train', 'a souvenir']],
      ['itinerary', 'a plan of your journey', ['a passport photo', 'a lost bag', 'a taxi driver']],
      ['delay', 'when something happens later than planned', ['a free upgrade', 'a short trip', 'a tour guide']],
      ['souvenir', 'something you buy to remember a place', ['a hotel key', 'a plane seat', 'a train station']],
      ['booking', 'a reservation you make in advance', ['a long walk', 'a map', 'a suitcase']],
    ],
    presentation: [
      ['passport', '🛂', 'Don’t forget your passport!'],
      ['luggage', '🧳', 'My luggage is very heavy.'],
      ['boarding pass', '🎫', 'Please show your boarding pass at the gate.'],
      ['layover', '🛫', 'We have a two-hour layover in Toronto.'],
      ['souvenir', '🍁', 'I bought a souvenir for my mother.'],
      ['delay', '⏳', 'There is a delay of thirty minutes.'],
    ],
  },
  food: {
    gap: [
      ['Could I ___ the menu, please?', 'have', ['make', 'do']],
      ['I’d like ___ order a pizza.', 'to', ['for', 'at']],
      ['Can we ___ the bill, please?', 'have', ['pay', 'do']],
      ['Is there ___ milk in the fridge?', 'any', ['many', 'a']],
      ['How ___ sugar do you take?', 'much', ['many', 'lot']],
      ['We ___ a table for four at eight o’clock.', 'booked', ['book', 'booking']],
    ],
    mc: [
      ['What do you say to ask for the check?', 'Could we have the bill, please?', ['Give me money.', 'Where is my food?', 'I want go.']],
      ['The first, small dish of a meal is the…', 'starter', ['dessert', 'tip', 'waiter']],
      ['"How would you like your steak?" — "___, please."', 'Medium', ['Delicious', 'Hungry', 'Spicy food']],
      ['Which is a countable noun?', 'apple', ['rice', 'water', 'bread']],
      ['Money you leave for the waiter is a…', 'tip', ['bill', 'menu', 'course']],
    ],
    tf: [
      ['A "vegetarian" doesn’t eat meat.', true],
      ['"Dessert" is usually served first.', false],
      ['"Spicy" food has a hot taste.', true],
      ['A "waiter" cooks the food in the kitchen.', false],
      ['"Takeaway" food is eaten at home.', true],
    ],
    dictation: [
      'Could we have a table for two, please?',
      'I would like the chicken with rice.',
      'Is this dish very spicy?',
      'Can we have the bill, please?',
      'The soup of the day is tomato.',
    ],
    vocab: [
      ['starter', 'a small dish before the main course', ['the last dish', 'a drink', 'the restaurant bill']],
      ['bill', 'the paper that shows how much you pay', ['a type of bread', 'a big spoon', 'a reservation']],
      ['tip', 'extra money for good service', ['a small table', 'a type of sauce', 'the menu']],
      ['recipe', 'instructions to cook a dish', ['a supermarket', 'a kitchen tool', 'a waiter']],
      ['spicy', 'with a hot, strong taste', ['very sweet', 'very cold', 'without salt']],
    ],
    presentation: [
      ['menu', '📋', 'Can I see the menu, please?'],
      ['starter', '🥗', 'For a starter, I’ll have the salad.'],
      ['bill', '🧾', 'The bill is on the table.'],
      ['tip', '💵', 'We left a tip for the waiter.'],
      ['spicy', '🌶️', 'This curry is very spicy!'],
    ],
  },
  routine: {
    gap: [
      ['She ___ up at seven every day.', 'gets', ['get', 'getting']],
      ['He ___ coffee in the morning.', 'drinks', ['drink', 'drinking']],
      ['My father ___ to work by bus.', 'goes', ['go', 'going']],
      ['I usually ___ dinner at eight.', 'have', ['has', 'having']],
      ['Pedro ___ in a bank.', 'works', ['work', 'working']],
      ['She ___ TV after dinner.', 'watches', ['watch', 'watchs']],
      ['We ___ to the gym on Mondays.', 'go', ['goes', 'going']],
    ],
    mc: [
      ['Which sentence is correct?', 'He works from home.', ['He work from home.', 'He working from home.', 'He are work from home.']],
      ['"What time ___ she start work?"', 'does', ['do', 'is', 'are']],
      ['The meal you have in the morning is…', 'breakfast', ['dinner', 'lunch', 'snack time']],
      ['"I ___ to bed at eleven."', 'go', ['goes', 'going', 'gone']],
      ['Which word means "every day"?', 'daily', ['weekly', 'monthly', 'yearly']],
    ],
    tf: [
      ['"Commute" is the journey to work.', true],
      ['"Breakfast" is the meal at night.', false],
      ['"Usually" means most of the time.', true],
      ['"Never" means every day.', false],
      ['"Wake up" means to stop sleeping.', true],
    ],
    dictation: [
      'I get up at seven o’clock.',
      'She takes the bus to work.',
      'We have lunch at half past twelve.',
      'He usually goes to bed late.',
      'I check my emails every morning.',
    ],
    vocab: [
      ['commute', 'the journey to work or school', ['a type of breakfast', 'a day off', 'a gym class']],
      ['usually', 'most of the time', ['never', 'only once', 'yesterday']],
      ['chores', 'jobs you do at home', ['things you buy', 'your hobbies', 'free time']],
      ['nap', 'a short sleep during the day', ['a long walk', 'a big meal', 'a meeting']],
      ['schedule', 'a plan of times for activities', ['a tired feeling', 'a lunch box', 'an alarm clock']],
    ],
    presentation: [
      ['wake up', '⏰', 'I wake up at six thirty.'],
      ['commute', '🚌', 'My commute takes forty minutes.'],
      ['breakfast', '🥐', 'I have breakfast with my family.'],
      ['chores', '🧺', 'I do the chores on Saturday.'],
      ['nap', '😴', 'My grandfather takes a nap after lunch.'],
    ],
  },
  sports: {
    gap: [
      ['Our team ___ the match last Sunday.', 'won', ['win', 'winned']],
      ['He ___ two goals in the final.', 'scored', ['score', 'scoring']],
      ['I ___ football every weekend when I was a kid.', 'played', ['play', 'playing']],
      ['The referee ___ a red card to the defender.', 'gave', ['give', 'gived']],
      ['We ___ the game on TV at a friend’s house.', 'watched', ['watch', 'watching']],
      ['They ___ 3–1 in the semi-final.', 'lost', ['lose', 'losed']],
    ],
    mc: [
      ['The person who controls the match is the…', 'referee', ['coach', 'fan', 'striker']],
      ['When the score is 1–1, the match is a…', 'draw', ['goal', 'win', 'foul']],
      ['"Messi ___ for Barcelona for many years."', 'played', ['plays', 'playing', 'play']],
      ['The player who defends the goal is the…', 'goalkeeper', ['midfielder', 'referee', 'captain']],
      ['Where do fans sit to watch a match?', 'in the stands', ['on the pitch', 'in the goal', 'on the bench']],
    ],
    tf: [
      ['A "draw" means both teams have the same score.', true],
      ['The "coach" is the player who scores the most goals.', false],
      ['A "foul" is an action against the rules.', true],
      ['A "pitch" is a type of ball.', false],
      ['"Half-time" is the break in the middle of the match.', true],
    ],
    dictation: [
      'Our team won the match two to one.',
      'He scored a fantastic goal in the last minute.',
      'I watched the final with my friends.',
      'The referee gave him a yellow card.',
      'We train three times a week.',
    ],
    vocab: [
      ['referee', 'the person who controls the match', ['a player who scores', 'a team fan', 'a football boot']],
      ['draw', 'a result where both teams have the same score', ['a big win', 'a type of pass', 'a free kick']],
      ['coach', 'the person who trains the team', ['the stadium', 'the trophy', 'a goal']],
      ['foul', 'an action that breaks the rules', ['a perfect pass', 'a fast run', 'a new shirt']],
      ['pitch', 'the field where you play football', ['a ticket', 'a whistle', 'a scoreboard']],
    ],
    presentation: [
      ['goal', '⚽', 'He scored a goal in the first half.'],
      ['referee', '🧑‍⚖️', 'The referee stopped the game.'],
      ['coach', '📋', 'Our coach is very strict.'],
      ['trophy', '🏆', 'They won the trophy last year.'],
      ['pitch', '🏟️', 'The pitch was wet after the rain.'],
    ],
  },
  environment: {
    gap: [
      ['If we recycled more, we ___ reduce waste.', 'would', ['will', 'are']],
      ['Plastic ___ found in the ocean every day.', 'is', ['are', 'be']],
      ['Renewable energy ___ become cheaper in recent years.', 'has', ['have', 'is']],
      ['Forests ___ being destroyed at an alarming rate.', 'are', ['is', 'be']],
      ['If governments acted now, emissions ___ fall.', 'would', ['will', 'did']],
    ],
    mc: [
      ['Energy from the sun is called…', 'solar energy', ['fossil energy', 'nuclear waste', 'wind power']],
      ['Which word means "able to continue without harming the planet"?', 'sustainable', ['disposable', 'harmful', 'polluted']],
      ['"Carbon ___" is the amount of CO₂ you produce.', 'footprint', ['handprint', 'shoe', 'step']],
      ['The loss of forests is called…', 'deforestation', ['reforestation', 'recycling', 'drought']],
    ],
    tf: [
      ['"Drought" is a long period without rain.', true],
      ['"Biodegradable" materials never break down.', false],
      ['"Emissions" are gases released into the air.', true],
      ['"Fossil fuels" are a renewable resource.', false],
    ],
    dictation: [
      'Climate change affects every country in the world.',
      'Renewable energy is becoming more affordable.',
      'We should reduce our carbon footprint.',
      'Many species are threatened by habitat loss.',
    ],
    vocab: [
      ['drought', 'a long period without rain', ['a heavy storm', 'a cold winter', 'a forest fire']],
      ['emissions', 'gases sent into the air', ['types of energy', 'recycled objects', 'rain clouds']],
      ['sustainable', 'not harming the environment long-term', ['very expensive', 'made of plastic', 'very fast']],
      ['habitat', 'the natural home of an animal or plant', ['a zoo ticket', 'a type of fuel', 'a weather report']],
    ],
    presentation: [
      ['renewable', '☀️', 'Solar power is a renewable source of energy.'],
      ['drought', '🏜️', 'The drought lasted for two years.'],
      ['recycle', '♻️', 'We recycle paper and glass.'],
      ['emissions', '🏭', 'Factories must cut their emissions.'],
    ],
  },
};

export function bankKey(topic: string, text = ''): string {
  const t = (topic + ' ' + text).toLowerCase();
  if (/job|interview|work|career|cv|résumé|office|business|meeting/.test(t)) return 'job';
  if (/travel|trip|airport|canada|holiday|hotel|flight|vacation/.test(t)) return 'travel';
  if (/food|restaurant|cook|meal|recipe|order|kitchen/.test(t)) return 'food';
  if (/football|soccer|sport|match|team|goal|skate|cycling|gym/.test(t)) return 'sports';
  if (/climate|environment|planet|energy|green|ielts/.test(t)) return 'environment';
  return 'routine';
}

export function suggestedVocab(topic: string, text = ''): string[] {
  return BANKS[bankKey(topic, text)].presentation.map((p) => p[0]);
}

let qid = 1;
const nid = () => 'q' + Date.now().toString(36) + (qid++);
const shuffle = <T,>(arr: T[]): T[] => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const DISTRACTORS = ['sadly', 'almost', 'brightly', 'easily', 'quickly', 'never', 'very'];
/** Two longest words stay in place (shown in bold); the rest become chips, plus one extra word that doesn't fit. */
export function fixedIndexes(sentence: string): number[] {
  const words = sentence.trim().split(/\s+/);
  return words.map((w, i) => [w.replace(/[^\w’']/g, '').length, i] as [number, number]).sort((a, b) => b[0] - a[0]).slice(0, words.length > 5 ? 2 : 1).map((x) => x[1]).sort((a, b) => a - b);
}
export function unscramble(sentence: string, index: number, distractor?: string): Question {
  const words = sentence.trim().split(/\s+/);
  const fixed = fixedIndexes(sentence);
  const moving = words.filter((_, i) => !fixed.includes(i));
  const extra = distractor ?? DISTRACTORS[index % DISTRACTORS.length];
  return { id: nid(), type: 'unscramble', prompt: sentence, answer: sentence, options: shuffle([...moving, extra]), extra: fixed.join(','), example: extra };
}

export function makeQuestion(type: PracticeType, key: string, index: number): Question {
  const b = BANKS[key] ?? BANKS.routine;
  const pick = <T,>(arr: T[]) => arr[index % arr.length];
  switch (type) {
    case 'gap': {
      const [s, a, d] = pick(b.gap);
      return { id: nid(), type, prompt: s, answer: a, options: shuffle([a, ...d]) };
    }
    case 'mc': {
      const [s, a, d] = pick(b.mc);
      return { id: nid(), type, prompt: s, answer: a, options: shuffle([a, ...d]) };
    }
    case 'tf': {
      const [s, v] = pick(b.tf);
      return { id: nid(), type, prompt: s, answer: v ? 'True' : 'False', options: ['True', 'False'] };
    }
    case 'dictation':
      return { id: nid(), type, prompt: pick(b.dictation), answer: pick(b.dictation) };
    case 'pronunciation': {
      const s = pick([...b.dictation].reverse());
      return { id: nid(), type, prompt: s, answer: s };
    }
    case 'vocab': {
      const [w, m, d] = pick(b.vocab);
      return { id: nid(), type, prompt: w, answer: m, options: shuffle([m, ...d]) };
    }
    case 'presentation': {
      const [w, e, ex] = pick(b.presentation);
      return { id: nid(), type, prompt: w, answer: w, extra: e, example: ex };
    }
    case 'unscramble': return unscramble(pick(b.dictation), index);
    case 'gapwrite': {
      const [s, a] = pick(b.gap);
      return { id: nid(), type, prompt: s, answer: a };
    }
    case 'speaking': {
      const w = pick(b.vocab)[0];
      const q = pick(['Tell me about a time when you needed “%”. What happened?', 'What do you think about “%”? Give an example from your life.', 'Explain “%” to a friend who doesn’t know the word.']);
      return { id: nid(), type, prompt: q.replace('%', w), answer: '' };
    }
    case 'writing': {
      const w1 = pick(b.vocab)[0];
      const w2 = b.vocab[(index + 1) % b.vocab.length][0];
      const lead = pick(['Write 2–3 sentences about your own experience. Use', 'Write a short message to a friend. Use', 'Answer in 2–3 sentences. Use']);
      return { id: nid(), type, prompt: `${lead} “${w1}” and “${w2}”.`, answer: '' };
    }
  }
}

export function generate(formats: PracticeType[], counts: Partial<Record<PracticeType, number>>, topic: string, text = ''): Question[] {
  const key = bankKey(topic, text);
  const out: Question[] = [];
  formats.forEach((f) => {
    const n = counts[f] ?? 5;
    const offset = Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) out.push(makeQuestion(f, key, i + offset));
  });
  return out;
}

export function regenerateOne(q: Question, topic: string): Question {
  const key = bankKey(topic);
  let next = makeQuestion(q.type, key, Math.floor(Math.random() * 8));
  let guard = 0;
  while (next.prompt === q.prompt && guard++ < 6) next = makeQuestion(q.type, key, Math.floor(Math.random() * 8));
  return { ...next, id: q.id };
}

export function blankQuestion(type: PracticeType): Question {
  switch (type) {
    case 'gap': return { id: nid(), type, prompt: 'Write a sentence with ___ for the gap.', answer: 'answer', options: ['answer', 'option 2', 'option 3'] };
    case 'mc': return { id: nid(), type, prompt: 'Write your question', answer: 'Correct answer', options: ['Correct answer', 'Option 2', 'Option 3', 'Option 4'] };
    case 'tf': return { id: nid(), type, prompt: 'Write a statement', answer: 'True', options: ['True', 'False'] };
    case 'dictation': return { id: nid(), type, prompt: 'Write the sentence the student will hear.', answer: '' };
    case 'pronunciation': return { id: nid(), type, prompt: 'Write the sentence the student will read aloud.', answer: '' };
    case 'vocab': return { id: nid(), type, prompt: 'word', answer: 'its meaning', options: ['its meaning', 'wrong meaning 1', 'wrong meaning 2', 'wrong meaning 3'] };
    case 'presentation': return { id: nid(), type, prompt: 'word', answer: 'word', extra: '📝', example: 'An example sentence.' };
    case 'writing': return { id: nid(), type, prompt: 'Write the task for the student.', answer: '' };
    case 'unscramble': return unscramble('Write the full sentence here.', 0);
    case 'gapwrite': return { id: nid(), type, prompt: 'Write a sentence with ___ for the gap.', answer: 'answer' };
    case 'speaking': return { id: nid(), type, prompt: 'Write the question the student will answer out loud.', answer: '' };
  }
}

/** Every word in the banks, for vocabulary search. */
export function allVocab(): string[] {
  return Array.from(new Set(Object.values(BANKS).flatMap((b) => b.presentation.map((p) => p[0])))).sort();
}
