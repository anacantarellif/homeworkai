import React from 'react';
import { createRoot } from 'react-dom/client';
import './design-system';
import './styles.css';
import { AppProvider, useApp } from './store';
import Sidebar from './components/Sidebar';
import { Toasts } from './components/ui';
import HomeworkHub from './pages/HomeworkHub';
import Library from './pages/Library';
import { StudentProfile, StudentsList } from './pages/Students';
import AiList from './pages/AiList';
import Wizard from './pages/Wizard';
import Generating from './pages/Generating';
import Review from './pages/Review';
import Start, { Guide, Soon } from './pages/Start';
import LessonSummary from './pages/Lesson';
import Planner from './pages/Planner';
import Messages from './pages/Messages';

function Router() {
  const { route } = useApp();
  const [a, b, c] = route.path;
  const key = route.path.join('/') + '?' + JSON.stringify(route.query);
  let page: React.ReactElement;
  if (a === 'homework') page = <HomeworkHub key={key} />;
  else if (a === 'library') page = <Library key={key} />;
  else if (a === 'messages') page = <Messages key={key} />;
  else if (a === 'students' && b) page = <StudentProfile key={key} />;
  else if (a === 'students') page = <StudentsList />;
  else if (a === 'ai' && b === 'new') page = <Wizard key={key} />;
  else if (a === 'ai' && b && c === 'generating') page = <Generating key={b} />;
  else if (a === 'ai' && b) page = <Review key={b} />;
  else if (a === 'ai') page = <AiList />;
  else if (a === 'start') page = <Start />;
  else if (a === 'guide') page = <Guide />;
  else if (a === 'planner') page = <Planner />;
  else if (a === 'lessons' && b) page = <LessonSummary key={key} />;
  else page = <Soon />;
  return page;
}

function App() {
  return (
    <div className="app ds-root" data-theme="light">
      <Sidebar />
      <main className="main" id="main">
        <Router />
      </main>
      <Toasts />
    </div>
  );
}

// Light mode only: keep the DS light theme even if the host page or the OS asks for dark.
const forceLight = () => {
  const html = document.documentElement;
  if (html.getAttribute('data-theme') !== 'light') html.setAttribute('data-theme', 'light');
  html.style.colorScheme = 'light';
  html.classList.remove('dark');
};
forceLight();
new MutationObserver(forceLight).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class', 'style'] });

createRoot(document.getElementById('root')!).render(
  <AppProvider>
    <App />
  </AppProvider>
);
