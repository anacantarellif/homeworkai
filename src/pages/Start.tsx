import { go, useApp } from '../store';
import { Icon, PageHeader } from '../components/ui';
import { Badge, Button, Switch, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../design-system';

// Prototype guide (in Portuguese, for the team and usability tests). Not part of the product.
const SCENARIOS = [
  {
    tag: 'Prioridade 1',
    title: 'Enviar homework e não achar o conteúdo',
    desc: 'O professor busca “football” na biblioteca, não encontra nada e gera uma prática com IA a partir da própria busca.',
    to: '/library?assign=1&q=football',
    tasks: ['Busque um conteúdo sobre futebol para o Lucas', 'Gere a prática e envie como homework'],
  },
  {
    tag: 'Prioridade 1',
    title: 'Criar homework a partir do aluno',
    desc: 'Em Students → Lucas → New homework, o professor escolhe entre biblioteca e IA. O aluno já vem selecionado.',
    to: '/students',
    tasks: ['Mande um homework novo para o Lucas', 'Confira onde ele aparece depois de enviado'],
  },
  {
    tag: 'Prioridade 2',
    title: 'Recomendação pedagógica',
    desc: 'O perfil do aluno mostra onde ele tem dificuldade e sugere primeiro o que já existe pronto na biblioteca da Flexge (sem créditos); a IA entra quando o professor quer algo mais personalizado ou quando a biblioteca não cobre.',
    to: '/students/s1',
    tasks: ['Descubra em que o Lucas precisa de ajuda', 'Mande algo da biblioteca para isso', 'Agora veja o Bruno: o que acontece quando a biblioteca não tem nada?'],
  },
  {
    tag: 'Prioridade 2',
    title: 'Trilha concluída',
    desc: 'Banner no perfil quando o aluno termina uma trilha: criar uma revisão com um clique.',
    to: '/students/s1',
    tasks: ['Crie uma revisão do que o Lucas acabou de terminar'],
  },
  {
    tag: 'Prioridade 2',
    title: 'Erros reunidos',
    desc: 'Homework “By student” mostra os erros de cada aluno num lugar só, com “Practise these mistakes”.',
    to: '/homework?view=student',
    tasks: ['Descubra quais erros o Lucas mais comete', 'Crie uma prática com esses erros'],
  },
  {
    tag: 'Fase 2 · P4',
    title: 'Depois da aula (Lesson Summary)',
    desc: 'Aviso no Homework quando houve aula hoje; o resumo da aula vira homework de revisão.',
    to: '/homework',
    tasks: ['Você acabou de dar aula pro Lucas. Mande algo sobre a aula de hoje'],
  },
  {
    tag: 'Fase 2 · P4',
    title: 'Planner',
    desc: 'Próximas aulas com “Add homework”; o prazo vem na data da aula.',
    to: '/planner',
    tasks: ['Prepare a Mariana para a aula de amanhã'],
  },
  {
    tag: 'Discovery',
    title: 'Material próprio do professor',
    desc: 'Homework com arquivo ou link do professor, instruções e o que o aluno devolve (texto, áudio ou arquivo). O professor vê cada resposta e corrige no próprio homework, por texto ou áudio; a correção também chega ao aluno como mensagem em Messages, ligada ao homework. Material próprio não conta para a meta nem para os pontos do ranking. Dá pra criar uma prática com IA a partir do material.',
    to: '/homework',
    tasks: ['Mande pro Lucas um PDF seu e peça uma resposta em áudio', 'Leia o texto que a Júlia mandou em “Write about your weekend” e corrija com texto e áudio', 'Veja a correção chegar na conversa com a Júlia em Messages', 'Crie uma prática com IA a partir do PDF que você enviou'],
  },
  {
    tag: 'Discovery · HN2',
    title: 'Professor novo: primeira prática grátis',
    desc: 'Testa a HV7. O professor começa com 0 créditos e a primeira geração não custa nada. Use “Simular professor novo” nos controles antes de começar.',
    to: '/ai/new?from=menu',
    tasks: ['Crie sua primeira prática sem comprar créditos', 'Depois veja o que muda na segunda'],
  },
  {
    tag: 'Discovery',
    title: 'Notificações do professor',
    desc: 'Sino no topo com quem terminou, quem atrasou e lembretes automáticos. Dá pra escolher o que receber.',
    to: '/homework',
    tasks: ['Veja quem terminou o homework hoje', 'Desligue o aviso de atraso', 'Use “Simular aluno terminando” no guia e veja o aviso chegar'],
  },
  {
    tag: 'Base',
    title: 'Get Started com casos de uso',
    desc: 'Página de produto com 4 casos reais do discovery e atalhos para a comunidade.',
    to: '/start',
    tasks: ['Você nunca usou AI Exercises. O que ele faz por você?'],
  },
  {
    tag: 'Base',
    title: 'Acompanhar homework',
    desc: 'Hub de Homework com status, atrasados, filtros, editar prazo, lembrar alunos e excluir.',
    to: '/homework',
    tasks: ['Quem está atrasado?', 'Mude o prazo do homework da Mariana', 'Lembre o Rafael'],
  },
  {
    tag: 'Base',
    title: 'Revisar antes de publicar',
    desc: 'Rascunho com edição inline, regenerar 1 questão, adicionar questão ou formato e prévia interativa do aluno.',
    to: '/ai/e3',
    tasks: ['Troque uma questão que você não gostou', 'Adicione uma questão sua', 'Responda como aluno e publique'],
  },
];

export function Guide() {
  const { setFailNext, failNext, reset, events, balance, spend, toast, simulateDone, simulateNewTeacher, exercises } = useApp();
  const conf = (['as-is', 'small', 'rewrote'] as const).map((c) => ({ c, n: exercises.filter((e) => e.confidence === c).length }));
  const confTotal = conf.reduce((a, x) => a + x.n, 0);
  const LABEL: Record<string, string> = { 'own-material': 'Your own material → practice with AI', menu: 'Menu → AI Exercises', homework: 'Homework → Create with AI', library: 'Library (didn’t find / empty search)', student: 'Student → New homework', recommendation: 'Student difficulties', trail: 'Trail completed', mistakes: 'Mistakes in homework', lesson: 'Class summary', planner: 'Planner', like: 'Same settings', getstarted: 'Get Started (use cases)' };
  const froms = Array.from(new Set((events ?? []).map((e) => e.from)));
  const count = (f: string, t: string) => (events ?? []).filter((e) => e.from === f && e.t === t).length;
  return (
    <>
      <PageHeader title="Guia do protótipo" sub="Homework + AI Exercises — jornada nova. Esta página não faz parte do produto." crumbs={[{ label: "Get Started", to: "/start" }, { label: "Guia do protótipo" }]} />
      <div className="page">
        <div className="banner info">
          <Icon name="info" />
          <span className="grow">
            Dados fictícios, salvos neste navegador. A geração por IA é simulada (banco de frases por tema). Créditos por teaching goal como hoje (Grammar 2, Reading 2, Writing 2, Pronunciation 3, Listening 4, Vocabulary 4); escolher vários goals no mesmo exercício e quais formatos cada goal gera ainda são hipóteses. Custos marcados com <Badge tone="warning">to confirm</Badge> ainda precisam de validação (P8). O saldo único de créditos de IA, compartilhado com o Skills Test, é uma hipótese ainda não validada (HV8).
          </span>
        </div>
        <div className="grid-3">
          {SCENARIOS.map((s) => (
            <article key={s.title} className="card pad col" style={{ gap: 8 }}>
              <span style={{ alignSelf: 'flex-start' }}><Badge tone={s.tag === 'Prioridade 1' ? 'danger' : s.tag === 'Prioridade 2' ? 'warning' : s.tag.startsWith('Fase') ? 'accent' : 'neutral'}>{s.tag}</Badge></span>
              <div className="strong" style={{ fontSize: 15 }}>{s.title}</div>
              <div className="muted small">{s.desc}</div>
              <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>
                {s.tasks.map((t) => <li key={t}>{t}</li>)}
              </ul>
              <Button variant="primary" size="small" style={{ marginTop: 'auto', alignSelf: 'flex-start' }} onClick={() => go(s.to)}>Começar</Button>
            </article>
          ))}
        </div>
        <section className="card pad col" style={{ gap: 10 }}>
          <h2 className="section-title">Rastreio por ponto de entrada</h2>
          <div className="hint">Quantos começaram a criar, geraram e enviaram como homework, por ponto de entrada. É o funil que o produto real precisaria medir.</div>
          {froms.length === 0 ? (
            <div className="muted small">Nenhum evento ainda. Faça um dos cenários e volte aqui.</div>
          ) : (
            <div className="table-wrap">
              <Table>
                <TableHeader><TableRow><TableHead>Ponto de entrada</TableHead><TableHead>Começou a criar</TableHead><TableHead>Gerou</TableHead><TableHead>Enviou</TableHead></TableRow></TableHeader>
                <TableBody>
                  {froms.map((f) => (
                    <TableRow key={f}><TableCell>{LABEL[f] ?? f}</TableCell><TableCell>{count(f, 'started')}</TableCell><TableCell>{count(f, 'generated')}</TableCell><TableCell>{count(f, 'sent')}</TableCell></TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </section>
        <section className="card pad col" style={{ gap: 10 }}>
          <h2 className="section-title">Confiança na IA (KPI do 2.4)</h2>
          <div className="hint">Respostas a “Would you have sent it as the AI wrote it?”, perguntada no Publish &amp; send da primeira publicação.</div>
          {confTotal === 0 ? (
            <div className="muted small">Nenhuma resposta ainda. Publique um exercício e responda a pergunta.</div>
          ) : (
            <div className="row" style={{ gap: 16 }}>
              {conf.map(({ c, n }) => (
                <span key={c} className="small"><b>{n}</b> {c === 'as-is' ? 'como a IA escreveu' : c === 'small' ? 'com pequenas mudanças' : 'mudou muito'} ({Math.round((n / confTotal) * 100)}%)</span>
              ))}
            </div>
          )}
        </section>
        <section className="card pad col" style={{ gap: 10 }}>
          <h2 className="section-title">Controles do protótipo</h2>
          <label className="row" style={{ cursor: 'pointer' }}>
            <Switch checked={failNext} onChange={(e) => setFailNext(e.target.checked)} />
            Simular falha na próxima geração (testa a devolução de créditos)
          </label>
          <div className="row">
            <Button variant="outline" size="small" onClick={() => { spend(balance - 3); toast({ text: 'Saldo agora é 3 créditos.' }); }}>Simular saldo baixo (3 créditos)</Button>
            <Button variant="outline" size="small" onClick={simulateDone}>Simular aluno terminando um homework (notificação)</Button>
            <Button variant="outline" size="small" onClick={simulateNewTeacher}>Simular professor novo (0 créditos, 1ª prática grátis)</Button>
            <Button variant="outline" size="small" onClick={reset}>Resetar dados do protótipo</Button>
          </div>
        </section>
      </div>
    </>
  );
}

export function Soon() {
  const { route } = useApp();
  const name = (route.path[1] ?? '').replace(/-/g, ' ');
  return (
    <>
      <PageHeader title={name.charAt(0).toUpperCase() + name.slice(1)} />
      <div className="page">
        <div className="card pad col" style={{ alignItems: 'center', textAlign: 'center', padding: 40 }}>
          <div className="strong">Not part of this prototype</div>
          {route.path[1] === 'student-app' && (
            <div className="muted" style={{ maxWidth: 460 }}>
              AI Exercises used to be a tab here. It now lives in <a href="#/ai">TEACH → AI Exercises</a>, and homework in <a href="#/homework">STUDENTS → Homework</a>.
            </div>
          )}
          <Button variant="outline" onClick={() => go('/homework')}>Go to Homework</Button>
        </div>
      </div>
    </>
  );
}


const USE_CASES = [
  { icon: 'user', title: 'Vocabulary for a student’s job', desc: 'A student needs the words of their own field — nursing, sales, tech. Make a practice about exactly that.', to: '/ai/new?from=getstarted&student=s1&topic=Job%20interview&practice=presentation,vocab' },
  { icon: 'flag', title: 'The student finished the trail', desc: 'They already did every activity on the topic. Give them extra practice that still counts for the goal.', to: '/students/s1' },
  { icon: 'spark', title: 'A topic the student loves', desc: 'Football, anime, ancient Greece: practise the grammar of the week with their interests.', to: '/ai/new?from=getstarted&student=s5&topic=Music&grammar=Present%20simple&practice=gap,dictation' },
  { icon: 'text', title: 'From a text you already use', desc: 'Paste an article or your class notes — no need to export a PDF — and get questions about it.', to: '/ai/new?from=getstarted' },
];

export default function Start() {
  const { toast } = useApp();
  return (
    <>
      <PageHeader title="Get Started" sub="Homework made for each student, in a few minutes." />
      <div className="page">
        <section className="card pad row" style={{ gap: 20, flexWrap: 'nowrap', background: 'linear-gradient(120deg, var(--ds-surface) 60%, var(--ds-status-violet-soft))' }}>
          <div className="col grow" style={{ gap: 8 }}>
            <span style={{ alignSelf: 'flex-start' }}><Badge tone="accent">✦ AI Exercises</Badge></span>
            <h2 style={{ margin: 0, color: 'var(--navy)', fontSize: 22 }}>When the library doesn’t have it, create it.</h2>
            <div className="muted" style={{ maxWidth: 560 }}>Pick a student, tell us the topic, choose the formats. You review everything as the student will see it, then send it as homework that counts for their goal.</div>
            <div className="row">
              <Button variant="primary" onClick={() => go('/ai/new?from=getstarted')}><Icon name="spark" /> Create your first exercise</Button>
              <Button variant="outline" onClick={() => go('/homework')}>Go to Homework</Button>
            </div>
          </div>
        </section>
        <h2 className="section-title">How teachers use it</h2>
        <div className="grid-2">
          {USE_CASES.map((u) => (
            <article key={u.title} className="card pad row" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
              <span style={{ width: 38, height: 38, borderRadius: 10, background: 'var(--ai-soft)', color: 'var(--ai)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}><Icon name={u.icon} /></span>
              <div className="col grow" style={{ gap: 4 }}>
                <div className="strong">{u.title}</div>
                <div className="muted small">{u.desc}</div>
                <Button variant="ghost" size="small" style={{ alignSelf: 'flex-start' }} onClick={() => go(u.to)}>Try it →</Button>
              </div>
            </article>
          ))}
        </div>
        <section className="card pad row">
          <Icon name="chat" />
          <span className="grow">Share how you use AI Exercises and see other teachers’ ideas.</span>
          <Button variant="outline" size="small" onClick={() => toast({ text: 'Opens the WhatsApp community (prototype).' })}>WhatsApp community</Button>
          <Button variant="outline" size="small" onClick={() => toast({ text: 'Opens Teachers Lounge (prototype).' })}>Teachers Lounge</Button>
        </section>
      </div>
    </>
  );
}
