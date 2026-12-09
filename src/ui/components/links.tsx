import { Link } from 'react-router-dom';
import type { GameState } from '../../sim/types';

const UNKNOWN_COLOUR = '#77818c';

export function teamColour(game: GameState, teamId: string | null): string {
  return (teamId && game.teams[teamId]?.colour) || UNKNOWN_COLOUR;
}

export function TeamMark({ game, teamId }: { game: GameState; teamId: string | null }) {
  return <span className="team-mark" style={{ background: teamColour(game, teamId) }} aria-hidden="true" />;
}

export function DriverLink({ game, id, short = false }: { game: GameState; id: string; short?: boolean }) {
  const driver = game.drivers[id];
  if (!driver) return <span>{id}</span>;
  return (
    <Link to={`/game/drivers/${id}`}>
      {short ? driver.lastName : `${driver.firstName} ${driver.lastName}`}
    </Link>
  );
}

export function TeamLink({ game, id }: { game: GameState; id: string | null }) {
  if (!id) return <span className="faint">—</span>;
  const team = game.teams[id];
  return <Link to={`/game/teams/${id}`}>{team?.shortName ?? id}</Link>;
}

/** Team bar plus driver name, the standard way a driver appears in a table. */
export function DriverCell({ game, id, teamId }: { game: GameState; id: string; teamId: string | null }) {
  return (
    <>
      <TeamMark game={game} teamId={teamId} />
      <DriverLink game={game} id={id} />
    </>
  );
}
