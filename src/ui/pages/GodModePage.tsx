import { useState } from 'react';
import { activeContracts } from '../../sim/entrants';
import { Link } from 'react-router-dom';
import { extendContract, godModeOpen, placeDriver, releaseDriver } from '../../sim/godMode';
import { clampRating, overall } from '../../sim/ratings';
import { CAR_STAT_KEYS, DRIVER_STAT_KEYS, type Driver, type GameState, type Team } from '../../sim/types';
import { AddDriverForm } from '../components/AddDriverForm';
import { NumberField } from '../components/NumberField';
import { CAR_LABELS, DRIVER_STAT_LABELS } from '../labels';
import { useGame, useOpenGame } from '../store';

type Tab = 'driver' | 'add' | 'team' | 'roster' | 'weather';

function fullName(d: Driver): string {
  return `${d.firstName} ${d.lastName}`;
}

function DriverEditor({ game, driver }: { game: GameState; driver: Driver }) {
  const edit = useGame((s) => s.edit);
  const [stats, setStats] = useState({ ...driver.stats });
  const [hidden, setHidden] = useState({ ...driver.hidden });
  const preview = overall({ ...driver, stats });

  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        void edit(`Ratings of ${fullName(driver)} were edited (overall ${overall(driver)} → ${preview}).`, (draft) => {
          const target = draft.drivers[driver.id];
          if (!target) return;
          for (const key of DRIVER_STAT_KEYS) target.stats[key] = clampRating(stats[key]);
          target.hidden = {
            potential: clampRating(hidden.potential),
            peakAge: Math.round(hidden.peakAge),
            declineRate: Math.max(0, hidden.declineRate),
            aggression: clampRating(hidden.aggression),
            seasonForm: hidden.seasonForm,
          };
        });
      }}
    >
      <div>
        <p className="label">Visible ratings · overall {preview}</p>
        <div className="toolbar" style={{ marginTop: 'var(--s-2)' }}>
          {DRIVER_STAT_KEYS.map((k) => (
            <NumberField key={k} label={DRIVER_STAT_LABELS[k]} value={stats[k]} onChange={(v) => setStats({ ...stats, [k]: v })} />
          ))}
        </div>
      </div>
      <div>
        <p className="label">Hidden ratings</p>
        <div className="toolbar" style={{ marginTop: 'var(--s-2)' }}>
          <NumberField label="Potential" value={hidden.potential} onChange={(v) => setHidden({ ...hidden, potential: v })} />
          <NumberField label="Peak age" value={hidden.peakAge} onChange={(v) => setHidden({ ...hidden, peakAge: v })} />
          <NumberField label="Decline per year" step={0.1} value={hidden.declineRate} onChange={(v) => setHidden({ ...hidden, declineRate: v })} />
          <NumberField label="Aggression" value={hidden.aggression} onChange={(v) => setHidden({ ...hidden, aggression: v })} />
          <NumberField label="Season form" step={0.1} value={hidden.seasonForm} onChange={(v) => setHidden({ ...hidden, seasonForm: v })} />
        </div>
      </div>
      <div><button className="primary" type="submit">Save ratings for {fullName(driver)}</button></div>
      <p className="faint" style={{ fontSize: 'var(--text-sm)' }}>{game.year} season. Changes apply from the next session run.</p>
    </form>
  );
}

