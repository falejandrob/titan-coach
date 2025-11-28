import { initGoogleFitClient } from './services/googleFitService'

// Initialize Google Fit Client (GIS)
initGoogleFitClient();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
