import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { SplashScreen } from "./components/layout/SplashScreen";
import App from './App.tsx'

import { initializeDatabase } from "./db/initialize";

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SplashScreen initialize={initializeDatabase}><App /></SplashScreen>
  </StrictMode>,
)