function TeamEditor({ game, team }: { game: GameState; team: Team }) {
  const edit = useGame((s) => s.edit);
  const engine = game.engines[team.engineId];
  const [car, setCar] = useState({ ...team.car });
  const [budget, setBudget] = useState(team.budgetM);
  const [reputation, setReputation] = useState(team.reputation);
  const [staff, setStaff] = useState({ ...team.staff });
  const [power, setPower] = useState(engine?.power ?? 80);
  const [reliability, setReliability] = useState(engine?.reliability ?? 80);
  const customers = Object.values(game.teams).filter((t) => t.active && t.engineId === team.engineId && t.id !== team.id);

  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        void edit(`${team.shortName}'s car and team were edited.`, (draft) => {
          const target = draft.teams[team.id];
          if (!target) return;
          for (const key of CAR_STAT_KEYS) target.car[key] = clampRating(car[key]);
          target.budgetM = Math.max(10, Math.round(budget));
          target.reputation = clampRating(reputation);
          target.staff = { technical: clampRating(staff.technical), operations: clampRating(staff.operations) };
          const targetEngine = draft.engines[target.engineId];
          if (targetEngine) {
            targetEngine.power = clampRating(power);
            targetEngine.reliability = clampRating(reliability);
          }
        });
      }}
    >
      <div>
        <p className="label">Chassis</p>
        <div className="toolbar" style={{ marginTop: 'var(--s-2)' }}>
          {CAR_STAT_KEYS.map((k) => (
            <NumberField key={k} label={CAR_LABELS[k]} value={Math.round(car[k])} onChange={(v) => setCar({ ...car, [k]: v })} />
          ))}
        </div>
      </div>
      <div>
        <p className="label">{engine?.name} engine{customers.length > 0 ? ` · also used by ${customers.map((c) => c.shortName).join(', ')}` : ''}</p>
        <div className="toolbar" style={{ marginTop: 'var(--s-2)' }}>
          <NumberField label="Power" value={Math.round(power)} onChange={setPower} />
          <NumberField label="Reliability" value={Math.round(reliability)} onChange={setReliability} />
        </div>
      </div>
      <div>
        <p className="label">Organisation</p>
        <div className="toolbar" style={{ marginTop: 'var(--s-2)' }}>
          <NumberField label="Budget ($M)" value={budget} onChange={setBudget} />
          <NumberField label="Reputation" value={Math.round(reputation)} onChange={setReputation} />
          <NumberField label="Technical staff" value={Math.round(staff.technical)} onChange={(v) => setStaff({ ...staff, technical: v })} />
          <NumberField label="Operations staff" value={Math.round(staff.operations)} onChange={(v) => setStaff({ ...staff, operations: v })} />
        </div>
      </div>
      <div><button className="primary" type="submit">Save {team.shortName}</button></div>
    </form>
  );
}

