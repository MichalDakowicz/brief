import { createRoot } from 'react-dom/client';
import { colors } from '@brief/core';
import { App } from './App';
import { ErrorBoundary } from './ErrorBoundary';
import './styles/base.css';
import './styles/shell.css';
import './styles/screens.css';
import './styles/details.css';
for (const [key, value] of Object.entries(colors)) document.documentElement.style.setProperty('--' + key, value);
createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>,
);
if ('serviceWorker' in navigator && !import.meta.env.DEV) void navigator.serviceWorker.register('/sw.js');
