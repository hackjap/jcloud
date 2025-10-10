import React from 'react';
import ReactDOM from 'react-dom/client';
import { Toaster } from 'react-hot-toast';
import App from './App.tsx';
import './styles/globals.css';
import { TemplateRegistry, TemplateDefinition } from './utils/templateRegistry';

// Optional: load demo templates from window for quick testing
declare global {
  interface Window {
    registerTemplates?: (defs: TemplateDefinition[]) => void;
    registerTemplate?: (def: TemplateDefinition) => void;
  }
}

// Expose registration helpers for runtime testing in console
window.registerTemplate = def => TemplateRegistry.register(def);
window.registerTemplates = defs => TemplateRegistry.registerMany(defs);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
    <Toaster position="top-right" />
  </React.StrictMode>
);
