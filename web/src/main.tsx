import { createRoot } from 'react-dom/client';
import { lazy, Suspense } from 'react';
import { colors } from '@brief/core';
import { visual } from '@brief/ui';
import { App } from './App';
import { ErrorBoundary } from './ErrorBoundary';
import './styles/base.css';
import './styles/shell.css';
import './styles/screens.css';
import './styles/details.css';
import './styles/rail.css';
import './styles/palette.css';
import './styles/overlays.css';
import './styles/capture.css';
import './styles/projects.css';
import './styles/shelf.css';
import './styles/shelf-grid-source.css';
import './styles/project-editor.css';
import './styles/project-form-source.css';
import './styles/project-colour.css';
import './styles/capture-source.css';
import './styles/capture-history-source.css';
import './styles/project-source.css';
import './styles/project-rows-source.css';
import './styles/project-page.css';
import './styles/project-overview.css';
import './styles/project-page-motion.css';
import './styles/inbox-page.css';
import './styles/inbox-filing.css';
import './styles/inbox-answer.css';
import './styles/inbox-interactions.css';
import './styles/chat.css';
import './styles/panes.css';
import './styles/brief-source.css';
import './styles/brief-content-source.css';
import './styles/brief-gallery.css';
import './styles/brief-thread-source.css';
import './styles/brief-page.css';
import './styles/chat-page.css';
import './styles/chat-message-page.css';
import './styles/chat-composer-page.css';
import './styles/chat-scrollbars.css';
for (const [key, value] of Object.entries(colors)) document.documentElement.style.setProperty('--' + key, value);
for (const [key, value] of Object.entries(visual)) {
  document.documentElement.style.setProperty('--brief-' + key, typeof value === 'number' ? value + 'px' : value);
}
const ComponentCatalog = lazy(() => import('./ComponentCatalog'));
createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    {location.pathname === '/components'
      ? <Suspense fallback={<main className="loading">Loading components…</main>}><ComponentCatalog /></Suspense>
      : <App />}
  </ErrorBoundary>,
);
if ('serviceWorker' in navigator && !import.meta.env.DEV) void navigator.serviceWorker.register('/sw.js');
import './styles/chats-index-page.css';
