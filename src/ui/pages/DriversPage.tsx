import { countryName } from '../../data/countries';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { careerTotals, fullCareer, type CareerRow, type CareerTotals } from '../../sim/career';
import { isCustomDriver } from '../../sim/customDriver';
import { activeContracts } from '../../sim/entrants';
import { ageInSeason, overall } from '../../sim/ratings';
import { DRIVER_STAT_KEYS, type DriverStatKey, type DriverStatus, type GameState } from '../../sim/types';
import { Flag } from '../components/Flag';
import { DriverCell, TeamLink, TeamMark } from '../components/links';
import { rowClass } from '../player';
import { LegacyPanel } from '../components/LegacyPanel';
import { RaceNumber } from '../components/RaceNumber';
import { sortRows, SortTh, useSort } from '../components/SortableTable';
import { StatBars } from '../components/StatBars';
import { money, ordinal, podiumClass } from '../format';
import { DRIVER_STAT_LABELS, DRIVER_STAT_SHORT, STATUS_LABELS } from '../labels';
import { useLiveryOverride } from '../livery';
import { useRaceNumbers } from '../raceNumbers';
import { useOpenGame } from '../store';

function CareerTeam({ game, row }: { game: GameState; row: CareerRow }) {
  if (row.realTeamName) {
    return (
      <>
        <TeamMark game={game} teamId={null} />
        {row.realTeamName}
      </>
    );
  }
  if (!row.teamId) return <>—</>;
  return (
    <>
      <TeamMark game={game} teamId={row.teamId} />
      {game.history.find((h) => h.year === row.year)?.teamNames[row.teamId] ?? row.teamId}
    </>
  );
}

function CareerRows({ game, rows }: { game: GameState; rows: CareerRow[] }) {
  return (
    <>
      {rows.map((c) => (
        <tr key={c.year}>
          <td>{c.year}</td>
          <td className="wrap"><CareerTeam game={game} row={c} /></td>
          <td className="r">{c.championshipPosition ? ordinal(c.championshipPosition) : 'NC'}</td>
          <td className="r">{c.wins || ''}</td>
          <td className="r">{c.podiums || ''}</td>
          <td className="r">{c.points}</td>
        </tr>
      ))}
    </>
  );
}

function CareerCells({ record }: { record: CareerTotals | undefined }) {
  if (!record) return null;
  return (
    <>
      <td className="r">{record.starts || ''}</td>
      <td className="r">{record.wins || ''}</td>
      <td className="r">{record.podiums || ''}</td>
      <td className="r">{record.poles || ''}</td>
      <td className={`r ${record.titles > 0 ? 'highlight' : ''}`}>{record.titles || ''}</td>
    </>
  );
}

const FILTERS: DriverStatus[] = ['racing', 'reserve', 'free', 'junior', 'retired'];

type DriverSort = DriverStatKey | 'age' | 'overall' | keyof CareerTotals;
const CAREER_COLUMNS: { key: keyof CareerTotals; label: string; title: string }[] = [
  { key: 'starts', label: 'Starts', title: 'Career starts' },
  { key: 'wins', label: 'Wins', title: 'Career wins' },
  { key: 'podiums', label: 'Pod', title: 'Career podiums' },
  { key: 'poles', label: 'Poles', title: 'Career poles' },
  { key: 'titles', label: 'Titles', title: 'World titles' },
];

