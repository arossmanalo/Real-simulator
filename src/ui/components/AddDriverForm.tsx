import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  addCustomDriver,
  customDriverProblems,
  MAX_CUSTOM_AGE,
  MIN_CUSTOM_AGE,
  type CustomDriverSpec,
  type Placement,
} from '../../sim/customDriver';
import { activeContracts } from '../../sim/entrants';
import { overallFromStats } from '../../sim/ratings';
import { Rng } from '../../sim/rng';
import { DRIVER_STAT_KEYS, type DriverStats, type GameState } from '../../sim/types';
import { DRIVER_STAT_LABELS } from '../labels';
import { useGame } from '../store';
import { NumberField } from './NumberField';

type PlacementKind = Placement['kind'];

const PLACEMENT_LABELS: Record<PlacementKind, string> = {
  junior: 'Junior (teams may promote them)',
  free: 'Free agent',
  reserve: 'Reserve driver at a team',
  race: 'Race seat at a team',
};

const PLACEMENT_KINDS: PlacementKind[] = ['junior', 'free', 'reserve', 'race'];

const STARTING_STATS: DriverStats = {
  pace: 75, qualifying: 75, racecraft: 72, defending: 72, consistency: 70, tyreManagement: 70, wet: 72, starts: 72, experience: 20,
};

