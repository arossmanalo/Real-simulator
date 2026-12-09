import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { activeContracts } from '../../sim/entrants';
import { ageInSeason, overall } from '../../sim/ratings';
import { DRIVER_STAT_KEYS, type DriverStatus } from '../../sim/types';
import { DriverCell, TeamLink, TeamMark } from '../components/links';
import { StatBars } from '../components/StatBars';
import { money, ordinal } from '../format';
import { DRIVER_STAT_LABELS, STATUS_LABELS } from '../labels';
import { useOpenGame } from '../store';

const FILTERS: DriverStatus[] = ['racing', 'reserve', 'free', 'junior', 'retired'];

export function DriversPage() {
  const game = useOpenGame();
  const [status, setStatus] = useState<DriverStatus>('racing');
  const contracts = activeContracts(game);
  const teamOf = (id: string) => contracts.find((c) => c.driverId === id)?.teamId ?? null;
  const drivers = Object.values(game.drivers)
    .filter((d) => d.status === status)
    .sort((a, b) => overall(b) - overall(a));

  return (
    <>
      <div className="page-head">
        <div>
          <p className="label">{Object.values(game.drivers).filter((d) => d.status !== 'retired').length} drivers in the sport</p>
          <h1>Drivers</h1>
        </div>
        <div className="segmented" role="group" aria-label="Filter by status">
          {FILTERS.map((f) => (
            <button key={f} aria-pressed={status === f} onClick={() => setStatus(f)}>{STATUS_LABELS[f]}</button>
          ))}
        </div>
      </div>
      {drivers.length === 0 ? (
        <p className="empty">No drivers with this status.</p>
      ) : (
        <div className="table-wrap">
          <table className="timing">
            <thead>
              <tr>
                <th>Driver</th>
                <th>Team</th>
                <th>Nat</th>
                <th className="r">Age</th>
                {DRIVER_STAT_KEYS.map((k) => (
                  <th key={k} className="r" title={DRIVER_STAT_LABELS[k]}>{DRIVER_STAT_LABELS[k].slice(0, 4)}</th>
                ))}
                <th className="r">Overall</th>
              </tr>
            </thead>
            <tbody>
              {drivers.map((d) => (
                <tr key={d.id}>
                  <td>
                    <DriverCell game={game} id={d.id} teamId={teamOf(d.id)} />
                    {!d.isReal && <span className="faint"> · gen</span>}
                  </td>
                  <td className="dim"><TeamLink game={game} id={teamOf(d.id)} /></td>
                  <td className="dim">{d.nationality}</td>
                  <td className="r">{ageInSeason(d, game.year)}</td>
                  {DRIVER_STAT_KEYS.map((k) => (
                    <td key={k} className="r dim">{d.stats[k]}</td>
                  ))}
                  <td className="r"><strong>{overall(d)}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

export function DriverPage() {
  const game = useOpenGame();
  const id = useParams().id ?? '';
  const driver = game.drivers[id];
  if (!driver) return <p className="empty">No driver with that id. <Link to="/game/drivers">All drivers</Link></p>;

  const contracts = game.contracts.filter((c) => c.driverId === id && c.endYear >= game.year && c.startYear <= c.endYear);
  const current = contracts.find((c) => c.startYear <= game.year);
  const season = game.results
    .map((w) => ({ w, entry: w.race.entries.find((e) => e.driverId === id) }))
    .filter((x) => x.entry);
  const totals = driver.career.reduce(
    (t, c) => ({ starts: t.starts + c.starts, wins: t.wins + c.wins, podiums: t.podiums + c.podiums, titles: t.titles + (c.championshipPosition === 1 && c.starts > 0 ? 1 : 0) }),
    { starts: 0, wins: 0, podiums: 0, titles: 0 },
  );

  return (
    <>
      <div className="page-head">
        <div>
          <p className="label">
            {STATUS_LABELS[driver.status]} · {driver.nationality} · age {ageInSeason(driver, game.year)}
            {!driver.isReal && ' · generated driver'}
          </p>
          <h1>
            {current && <TeamMark game={game} teamId={current.teamId} />}
            {driver.firstName} {driver.lastName} <span className="faint code">{driver.code}</span>
          </h1>
          {current && (
            <p className="dim">
              {current.role === 'race' ? 'Races for' : 'Reserve at'} <TeamLink game={game} id={current.teamId} /> until the end of{' '}
              {current.endYear} · {money(current.salaryK)} a year
            </p>
          )}
        </div>
        <div className="statline">
          <div><p className="label">Overall</p><p className="value num">{overall(driver)}</p></div>
          <div><p className="label">Starts</p><p className="value num">{totals.starts}</p></div>
          <div><p className="label">Wins</p><p className="value num">{totals.wins}</p></div>
          <div><p className="label">Titles</p><p className="value num">{totals.titles}</p></div>
        </div>
      </div>

      <div className="split">
        <div className="stack">
          <section>
            <h3 style={{ marginBottom: 'var(--s-3)' }}>Ratings</h3>
            <StatBars rows={DRIVER_STAT_KEYS.map((k) => ({ label: DRIVER_STAT_LABELS[k], value: driver.stats[k] }))} />
          </section>
          {season.length > 0 && (
            <section>
              <h3 style={{ marginBottom: 'var(--s-2)' }}>{game.year} so far</h3>
              <table className="timing">
                <thead>
                  <tr>
                    <th>Rd</th>
                    <th>Grand Prix</th>
                    <th className="r">Grid</th>
                    <th className="r">Result</th>
                    <th className="r">Pts</th>
                  </tr>
                </thead>
                <tbody>
                  {season.map(({ w, entry }) =>
                    entry ? (
                      <tr key={w.round}>
                        <td className="pos">{w.round}</td>
                        <td><Link to={`/game/round/${w.round}`}>{game.calendar.find((r) => r.round === w.round)?.name}</Link></td>
                        <td className="r">{entry.grid}</td>
                        <td className={`r ${entry.status === 'dnf' ? 'loss' : entry.position === 1 ? 'highlight' : ''}`}>
                          {entry.status === 'dnf' ? 'Ret' : entry.position}
                        </td>
                        <td className="r">{entry.points || ''}</td>
                      </tr>
                    ) : null,
                  )}
                </tbody>
              </table>
            </section>
          )}
        </div>
        <aside>
          <h3 style={{ marginBottom: 'var(--s-2)' }}>Career in this world</h3>
          {driver.career.filter((c) => c.starts > 0).length === 0 ? (
            <p className="faint">No completed F1 seasons in this save yet.</p>
          ) : (
            <table className="timing">
              <thead>
                <tr>
                  <th>Year</th>
                  <th>Team</th>
                  <th className="r">Pos</th>
                  <th className="r">Wins</th>
                  <th className="r">Pts</th>
                </tr>
              </thead>
              <tbody>
                {[...driver.career].reverse().filter((c) => c.starts > 0).map((c) => (
                  <tr key={c.year}>
                    <td>{c.year}</td>
                    <td>
                      <TeamMark game={game} teamId={c.teamId} />
                      {c.teamId ? (game.history.find((h) => h.year === c.year)?.teamNames[c.teamId] ?? c.teamId) : '—'}
                    </td>
                    <td className="r">{c.championshipPosition ? ordinal(c.championshipPosition) : ''}</td>
                    <td className="r">{c.wins || ''}</td>
                    <td className="r">{c.points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </aside>
      </div>
    </>
  );
}
