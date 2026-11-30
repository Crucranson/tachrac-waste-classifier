import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import GuidePage from './pages/GuidePage';
import './styles/app.css';

createRoot(document.body).render(
  <StrictMode>
    <GuidePage />
  </StrictMode>
);
