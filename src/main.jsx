import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { AppProviders } from './providers/AppProviders';
import { router } from './router/index';
import ErrorBoundary from './components/ErrorBoundary';
import './index.css';
import { initGoogleFitClient } from './services/googleFitService';

// Initialize Google Fit Client (GIS)
initGoogleFitClient();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <AppProviders>
        <RouterProvider router={router} />
      </AppProviders>
    </ErrorBoundary>
  </StrictMode>
);