export function DriversPage() {
  const game = useOpenGame();
  const [status, setStatus] = useState<DriverStatus>('racing');
  const contracts = activeContracts(game);
  const teamOf = (id: string) => contracts.find((c) => c.driverId === id)?.teamId ?? null;
  const [sort, sortBy] = useSort<DriverSort>('overall');
  const filtered = Object.values(game.drivers).filter((d) => d.status === status);
  const records = new Map(filtered.map((d) => [d.id, careerTotals(fullCareer(game, d))]));
  const drivers = sortRows(filtered, sort, (d, key) => {
    if (key === 'overall') return overall(d);
    if (key === 'age') return ageInSeason(d, game.year);
    const stat = DRIVER_STAT_KEYS.find((s) => s === key);
    if (stat) return d.stats[stat];
    const total = CAREER_COLUMNS.find((c) => c.key === key)?.key;
    return total ? records.get(d.id)?.[total] ?? 0 : 0;
  });
  const numberOf = useRaceNumbers(game);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Drivers</h1>
          <p className="meta">{Object.values(game.drivers).filter((d) => d.status !== 'retired').length} drivers in the sport</p>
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
                <th className="r">No</th>
                <th>Driver</th>
                <th>Team</th>
                <th>Country</th>
                <SortTh sortKey="age" sort={sort} onSort={sortBy}>Age</SortTh>
                {DRIVER_STAT_KEYS.map((k) => (
                  <SortTh key={k} sortKey={k} sort={sort} onSort={sortBy} title={DRIVER_STAT_LABELS[k]}>
                    <abbr title={DRIVER_STAT_LABELS[k]}>{DRIVER_STAT_SHORT[k]}</abbr>
                  </SortTh>
                ))}
                <SortTh sortKey="overall" sort={sort} onSort={sortBy}>Overall</SortTh>
                {CAREER_COLUMNS.map((c) => (
                  <SortTh key={c.key} sortKey={c.key} sort={sort} onSort={sortBy} title={c.title}>{c.label}</SortTh>
                ))}
              </tr>
            </thead>
            <tbody>
              {drivers.map((d) => (
                <tr key={d.id} className={rowClass(game, d.id, teamOf(d.id))}>
                  <td className="r">
                    {status !== 'retired' && <RaceNumber game={game} number={numberOf(d.id)} teamId={teamOf(d.id)} />}
                  </td>
                  <td>
                    <DriverCell game={game} id={d.id} teamId={teamOf(d.id)} />
                    <Flag code={d.nationality} />
                    {!d.isReal && <span className="faint"> · {isCustomDriver(d) ? 'custom' : 'gen'}</span>}
                  </td>
                  <td className="dim"><TeamLink game={game} id={teamOf(d.id)} /></td>
                  <td className="dim">{countryName(d.nationality)}</td>
                  <td className="r">{ageInSeason(d, game.year)}</td>
                  {DRIVER_STAT_KEYS.map((k) => (
                    <td key={k} className="r dim">{d.stats[k]}</td>
                  ))}
                  <td className="r"><strong>{overall(d)}</strong></td>
                  <CareerCells record={records.get(d.id)} />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {drivers.length > 0 && (
        <p className="table-key">
          {DRIVER_STAT_KEYS.map((k) => `${DRIVER_STAT_SHORT[k]} ${DRIVER_STAT_LABELS[k].toLowerCase()}`).join(' · ')}.
        </p>
      )}
    </>
  );
}

export function DriverPage() {
  const game = useOpenGame();
  const id = useParams().id ?? '';
  const driver = game.drivers[id];
  const seatTeam = game.contracts.find((c) => c.driverId === id && c.startYear <= game.year && c.endYear >= game.year)?.teamId;
  useLiveryOverride(seatTeam ?? null);
  const numberOf = useRaceNumbers(game);
  if (!driver) return <p className="empty">No driver with that id. <Link to="/game/drivers">All drivers</Link></p>;

  const contracts = game.contracts.filter((c) => c.driverId === id && c.endYear >= game.year && c.startYear <= c.endYear);
  const current = contracts.find((c) => c.startYear <= game.year);
  const season = game.results
    .map((w) => ({ w, entry: w.race.entries.find((e) => e.driverId === id) }))
    .filter((x) => x.entry);
  const career = fullCareer(game, driver).filter((c) => c.starts > 0);
  const totals = careerTotals(career);
  const simulated = career.filter((c) => !c.real).reverse();
  const real = career.filter((c) => c.real).reverse();
  const playerDriver = game.career?.driverId === driver.id || (game.retiredCareers ?? []).some((r) => r.driverId === driver.id);

  return (
    <>
      <div className="page-head">
        <div className="hero-head">
          {driver.status !== 'retired' && (
            <RaceNumber game={game} number={numberOf(driver.id)} teamId={seatTeam ?? null} size="hero" />
          )}
          <div>
            <h1>
              {driver.firstName} {driver.lastName} <span className="faint code">{driver.code}</span>
            </h1>
            <p className="meta">
              {STATUS_LABELS[driver.status]} · {countryName(driver.nationality)}
              <Flag code={driver.nationality} labelled={false} /> · age {ageInSeason(driver, game.year)}
              {!driver.isReal && (isCustomDriver(driver) ? ' · custom driver' : ' · generated driver')}
            </p>
            {current && (
              <p className="dim">
                {current.role === 'race' ? 'Races for' : 'Reserve at'} <TeamLink game={game} id={current.teamId} /> until the end of{' '}
                {current.endYear} · {money(current.salaryK)} a year
              </p>
            )}
          </div>
        </div>
        <div className="statline">
          <div><p className="label">Overall</p><p className="value num">{overall(driver)}</p></div>
          <div><p className="label">Starts</p><p className="value num">{totals.starts}</p></div>
          <div><p className="label">Wins</p><p className="value num">{totals.wins}</p></div>
          <div><p className="label">Podiums</p><p className="value num">{totals.podiums}</p></div>
          <div><p className="label">Poles</p><p className="value num">{totals.poles}</p></div>
          <div><p className="label">Titles</p><p className="value num">{totals.titles}</p></div>
        </div>
      </div>

      <div className="split">
        <div className="stack">
          <section>
            <h3 style={{ marginBottom: 'var(--s-3)' }}>Ratings</h3>
            <StatBars rows={DRIVER_STAT_KEYS.map((k) => ({ label: DRIVER_STAT_LABELS[k], value: driver.stats[k] }))} />
          </section>
          {playerDriver && (
            <section>
              <h3 style={{ marginBottom: 'var(--s-3)' }}>Your legacy</h3>
              <LegacyPanel game={game} driver={driver} />
            </section>
          )}
          {season.length > 0 && (
            <section>
              <h3 style={{ marginBottom: 'var(--s-2)' }}>{game.year} so far</h3>
              <div className="table-wrap">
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
                          <td className={`r ${entry.status === 'dnf' ? 'loss' : podiumClass(entry.position)}`}>
                            {entry.status === 'dnf' ? 'Ret' : entry.position}
                          </td>
                          <td className="r">{entry.points || ''}</td>
                        </tr>
                      ) : null,
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
        <aside>
          <h3 style={{ marginBottom: 'var(--s-2)' }}>Career</h3>
          {career.length === 0 ? (
            <p className="faint">No Formula One starts yet.</p>
          ) : (
            <div className="table-wrap">
              <table className="timing">
                <thead>
                  <tr>
                    <th>Year</th>
                    <th>Team</th>
                    <th className="r">Pos</th>
                    <th className="r">Wins</th>
                    <th className="r">Pod</th>
                    <th className="r">Pts</th>
                  </tr>
                </thead>
                {simulated.length > 0 && (
                  <tbody>
                    <tr className="group-row"><td colSpan={6}>In this save</td></tr>
                    <CareerRows game={game} rows={simulated} />
                  </tbody>
                )}
                {real.length > 0 && (
                  <tbody>
                    <tr className="group-row"><td colSpan={6}>Real F1, before {game.startYear}</td></tr>
                    <CareerRows game={game} rows={real} />
                  </tbody>
                )}
              </table>
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
