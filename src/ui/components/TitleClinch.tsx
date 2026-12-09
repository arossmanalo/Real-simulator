import { seasonClinch, type Championship, type Clinch } from '../../sim/clinch';
import type { GameState } from '../../sim/types';
import { DriverLink, TeamLink, TeamMark } from './links';

const TITLE = { drivers: "Drivers' title", constructors: "Constructors' title" } as const;

function settledText(game: GameState, clinch: Clinch): string {
  const round = game.calendar.find((r) => r.round === clinch.round);
  const where = `${clinch.afterSprint ? 'the sprint at ' : ''}${round?.name ?? `round ${clinch.round}`}`;
  const left = clinch.racesLeft === 0
    ? 'at the final race'
    : `with ${clinch.racesLeft} race${clinch.racesLeft === 1 ? '' : 's'} to spare`;
  return `Settled at ${where}, ${left}`;
}

function championTeam(game: GameState, championship: Championship, id: string): string | null {
  if (championship === 'constructors') return id;
  const races = [...game.results].reverse();
  for (const weekend of races) {
    const entry = weekend.race.entries.find((e) => e.driverId === id);
    if (entry) return entry.teamId;
  }
  return null;
}

/** Shows each title that can no longer be lost. Renders nothing while both are open. */
export function TitleClinch({ game }: { game: GameState }) {
  const settled = (['drivers', 'constructors'] as const).flatMap((championship) => {
    const clinch = seasonClinch(game, championship);
    return clinch ? [{ championship, clinch }] : [];
  });
  if (settled.length === 0) return null;

  return (
    <section className="clinch" aria-label="Championships decided">
      {settled.map(({ championship, clinch }) => (
        <div key={championship} className="clinch-row">
          <p className="label">{TITLE[championship]} decided</p>
          <p className="clinch-name">
            <TeamMark game={game} teamId={championTeam(game, championship, clinch.id)} />
            {championship === 'drivers'
              ? <DriverLink game={game} id={clinch.id} />
              : <TeamLink game={game} id={clinch.id} />}
          </p>
          <p className="dim">{settledText(game, clinch)}</p>
        </div>
      ))}
    </section>
  );
}