/** God-mode form for designing a driver, every rating included, and placing them anywhere. */
export function AddDriverForm({ game }: { game: GameState }) {
  const edit = useGame((s) => s.edit);
  const teams = Object.values(game.teams).filter((t) => t.active);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [nationality, setNationality] = useState('');
  const [age, setAge] = useState(18);
  const [stats, setStats] = useState<DriverStats>(STARTING_STATS);
  const [allSkills, setAllSkills] = useState(75);
  const [potential, setPotential] = useState(90);
  const [peakAge, setPeakAge] = useState(28);
  const [declineRate, setDeclineRate] = useState(1.2);
  const [aggression, setAggression] = useState(55);
  const [placementKind, setPlacementKind] = useState<PlacementKind>('junior');
  const [teamId, setTeamId] = useState(teams[0]?.id ?? '');
  const [replacedId, setReplacedId] = useState('');
  const [extraYears, setExtraYears] = useState(1);
  const [added, setAdded] = useState<{ id: string; name: string } | null>(null);

  const seats = activeContracts(game, 'race').filter((c) => c.teamId === teamId);
  const replaced = seats.some((c) => c.driverId === replacedId) ? replacedId : (seats[0]?.driverId ?? '');
  const spec: CustomDriverSpec = {
    firstName,
    lastName,
    nationality,
    age,
    stats,
    hidden: { potential, peakAge, declineRate, aggression },
  };
  const problems = customDriverProblems(spec);
  const placement: Placement =
    placementKind === 'race'
      ? { kind: 'race', teamId, replacedDriverId: replaced, extraYears }
      : placementKind === 'reserve'
        ? { kind: 'reserve', teamId, extraYears }
        : { kind: placementKind };
  const name = `${firstName.trim()} ${lastName.trim()}`;
  const driverName = (id: string) => {
    const d = game.drivers[id];
    return d ? `${d.firstName} ${d.lastName}` : id;
  };

  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        if (problems.length > 0) return;
        let newId = '';
        void edit(`${name} was created (${PLACEMENT_LABELS[placementKind].toLowerCase()}).`, (draft) => {
          const rng = new Rng(draft.rngState);
          newId = addCustomDriver(draft, spec, placement, rng).id;
          draft.rngState = rng.state;
        }).then(() => {
          if (newId && useGame.getState().game?.drivers[newId]) setAdded({ id: newId, name });
        });
      }}
    >
      {added && (
        <p className="notice" role="status">
          <Link to={`/game/drivers/${added.id}`}>{added.name}</Link> was added.
        </p>
      )}
      <div>
        <p className="label">Who</p>
        <div className="toolbar" style={{ marginTop: 'var(--s-2)' }}>
          <label className="field">
            <span>First name</span>
            <input value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
          </label>
          <label className="field">
            <span>Last name</span>
            <input value={lastName} onChange={(e) => setLastName(e.target.value)} required />
          </label>
          <label className="field">
            <span>Nationality (3 letters)</span>
            <input value={nationality} maxLength={3} placeholder="GBR" onChange={(e) => setNationality(e.target.value.toUpperCase())} required />
          </label>
          <NumberField label={`Age (${MIN_CUSTOM_AGE}–${MAX_CUSTOM_AGE})`} value={age} onChange={setAge} />
        </div>
      </div>

      <div>
        <p className="label">Ratings · overall {overallFromStats(stats)}</p>
        <div className="toolbar" style={{ marginTop: 'var(--s-2)' }}>
          <NumberField label="Set every skill to" value={allSkills} onChange={setAllSkills} />
          <button
            type="button"
            onClick={() => {
              const next = { ...stats };
              for (const key of DRIVER_STAT_KEYS) if (key !== 'experience') next[key] = allSkills;
              setStats(next);
            }}
          >
            Apply to all skills
          </button>
        </div>
        <div className="toolbar" style={{ marginTop: 'var(--s-2)' }}>
          {DRIVER_STAT_KEYS.map((k) => (
            <NumberField key={k} label={DRIVER_STAT_LABELS[k]} value={stats[k]} onChange={(v) => setStats({ ...stats, [k]: v })} />
          ))}
        </div>
      </div>

      <div>
        <p className="label">Hidden ratings</p>
        <div className="toolbar" style={{ marginTop: 'var(--s-2)' }}>
          <NumberField label="Potential (ceiling)" value={potential} onChange={setPotential} />
          <NumberField label="Peak age" value={peakAge} onChange={setPeakAge} />
          <NumberField label="Decline per year" step={0.1} value={declineRate} onChange={setDeclineRate} />
          <NumberField label="Aggression" value={aggression} onChange={setAggression} />
        </div>
        <p className="faint" style={{ fontSize: 'var(--text-sm)', marginTop: 'var(--s-2)' }}>
          Young drivers grow toward their potential each winter until their peak age, then hold for three seasons and decline.
        </p>
      </div>

      <div>
        <p className="label">Where they start</p>
        <div className="toolbar" style={{ marginTop: 'var(--s-2)' }}>
          <label className="field">
            <span>Placement</span>
            <select
              value={placementKind}
              onChange={(e) => {
                const kind = PLACEMENT_KINDS.find((k) => k === e.target.value);
                if (kind) setPlacementKind(kind);
              }}
            >
              {PLACEMENT_KINDS.map((k) => <option key={k} value={k}>{PLACEMENT_LABELS[k]}</option>)}
            </select>
          </label>
          {(placementKind === 'race' || placementKind === 'reserve') && (
            <label className="field">
              <span>Team</span>
              <select value={teamId} onChange={(e) => setTeamId(e.target.value)}>
                {teams.map((t) => <option key={t.id} value={t.id}>{t.shortName}</option>)}
              </select>
            </label>
          )}
          {placementKind === 'race' && (
            <label className="field">
              <span>Replacing</span>
              <select value={replaced} onChange={(e) => setReplacedId(e.target.value)}>
                {seats.map((c) => <option key={c.driverId} value={c.driverId}>{driverName(c.driverId)}</option>)}
              </select>
            </label>
          )}
          {(placementKind === 'race' || placementKind === 'reserve') && (
            <NumberField label="Extra seasons" value={extraYears} onChange={(v) => setExtraYears(Math.max(0, Math.min(5, v)))} />
          )}
        </div>
      </div>

      {problems.length > 0 && (firstName || lastName || nationality) && (
        <ul className="faint" style={{ fontSize: 'var(--text-sm)', margin: 0 }}>
          {problems.map((p) => <li key={p}>{p}</li>)}
        </ul>
      )}
      <div>
        <button className="primary" type="submit" disabled={problems.length > 0}>
          Add {name.trim() || 'driver'}
        </button>
      </div>
    </form>
  );
}
