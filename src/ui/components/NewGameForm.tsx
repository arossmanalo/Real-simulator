import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SEASONS, startableYears } from '../../data/seasons';
import {
  CAREER_MAX_AGE,
  CAREER_MIN_AGE,
  careerStartingTeams,
  rookieSpec,
  TALENT_POTENTIAL,
  type TalentLevel,
} from '../../sim/careerMode';
import { customDriverProblems } from '../../sim/customDriver';
import { expectedPositions } from '../../sim/manager';
import { createNewGame } from '../../sim/newGame';
import type { ModeSetup } from '../../sim/startGame';
import type { GameMode } from '../../sim/types';
import { ordinal } from '../format';
import { useGame } from '../store';

const MODE_LABELS: Record<GameMode, string> = {
  watch: 'Watch: the AI runs every team',
  manager: 'Team manager: run one team',
  career: 'Career: race as your own driver',
};

const MODE_NOTES: Record<GameMode, string> = {
  watch: 'Simulate and watch. God mode lets you change anything.',
  manager:
    'You sign drivers, pick upgrades, hire staff and give race instructions. The board sets a target each season and can sack you; other teams may then offer you a job.',
  career:
    'Your driver starts at one of the slowest teams or as a junior. Choose a training focus each winter, give race instructions and take contract offers.',
};

const TALENT_LABELS: Record<TalentLevel, string> = {
  prodigy: 'Prodigy',
  strong: 'Strong',
  solid: 'Solid',
};

const MODES: GameMode[] = ['watch', 'manager', 'career'];
const TALENTS: TalentLevel[] = ['prodigy', 'strong', 'solid'];

