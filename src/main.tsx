import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/app.css';
import IntroPage from './pages/IntroPage';

createRoot(document.body).render(
  <StrictMode>
    <IntroPage />
  </StrictMode>
);
