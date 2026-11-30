import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/app.css';
import App from './App';

createRoot(document.body).render(
  <StrictMode>
    <App />
  </StrictMode>
);
