import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { CalendarPage } from './pages/CalendarPage';
import { DriverPage, DriversPage } from './pages/DriversPage';
import { GodModePage } from './pages/GodModePage';
import { HistoryPage } from './pages/HistoryPage';
import { HomePage } from './pages/HomePage';
import { HqPage } from './pages/HqPage';
import { LandingPage } from './pages/LandingPage';
import { NewGamePage } from './pages/NewGamePage';
import { NewsPage } from './pages/NewsPage';
import { StandingsPage } from './pages/StandingsPage';
import { TeamPage, TeamsPage } from './pages/TeamsPage';
import { WeekendPage } from './pages/WeekendPage';
import { Shell } from './Shell';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/new" element={<NewGamePage />} />
        <Route path="/game" element={<Shell />}>
          <Route index element={<HomePage />} />
          <Route path="calendar" element={<CalendarPage />} />
          <Route path="round/:round" element={<WeekendPage />} />
          <Route path="standings" element={<StandingsPage />} />
          <Route path="teams" element={<TeamsPage />} />
          <Route path="teams/:id" element={<TeamPage />} />
          <Route path="drivers" element={<DriversPage />} />
          <Route path="drivers/:id" element={<DriverPage />} />
          <Route path="news" element={<NewsPage />} />
          <Route path="history" element={<HistoryPage />} />
          <Route path="god" element={<GodModePage />} />
          <Route path="hq" element={<HqPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
