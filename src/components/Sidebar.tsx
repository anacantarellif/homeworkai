import { useState } from 'react';
import {
  Award, BarChart3, BookOpen, CalendarDays, CheckSquare, ClipboardList, FolderOpen, House, LifeBuoy, MessageSquare,
  PanelLeftClose, PanelLeftOpen, PlayCircle, Smartphone, Sparkles, Target, Trophy, User, Users,
} from 'lucide-react';
import { Avatar, Badge, IconButton, Sidebar as DSSidebar, SidebarFooter, SidebarMain, SidebarNavigation, Spinner, type SidebarNavGroup } from '../design-system';
import { useApp, hwStatus } from '../store';

const ic = (C: any) => <C size={18} aria-hidden="true" />;

export default function Sidebar() {
  const { route, homeworks, exercises, messages } = useApp();
  const [collapsed, setCollapsed] = useState(false);
  const late = homeworks.filter((h) => hwStatus(h) === 'late').length;
  const unread = (messages ?? []).filter((m) => m.from === 'student' && !m.read).length;
  const generating = exercises.filter((e) => e.status === 'generating').length;
  const cur = route.path[0];

  const groups: SidebarNavGroup[] = [
    {
      label: 'Teach',
      items: [
        { id: 'start', label: 'Get Started', icon: ic(House), href: '#/start' },
        { id: 'planner', label: 'Planner', icon: ic(CalendarDays), href: '#/planner' },
        { id: 'library', label: 'Lesson Plan Library', icon: ic(BookOpen), href: '#/library' },
        { id: 'ai', label: 'AI Exercises', icon: ic(Sparkles), href: '#/ai', badge: generating ? <Spinner label="Generating" /> : undefined },
        { id: 'soon-resources', label: 'My Resources', icon: ic(FolderOpen), href: '#/soon/resources' },
        { id: 'soon-lessons', label: 'Flexge Lessons', icon: ic(PlayCircle), href: '#/soon/lessons' },
      ],
    },
    {
      label: 'Students',
      items: [
        { id: 'students', label: 'Students', icon: ic(User), href: '#/students' },
        { id: 'soon-groups', label: 'Groups', icon: ic(Users), href: '#/soon/groups' },
        { id: 'homework', label: 'Homework', icon: ic(ClipboardList), href: '#/homework', badge: late ? <Badge tone="danger" emphasis="strong" aria-label={`${late} late`}>{late}</Badge> : undefined },
        { id: 'messages', label: 'Messages', icon: ic(MessageSquare), href: '#/messages', badge: unread ? <Badge tone="accent" emphasis="strong" aria-label={`${unread} unread`}>{unread}</Badge> : undefined },
        { id: 'soon-placement', label: 'Placement Tests', icon: ic(Target), href: '#/soon/placement' },
        { id: 'soon-skills', label: 'Skills Test', icon: ic(CheckSquare), href: '#/soon/skills' },
        { id: 'soon-student-app', label: 'Student App', icon: ic(Smartphone), href: '#/soon/student-app' },
      ],
    },
    {
      label: 'Insights',
      items: [
        { id: 'soon-dashboard', label: 'Dashboard', icon: ic(BarChart3), href: '#/soon/dashboard' },
        { id: 'soon-certificates', label: 'Certificates', icon: ic(Award), href: '#/soon/certificates' },
        { id: 'soon-ranking', label: 'Ranking', icon: ic(Trophy), href: '#/soon/ranking' },
      ],
    },
  ];
  const activeId = cur === 'soon' ? 'soon-' + route.path[1] : cur === 'lessons' ? 'students' : cur;

  return (
    <div className="app-sidebar">
      <DSSidebar collapsed={collapsed} aria-label="Product sidebar">
        <SidebarMain>
          <div className="app-sidebar__header">
            {!collapsed && <img src="./flexge-logo.svg" width={68} height={32} alt="Flexge" />}
            <IconButton variant="ghost" size="small" label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!collapsed} icon={collapsed ? <PanelLeftOpen /> : <PanelLeftClose />} onClick={() => setCollapsed((v) => !v)} />
          </div>
          <SidebarNavigation groups={groups} activeId={activeId} collapsed={collapsed} />
        </SidebarMain>
        <SidebarFooter>
          <Avatar name="Ana Teacher" size="tiny" />
          {!collapsed && <a className="app-sidebar__proto" href="#/guide">Prototype guide</a>}
          <IconButton label="Support" size="small" variant="ghost" icon={<LifeBuoy />} />
        </SidebarFooter>
      </DSSidebar>
    </div>
  );
}
