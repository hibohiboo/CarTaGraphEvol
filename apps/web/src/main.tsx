import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App.tsx';

const el = document.querySelector('#app');
if (!el) throw new Error('#app がありません');
createRoot(el).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
