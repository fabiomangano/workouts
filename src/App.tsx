
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AppShell } from "./components/layout";
import { Exercises, Home, Settings, WorkoutPlans } from "./pages";


export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<Home />} />
          <Route path="workout-plans" element={<WorkoutPlans />} />
          <Route path="exercises" element={<Exercises />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
