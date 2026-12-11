import { lastTeamThisSeason, setRetirement } from '../../sim/careerLegacy';
import type { CareerState, GameState } from '../../sim/types';
import { useGame } from '../store';

/** Choosing to retire at the end of the season, and what to do next. It takes effect only in the winter. */
export function RetirementPanel({ game, career }: { game: GameState; career: CareerState }) {
  const act = useGame((s) => s.act);
  const busy = useGame((s) => s.busy);
  const teamId = lastTeamThisSeason(game, career.driverId);
  const team = teamId ? game.teams[teamId] : undefined;
  const plan = career.retirement ?? null;

  return (
    <div className="stack" style={{ gap: 'var(--s-3)' }}>
      <label className="field" style={{ maxWidth: 420 }}>
        <span>At the end of {game.year}</span>
        <select
          value={plan ?? 'keep'}
          disabled={busy}
          onChange={(e) => {
            const next = e.target.value === 'manager' ? 'manager' : e.target.value === 'watch' ? 'watch' : null;
            void act((draft) => setRetirement(draft, next));
          }}
        >
          <option value="keep">Keep racing</option>
          <option value="manager" disabled={!team?.active}>
            {team?.active ? `Retire and run ${team.shortName} as team principal` : 'Retire and run a team (you need a team this season)'}
          </option>
          <option value="watch">Retire and watch the sport carry on</option>
        </select>
      </label>
      <p className="faint note">
        {plan
          ? `You retire when the ${game.year + 1} season starts. Teams stop offering you a seat for next season, and offers still open no longer need an answer. You can change your mind before the winter, but after the last race there will be no offers left to sign.`
          : 'Retiring ends your driving career when the season is over. Your record and milestones stay on your driver page.'}
      </p>
    </div>
  );
}
