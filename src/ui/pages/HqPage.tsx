import { Navigate } from 'react-router-dom';
import { GodModeSetting } from '../components/GodModeSetting';
import { useOpenGame } from '../store';
import { CareerPage } from './CareerPage';
import { TeamHqPage } from './TeamHqPage';

/** The player's own page: Team HQ in manager mode, My career in career mode. */
export function HqPage() {
  const game = useOpenGame();
  let page;
  if (game.mode === 'manager' && game.manager) page = <TeamHqPage game={game} manager={game.manager} />;
  else if (game.mode === 'career' && game.career) page = <CareerPage game={game} career={game.career} />;
  else return <Navigate to="/game" replace />;
  return (
    <div className="stack">
      {page}
      <GodModeSetting game={game} />
    </div>
  );
}
