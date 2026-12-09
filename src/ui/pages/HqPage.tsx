import { Navigate } from 'react-router-dom';
import { useOpenGame } from '../store';
import { CareerPage } from './CareerPage';
import { TeamHqPage } from './TeamHqPage';

/** The player's own page: Team HQ in manager mode, My career in career mode. */
export function HqPage() {
  const game = useOpenGame();
  if (game.mode === 'manager' && game.manager) return <TeamHqPage game={game} manager={game.manager} />;
  if (game.mode === 'career' && game.career) return <CareerPage game={game} career={game.career} />;
  return <Navigate to="/game" replace />;
}
