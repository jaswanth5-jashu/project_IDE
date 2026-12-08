import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles/tokens.css';
import './styles/global.css';
import './styles/header.css';
import './styles/traceLab.css';
import './styles/dsaLab.css';
import './styles/sqlLab.css';
import './styles/frontendLab.css';
import './styles/aiLab.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
