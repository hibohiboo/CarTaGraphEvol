import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';
import { App } from './ui/App.tsx';

const el = document.querySelector('#app');
if (!el) throw new Error('#app がありません');
createRoot(el).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
