import { useApp, hwStatus } from '../store';
import { Icon } from './ui';

type Item = { label: string; icon: string; to: string; key: string; badge?: React.ReactNode };

export default function Sidebar() {
  const { route, homeworks, exercises } = useApp();
  const late = homeworks.filter((h) => hwStatus(h) === 'late').length;
  const generating = exercises.filter((e) => e.status === 'generating').length;
  const cur = route.path[0];

  const groups: { title: string; items: Item[] }[] = [
    {
      title: 'TEACH',
      items: [
        { label: 'Get Started', icon: 'home', to: '/start', key: 'start' },
        { label: 'Planner', icon: 'calendar', to: '/soon/planner', key: 'soon-planner' },
        { label: 'Lesson Plan Library', icon: 'book', to: '/library', key: 'library' },
        {
          label: 'AI Exercises', icon: 'spark', to: '/ai', key: 'ai',
          badge: generating ? <span className="badge ai"><span className="spinner" style={{ width: 10, height: 10 }} /> {generating}</span> : <span className="badge ai">BETA</span>,
        },
        { label: 'My Resources', icon: 'folder', to: '/soon/resources', key: 'soon-resources' },
        { label: 'Flexge Lessons', icon: 'play', to: '/soon/lessons', key: 'soon-lessons' },
      ],
    },
    {
      title: 'STUDENTS',
      items: [
        { label: 'Students', icon: 'user', to: '/students', key: 'students' },
        { label: 'Groups', icon: 'users', to: '/soon/groups', key: 'soon-groups' },
        { label: 'Homework', icon: 'clipboard', to: '/homework', key: 'homework', badge: late ? <span className="badge count" aria-label={`${late} late`}>{late}</span> : <span className="badge new">NEW</span> },
        { label: 'Messages', icon: 'chat', to: '/soon/messages', key: 'soon-messages' },
        { label: 'Placement Tests', icon: 'target', to: '/soon/placement', key: 'soon-placement' },
        { label: 'Skills Test', icon: 'check', to: '/soon/skills', key: 'soon-skills' },
        { label: 'Student App', icon: 'phone', to: '/soon/student-app', key: 'soon-student-app' },
      ],
    },
    {
      title: 'INSIGHTS',
      items: [
        { label: 'Dashboard', icon: 'chart', to: '/soon/dashboard', key: 'soon-dashboard' },
        { label: 'Certificates', icon: 'award', to: '/soon/certificates', key: 'soon-certificates' },
        { label: 'Ranking', icon: 'trophy', to: '/soon/ranking', key: 'soon-ranking' },
      ],
    },
  ];
  const activeKey = cur === 'soon' ? 'soon-' + route.path[1] : cur;

  return (
    <nav className="sidebar" aria-label="Main">
      <div className="logo">
        <span style={{ width: 28, height: 28, borderRadius: 7, background: 'var(--navy)', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>F</span>
        flexge <span className="muted small" style={{ fontWeight: 500 }}>partner</span>
      </div>
      {groups.map((g) => (
        <div key={g.title}>
          <div className="group">{g.title}</div>
          {g.items.map((i) => (
            <a key={i.key} href={'#' + i.to} className={'nav-item' + (activeKey === i.key ? ' active' : '')} aria-current={activeKey === i.key ? 'page' : undefined}>
              <Icon name={i.icon} />
              {i.label}
              {i.badge && <span className="badge-wrap" style={{ marginLeft: 'auto' }}>{i.badge}</span>}
            </a>
          ))}
        </div>
      ))}
    </nav>
  );
}