function RosterEditor({ game }: { game: GameState }) {
  const edit = useGame((s) => s.edit);
  const teams = Object.values(game.teams).filter((t) => t.active);
  const drivers = Object.values(game.drivers)
    .filter((d) => d.status !== 'retired')
    .sort((a, b) => a.lastName.localeCompare(b.lastName));
  const [driverId, setDriverId] = useState(drivers[0]?.id ?? '');
  const [teamId, setTeamId] = useState(teams[0]?.id ?? '');
  const seats = activeContracts(game, 'race').filter((c) => c.teamId === teamId);
  const [replacedId, setReplacedId] = useState('');
  const replaced = seats.some((c) => c.driverId === replacedId) ? replacedId : (seats[0]?.driverId ?? '');
  const [years, setYears] = useState(1);
  const driverContracts = activeContracts(game).filter((c) => c.driverId === driverId);
  const [extendTo, setExtendTo] = useState(game.year + 2);
  const name = (id: string) => {
    const d = game.drivers[id];
    return d ? fullName(d) : id;
  };

  return (
    <div className="stack">
      <label className="field" style={{ maxWidth: 360 }}>
        <span>Driver</span>
        <select value={driverId} onChange={(e) => setDriverId(e.target.value)}>
          {drivers.map((d) => (
            <option key={d.id} value={d.id}>{d.lastName}, {d.firstName} ({d.status}, {overall(d)})</option>
          ))}
        </select>
      </label>

      <section>
        <h3 style={{ marginBottom: 'var(--s-2)' }}>Put into a race seat</h3>
        <div className="toolbar">
          <label className="field">
            <span>Team</span>
            <select value={teamId} onChange={(e) => setTeamId(e.target.value)}>
              {teams.map((t) => <option key={t.id} value={t.id}>{t.shortName}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Replacing</span>
            <select value={replaced} onChange={(e) => setReplacedId(e.target.value)}>
              {seats.map((c) => <option key={c.driverId} value={c.driverId}>{name(c.driverId)}</option>)}
            </select>
          </label>
          <NumberField label="Extra seasons" value={years} onChange={(v) => setYears(Math.max(0, Math.min(5, v)))} />
          <button
            className="primary"
            disabled={!driverId || !replaced || driverId === replaced}
            onClick={() =>
              void edit(`${name(driverId)} was placed at ${game.teams[teamId]?.shortName}, replacing ${name(replaced)}.`, (draft) =>
                placeDriver(draft, driverId, teamId, replaced, years),
              )
            }
          >
            Place driver
          </button>
        </div>
        <p className="faint" style={{ fontSize: 'var(--text-sm)', marginTop: 'var(--s-2)' }}>
          If the driver already races elsewhere, the replaced driver takes that seat, so the two swap.
        </p>
      </section>

      <section>
        <h3 style={{ marginBottom: 'var(--s-2)' }}>Contracts of {name(driverId)}</h3>
        {driverContracts.length === 0 ? (
          <p className="faint">No contract this season.</p>
        ) : (
          <div className="toolbar">
            {driverContracts.map((c) => (
              <p key={c.id} className="dim">{game.teams[c.teamId]?.shortName} · {c.role} · until {c.endYear}</p>
            ))}
            <NumberField label="Extend to end of" value={extendTo} onChange={setExtendTo} />
            <button
              onClick={() =>
                void edit(`${name(driverId)}'s contract was extended to ${extendTo}.`, (draft) => {
                  for (const c of driverContracts) extendContract(draft, c.id, extendTo);
                })
              }
            >
              Extend
            </button>
            <button
              className="danger"
              disabled={driverContracts.some((c) => c.role === 'race')}
              title={driverContracts.some((c) => c.role === 'race') ? 'Race drivers must be replaced, not released, so the team keeps two cars.' : undefined}
              onClick={() => void edit(`${name(driverId)} was released.`, (draft) => releaseDriver(draft, driverId))}
            >
              Release
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

function WeatherEditor({ game }: { game: GameState }) {
  const edit = useGame((s) => s.edit);
  const upcoming = game.calendar.slice(game.nextRound);
  if (upcoming.length === 0) return <p className="faint">No rounds left this season.</p>;
  return (
    <table className="timing" style={{ maxWidth: 560 }}>
      <tbody>
        {upcoming.map((round) => (
          <tr key={round.round}>
            <td className="pos">{round.round}</td>
            <td>{round.name}</td>
            <td className="r">
              <select
                value={game.weatherOverrides[round.round] ?? 'natural'}
                onChange={(e) => {
                  const value = e.target.value;
                  void edit(`Weather for the ${round.name} set to ${value}.`, (draft) => {
                    if (value === 'dry' || value === 'wet') draft.weatherOverrides[round.round] = value;
                    else delete draft.weatherOverrides[round.round];
                  });
                }}
              >
                <option value="natural">Natural</option>
                <option value="dry">Force dry</option>
                <option value="wet">Force wet</option>
              </select>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function GodModePage() {
  const game = useOpenGame();
  const [tab, setTab] = useState<Tab>('driver');
  const drivers = Object.values(game.drivers).filter((d) => d.status !== 'retired').sort((a, b) => a.lastName.localeCompare(b.lastName));
  const teams = Object.values(game.teams).filter((t) => t.active);
  const [driverId, setDriverId] = useState(drivers[0]?.id ?? '');
  const [teamId, setTeamId] = useState(teams[0]?.id ?? '');
  const driver = game.drivers[driverId];
  const team = game.teams[teamId];

  if (!godModeOpen(game)) {
    return (
      <p className="empty">
        God mode is off in this save. <Link to="/game/hq">Switch it on from {game.mode === 'manager' ? 'Team HQ' : 'My career'}</Link>.
      </p>
    );
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>God mode</h1>
          <p className="meta">Every change is logged in the news feed</p>
        </div>
      </div>
      <div className="tabs" role="tablist">
        {([['driver', 'Driver ratings'], ['add', 'Add a driver'], ['team', 'Cars and teams'], ['roster', 'Seats and contracts'], ['weather', 'Weather']] as const).map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>

      {tab === 'driver' && (
        <div className="stack">
          <label className="field" style={{ maxWidth: 360 }}>
            <span>Driver</span>
            <select value={driverId} onChange={(e) => setDriverId(e.target.value)}>
              {drivers.map((d) => <option key={d.id} value={d.id}>{d.lastName}, {d.firstName}</option>)}
            </select>
          </label>
          {driver && <DriverEditor key={`${driver.id}-${game.news.length}`} game={game} driver={driver} />}
        </div>
      )}
      {tab === 'team' && (
        <div className="stack">
          <label className="field" style={{ maxWidth: 360 }}>
            <span>Team</span>
            <select value={teamId} onChange={(e) => setTeamId(e.target.value)}>
              {teams.map((t) => <option key={t.id} value={t.id}>{t.shortName}</option>)}
            </select>
          </label>
          {team && <TeamEditor key={`${team.id}-${game.news.length}`} game={game} team={team} />}
        </div>
      )}
      {tab === 'add' && <AddDriverForm game={game} />}
      {tab === 'roster' && <RosterEditor game={game} />}
      {tab === 'weather' && <WeatherEditor game={game} />}
    </>
  );
}
