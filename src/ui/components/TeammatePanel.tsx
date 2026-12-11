import { bondLabel, currentTeammateId, setTeamOrderReply, teammateBond } from '../../sim/careerTeam';
import { currentEntrants, OBEY_BOND } from '../../sim/entrants';
import type { CareerState, GameState } from '../../sim/types';
import { useGame } from '../store';
import { DriverLink } from './links';

/** The career driver's teammate, how they get on, and the standing answer to team orders. */
export function TeammatePanel({ game, career }: { game: GameState; career: CareerState }) {
  const act = useGame((s) => s.act);
  const busy = useGame((s) => s.busy);
  const mateId = currentTeammateId(game);
  if (!mateId) return <p className="dim">No race seat right now, so there is no teammate.</p>;

  const bond = teammateBond(game);
  const own = currentEntrants(game).find((e) => e.driver.id === career.driverId);
  const priority = !own?.teamOrders ? 'Nobody yet: you are free to race'
    : own.teamOrders.priority ? 'You' : 'Your teammate';

  return (
    <div className="stack" style={{ gap: 'var(--s-3)' }}>
      <dl className="terms">
        <div><dt>Driver</dt><dd><DriverLink game={game} id={mateId} /></dd></div>
        <div><dt>Relationship</dt><dd>{bondLabel(bond)} (<span className="num">{bond}</span>/100)</dd></div>
        <div><dt>Team priority</dt><dd>{priority}</dd></div>
      </dl>
      <label className="field" style={{ maxWidth: 360 }}>
        <span>When the team tells you to let them by</span>
        <select
          value={career.teamOrders ?? 'obey'}
          disabled={busy}
          onChange={(e) => {
            const reply = e.target.value === 'ignore' ? 'ignore' : 'obey';
            void act((draft) => setTeamOrderReply(draft, reply));
          }}
        >
          <option value="obey">Obey: the team trusts you more</option>
          <option value="ignore">Ignore: keep the place, lose the team's trust</option>
        </select>
      </label>
      <p className="faint" style={{ fontSize: 'var(--text-sm)' }}>
        Priority goes to a number-one driver, or else to whoever has more points. A place given up on orders does
        not count against you. A teammate whose relationship with you falls below {OBEY_BOND} stops letting you by.
      </p>
    </div>
  );
}
