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

function Router() {
  const { route } = useApp();
  const [a, b, c] = route.path;
  const key = route.path.join('/') + '?' + JSON.stringify(route.query);
  let page: React.ReactElement;
  if (a === 'homework') page = <HomeworkHub key={key} />;
  else if (a === 'library') page = <Library key={key} />;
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
    <div className="app ds-root">
      <Sidebar />
      <main className="main" id="main">
        <Router />
      </main>
      <Toasts />
      <a href="#/guide" className="btn sm" style={{ position: 'fixed', left: 256, bottom: 16, zIndex: 50, background: 'var(--ds-status-amber-soft)', borderColor: 'var(--ds-color-amber-400)', color: 'var(--ds-status-amber)' }}>Protótipo: guia e controles</a>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <AppProvider>
    <App />
  </AppProvider>
);
