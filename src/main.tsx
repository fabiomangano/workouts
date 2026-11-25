import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { OrientationGuard } from "./components/layout/OrientationGuard";
import { AppBootstrap } from "./AppBootstrap";
import App from './App.tsx'

import { startupMark, startupMeasureFrom } from "./utils/startup-performance";

startupMark("entry-module");
startupMeasureFrom("html-to-entry-module", "html-inline");
if (document.documentElement.hasAttribute("data-viewport-debug")) {
  void import("./utils/viewport-diagnostics").then(({ startViewportDiagnostics }) => startViewportDiagnostics());
}
startupMark("react-render-requested");

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppBootstrap>
      <App />
      <OrientationGuard />
    </AppBootstrap>
  </StrictMode>,
)
