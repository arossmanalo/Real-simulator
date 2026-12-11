import { Link, useParams } from 'react-router-dom';
import { activeContracts } from '../../sim/entrants';
import { ageInSeason, overall } from '../../sim/ratings';
import { constructorStandings } from '../../sim/standings';
import { CAR_STAT_KEYS, type CarStatKey, type GameState } from '../../sim/types';
import { carStrength } from '../../sim/valuation';
import { DriverLink } from '../components/links';
import { teamRowClass } from '../player';
import { RaceNumber } from '../components/RaceNumber';
import { sortRows, SortTh, useSort } from '../components/SortableTable';
import { StatBars } from '../components/StatBars';
import { TeamEmblem } from '../components/TeamEmblem';
import { money, ordinal } from '../format';
import { CAR_LABELS } from '../labels';
import { useLiveryOverride } from '../livery';
import { useRaceNumbers } from '../raceNumbers';
import { useOpenGame } from '../store';

function lineup(game: GameState, teamId: string) {
  return activeContracts(game).filter((c) => c.teamId === teamId);
}

type TeamSort = CarStatKey | 'power' | 'overall';

export function TeamsPage() {
  const game = useOpenGame();
  const [sort, sortBy] = useSort<TeamSort>('overall');
  const teams = sortRows(Object.values(game.teams).filter((t) => t.active), sort, (team, key) => {
    if (key === 'overall') return carStrength(team, game);
    if (key === 'power') return game.engines[team.engineId]?.power ?? 0;
    return team.car[key];
  });

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Teams and cars</h1>
          <p className="meta">Press a column to sort; overall car strength first</p>
        </div>
      </div>
      <div className="table-wrap">
        <table className="timing">
          <thead>
            <tr>
              <th>Team</th>
              <th>Drivers</th>
              <SortTh sortKey="power" sort={sort} onSort={sortBy}>Power</SortTh>
              {CAR_STAT_KEYS.map((k) => (
                <SortTh key={k} sortKey={k} sort={sort} onSort={sortBy}>{CAR_LABELS[k]}</SortTh>
              ))}
              <SortTh sortKey="overall" sort={sort} onSort={sortBy}>Overall</SortTh>
            </tr>
          </thead>
          <tbody>
            {teams.map((team) => (
              <tr key={team.id} className={teamRowClass(game, team.id)}>
                <td><TeamEmblem game={game} teamId={team.id} /><Link to={`/game/teams/${team.id}`}>{team.shortName}</Link></td>
                <td className="dim">
                  {lineup(game, team.id)
                    .filter((c) => c.role === 'race')
                    .map((c) => game.drivers[c.driverId]?.code ?? c.driverId)
                    .join(' · ')}
                </td>
                <td className="r">{Math.round(game.engines[team.engineId]?.power ?? 0)}</td>
                {CAR_STAT_KEYS.map((k) => (
                  <td key={k} className="r">{Math.round(team.car[k])}</td>
                ))}
                <td className="r"><strong>{carStrength(team, game).toFixed(1)}</strong></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export function TeamPage() {
  const game = useOpenGame();
  const id = useParams().id ?? '';
  const team = game.teams[id];
  useLiveryOverride(team ? team.id : null);
  const numberOf = useRaceNumbers(game);
  if (!team) return <p className="empty">No team with that id. <Link to="/game/teams">All teams</Link></p>;

  const engine = game.engines[team.engineId];
  const standing = constructorStandings(game.results).findIndex((r) => r.id === team.id);
  const contracts = lineup(game, team.id);
  const thisSeasonUpgrades = team.upgrades.filter((u) => u.year === game.year).reverse();
  const pastFinishes = game.history
    .map((h) => ({ year: h.year, position: h.constructorStandings.findIndex((r) => r.id === team.id) + 1, name: h.teamNames[team.id] }))
    .filter((h) => h.position > 0)
    .reverse();
  const junior = Object.values(game.teams).find((t) => t.juniorOf === team.id && t.active);

  return (
    <>
      <div className="page-head">
        <div className="hero-head">
          {team.active && standing >= 0 && (
            <p className="livery-numeral" aria-hidden="true">{String(standing + 1).padStart(2, '0')}</p>
          )}
          <TeamEmblem game={game} teamId={team.id} size="lg" />
          <div>
            <h1>{team.name}</h1>
            <p className="meta">{team.active ? `${game.year} · ${standing >= 0 ? `${ordinal(standing + 1)} in the championship` : 'no points yet'}` : 'No longer competing'}</p>
            <p className="dim">
              {engine?.name} power · budget ${team.budgetM}M · reputation {Math.round(team.reputation)}
              {team.juniorOf && <> · junior team of <Link to={`/game/teams/${team.juniorOf}`}>{game.teams[team.juniorOf]?.shortName}</Link></>}
              {junior && <> · runs <Link to={`/game/teams/${junior.id}`}>{junior.shortName}</Link> as its junior team</>}
            </p>
          </div>
        </div>
      </div>

      <div className="split">
        <div className="stack">
          <section>
            <h3 style={{ marginBottom: 'var(--s-3)' }}>Car</h3>
            <StatBars
              rows={[
                { label: 'Engine power', value: engine?.power ?? 0 },
                { label: 'Engine reliability', value: engine?.reliability ?? 0 },
                ...CAR_STAT_KEYS.map((k) => ({ label: CAR_LABELS[k], value: team.car[k] })),
              ]}
            />
          </section>
          <section>
            <h3 style={{ marginBottom: 'var(--s-2)' }}>Upgrades this season</h3>
            {thisSeasonUpgrades.length === 0 ? (
              <p className="faint">No upgrade packages yet this season.</p>
            ) : (
              <ul className="feed">
                {thisSeasonUpgrades.map((u, i) => (
                  <li key={i}>
                    <span className="kind">After R{u.round}</span>
                    <span>
                      {u.area === 'power' ? 'Engine' : CAR_LABELS[u.area]}: {u.note}
                      {u.delta > 0 && <span className="gain"> +{u.delta.toFixed(1)}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="stack">
          <section>
            <h3 style={{ marginBottom: 'var(--s-2)' }}>Drivers</h3>
            <div className="table-wrap">
              <table className="timing">
                <thead>
                  <tr>
                    <th className="r">No</th>
                    <th>Driver</th>
                    <th>Role</th>
                    <th className="r">Age</th>
                    <th className="r">Ovr</th>
                    <th className="r">Until</th>
                    <th className="r">Salary</th>
                  </tr>
                </thead>
                <tbody>
                  {contracts.map((c) => {
                    const driver = game.drivers[c.driverId];
                    return (
                      <tr key={c.id}>
                        <td className="r"><RaceNumber game={game} number={numberOf(c.driverId)} teamId={team.id} /></td>
                        <td><DriverLink game={game} id={c.driverId} /></td>
                        <td className="dim">{c.role === 'race' ? 'Race' : 'Reserve'}</td>
                        <td className="r">{driver ? ageInSeason(driver, game.year) : ''}</td>
                        <td className="r">{driver ? overall(driver) : ''}</td>
                        <td className="r">{c.endYear}</td>
                        <td className="r">{money(c.salaryK)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
          <section>
            <h3 style={{ marginBottom: 'var(--s-2)' }}>Staff</h3>
            <StatBars
              rows={[
                { label: 'Technical', value: team.staff.technical },
                { label: 'Operations', value: team.staff.operations },
              ]}
            />
          </section>
          {pastFinishes.length > 0 && (
            <section>
              <h3 style={{ marginBottom: 'var(--s-2)' }}>Past seasons</h3>
              <div className="table-wrap">
                <table className="timing">
                  <tbody>
                    {pastFinishes.map((h) => (
                      <tr key={h.year}>
                        <td>{h.year}</td>
                        <td className="dim">{h.name}</td>
                        <td className="r">{ordinal(h.position)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </aside>
      </div>
    </>
  );
}
