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
/** A driver link whose first name drops away on a phone, where the column is narrow. */
function PhoneShortName({ game, id }: { game: GameState; id: string }) {
  const driver = game.drivers[id];
  if (!driver) return <span>{id}</span>;
  // One inner span: table links are flex boxes, which would drop the space
  // at the end of the first name if it were a flex item of its own.
  return (
    <Link to={`/game/drivers/${id}`}>
      <span>
        <span className="first-name">{driver.firstName} </span>
        {driver.lastName}
      </span>
    </Link>
  );
}

/**
 * A driver with their team chip. With `teamLine`, the team's name also shows
 * under the driver on a phone, for tables that drop their Team column there.
 */
export function DriverCell({ game, id, teamId, teamLine = false }: {
  game: GameState;
  id: string;
  teamId: string | null;
  teamLine?: boolean;
}) {
  return (
    <>
      <TeamMark game={game} teamId={teamId} />
      {teamLine ? <PhoneShortName game={game} id={id} /> : <DriverLink game={game} id={id} />}
      {teamLine && teamId && <span className="team-line">{game.teams[teamId]?.shortName ?? teamId}</span>}
    </>
  );
}