export function NewGameForm() {
  const years = startableYears();
  const [year, setYear] = useState(years[years.length - 1] ?? 2026);
  const [seed, setSeed] = useState(() => Math.random().toString(36).slice(2, 8));
  const [name, setName] = useState('');
  const [mode, setMode] = useState<GameMode>('watch');
  const [managerName, setManagerName] = useState('');
  const [teamId, setTeamId] = useState('');
  const [driver, setDriver] = useState({ firstName: '', lastName: '', nationality: '', age: 18 });
  const [talent, setTalent] = useState<TalentLevel>('strong');
  const [careerTeam, setCareerTeam] = useState('');
  const navigate = useNavigate();
  const start = useGame((s) => s.start);
  const busy = useGame((s) => s.busy);

  // A throwaway game for the chosen year, to list its teams and their expected order.
  const preview = useMemo(
    () => createNewGame({ startYear: year, seedText: 'preview', name: '', id: 'preview', createdAt: '' }),
    [year],
  );
  const expected = useMemo(() => expectedPositions(preview), [preview]);
  const teams = useMemo(
    () => Object.values(preview.teams).filter((t) => t.active).sort((a, b) => (expected.get(a.id) ?? 0) - (expected.get(b.id) ?? 0)),
    [preview, expected],
  );
  const careerTeams = useMemo(() => careerStartingTeams(preview), [preview]);
  const chosenTeam = teams.some((t) => t.id === teamId) ? teamId : (teams[0]?.id ?? '');
  const chosenCareerTeam = careerTeam === 'junior' || careerTeams.some((t) => t.id === careerTeam) ? careerTeam : (careerTeams[0]?.id ?? 'junior');

  const careerAgeOk = Number.isInteger(driver.age) && driver.age >= CAREER_MIN_AGE && driver.age <= CAREER_MAX_AGE;
  const problems =
    mode !== 'career'
      ? []
      : [
          ...customDriverProblems(rookieSpec({ ...driver, talent, startTeamId: null })).filter((p) => !p.startsWith('Age')),
          ...(careerAgeOk ? [] : [`Age must be a whole number from ${CAREER_MIN_AGE} to ${CAREER_MAX_AGE}.`]),
        ];

  const setup = (): ModeSetup => {
    if (mode === 'manager') return { mode, managerName, teamId: chosenTeam };
    if (mode === 'career') {
      return {
        mode,
        career: {
          firstName: driver.firstName.trim(),
          lastName: driver.lastName.trim(),
          nationality: driver.nationality.trim().toUpperCase(),
          age: driver.age,
          talent,
          startTeamId: chosenCareerTeam === 'junior' ? null : chosenCareerTeam,
        },
      };
    }
    return { mode: 'watch' };
  };

  const season = SEASONS[year];

  return (
    <form
      className="stack"
      onSubmit={(event) => {
        event.preventDefault();
        if (problems.length > 0) return;
        void start({ startYear: year, seedText: seed, name: name.trim() || `${year} start` }, setup()).then(() => {
          if (useGame.getState().game) navigate(mode === 'watch' ? '/game' : '/game/hq');
        });
      }}
    >
      <div className="toolbar">
        <label className="field">
          <span>Starting season</span>
          <select value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {years.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Mode</span>
          <select value={mode} onChange={(e) => setMode(MODES.find((m) => m === e.target.value) ?? 'watch')}>
            {MODES.map((m) => (
              <option key={m} value={m}>{MODE_LABELS[m]}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Save name</span>
          <input value={name} placeholder={`${year} start`} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="field">
          <span>Seed (same seed, same story)</span>
          <input value={seed} onChange={(e) => setSeed(e.target.value)} required />
        </label>
      </div>
      <p className="dim" style={{ maxWidth: '70ch', fontSize: 'var(--text-sm)' }}>{MODE_NOTES[mode]} The mode cannot be changed later.</p>

      {mode === 'manager' && (
        <div className="toolbar">
          <label className="field">
            <span>Your name</span>
            <input value={managerName} placeholder="Team principal" onChange={(e) => setManagerName(e.target.value)} />
          </label>
          <label className="field">
            <span>Team</span>
            <select value={chosenTeam} onChange={(e) => setTeamId(e.target.value)}>
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} (expected {ordinal(expected.get(t.id) ?? 0)})
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {mode === 'career' && (
        <div className="stack" style={{ gap: 'var(--s-3)' }}>
          <div className="toolbar">
            <label className="field">
              <span>First name</span>
              <input value={driver.firstName} onChange={(e) => setDriver({ ...driver, firstName: e.target.value })} />
            </label>
            <label className="field">
              <span>Last name</span>
              <input value={driver.lastName} onChange={(e) => setDriver({ ...driver, lastName: e.target.value })} />
            </label>
            <label className="field">
              <span>Nationality (3 letters)</span>
              <input value={driver.nationality} maxLength={3} placeholder="GBR" onChange={(e) => setDriver({ ...driver, nationality: e.target.value })} />
            </label>
            <label className="field">
              <span>Age ({CAREER_MIN_AGE}–{CAREER_MAX_AGE})</span>
              <input
                type="number"
                min={CAREER_MIN_AGE}
                max={CAREER_MAX_AGE}
                value={driver.age}
                onChange={(e) => setDriver({ ...driver, age: Number(e.target.value) })}
              />
            </label>
          </div>
          <div className="toolbar">
            <label className="field">
              <span>Talent</span>
              <select value={talent} onChange={(e) => setTalent(TALENTS.find((t) => t === e.target.value) ?? 'strong')}>
                {TALENTS.map((t) => (
                  <option key={t} value={t}>{TALENT_LABELS[t]} (potential {TALENT_POTENTIAL[t]})</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Start</span>
              <select value={chosenCareerTeam} onChange={(e) => setCareerTeam(e.target.value)}>
                {careerTeams.map((t) => (
                  <option key={t.id} value={t.id}>Race seat at {t.name}</option>
                ))}
                <option value="junior">Junior: race in F3 or F2 and earn a superlicence</option>
              </select>
            </label>
          </div>
          {problems.length > 0 && (driver.firstName || driver.lastName || driver.nationality) && (
            <ul className="dim" style={{ fontSize: 'var(--text-sm)' }}>
              {problems.map((p) => <li key={p}>{p}</li>)}
            </ul>
          )}
        </div>
      )}

      <div>
        <button className="primary" type="submit" disabled={busy || problems.length > 0}>Start in {year}</button>
      </div>
      {season && (
        <p className="faint" style={{ fontSize: 'var(--text-sm)' }}>
          {season.teams.length} teams, {season.calendar.length} rounds,{' '}
          {season.calendar.filter((r) => r[2]).length} sprint weekends.
        </p>
      )}
    </form>
  );
}
