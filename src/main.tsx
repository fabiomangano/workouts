import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

import { initializeDatabase } from "./db/initialize";

async function bootstrap() {
  await initializeDatabase();
}

bootstrap().catch((error) => {
  console.error("Application initialization failed:", error);
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
