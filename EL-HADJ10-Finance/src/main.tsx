import React from 'react';
import { createRoot } from 'react-dom/client';
import FinanceHome from '../pages/_index';
import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-500.css';
import '@fontsource/dm-sans/latin-600.css';
import '@fontsource/dm-sans/latin-700.css';
import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import '../base.css';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <FinanceHome />
  </React.StrictMode>
);
