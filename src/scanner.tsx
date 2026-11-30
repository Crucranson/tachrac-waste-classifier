import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/app.css';
import ScannerPage from './pages/ScannerPage';

createRoot(document.body).render(
  <StrictMode>
    <ScannerPage />
  </StrictMode>
);
