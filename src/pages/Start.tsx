import { go, useApp } from '../store';
import { Icon, PageHeader } from '../components/ui';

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
    desc: 'O perfil do aluno mostra onde ele tem dificuldade e oferece “Create practice” já preenchido.',
    to: '/students/s1',
    tasks: ['Descubra em que o Lucas precisa de ajuda', 'Crie uma prática para isso e veja como o aluno vai ver'],
  },
  {
    tag: 'Prioridade 2',
    title: 'Trilha concluída',
    desc: 'Banner no perfil quando o aluno termina uma trilha: criar uma revisão com um clique.',
    to: '/students/s1',
    tasks: ['Crie uma revisão do que o Lucas acabou de terminar'],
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

export default function Start() {
  const { setFailNext, failNext, reset } = useApp();
  return (
    <>
      <PageHeader title="Guia do protótipo" sub="Homework + AI Exercises — jornada nova. Esta página não faz parte do produto." />
      <div className="page">
        <div className="banner info">
          <Icon name="info" />
          <span className="grow">
            Dados fictícios, salvos neste navegador. A geração por IA é simulada (banco de frases por tema). Custos marcados com <span className="badge pending">to confirm</span> ainda precisam de validação (P8).
          </span>
        </div>
        <div className="grid-3">
          {SCENARIOS.map((s) => (
            <article key={s.title} className="card pad col" style={{ gap: 8 }}>
              <span className={'badge ' + (s.tag === 'Prioridade 1' ? 'late' : s.tag === 'Prioridade 2' ? 'pending' : 'draft')} style={{ alignSelf: 'flex-start' }}>{s.tag}</span>
              <div className="strong" style={{ fontSize: 15 }}>{s.title}</div>
              <div className="muted small">{s.desc}</div>
              <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>
                {s.tasks.map((t) => <li key={t}>{t}</li>)}
              </ul>
              <button className="btn sm primary" style={{ marginTop: 'auto', alignSelf: 'flex-start' }} onClick={() => go(s.to)}>Começar</button>
            </article>
          ))}
        </div>
        <section className="card pad col" style={{ gap: 10 }}>
          <h2 className="section-title">Controles do protótipo</h2>
          <label className="row" style={{ cursor: 'pointer' }}>
            <input type="checkbox" checked={failNext} onChange={(e) => setFailNext(e.target.checked)} style={{ width: 18, height: 18 }} />
            Simular falha na próxima geração (testa a devolução de créditos)
          </label>
          <div><button className="btn sm danger" onClick={reset}>Resetar dados do protótipo</button></div>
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
          <button className="btn" onClick={() => go('/homework')}>Go to Homework</button>
        </div>
      </div>
    </>
  );
}
