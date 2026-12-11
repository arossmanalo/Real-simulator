import { useEffect, useMemo, useState } from 'react';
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
import { isAllowedNumber, MAX_NUMBER, MIN_NUMBER, takenNumbers } from '../../sim/numbers';
import type { ModeSetup } from '../../sim/startGame';
import type { GameMode } from '../../sim/types';
import { ordinal } from '../format';
import { useGame } from '../store';
import { RaceNumber } from './RaceNumber';

const MODE_LABELS: Record<GameMode, string> = {
  watch: 'Watch',
  manager: 'Team manager',
  career: 'Career',
};

const MODE_NOTES: Record<GameMode, string> = {
  watch: 'Simulate and watch. God mode lets you change anything.',
  manager:
    'You sign drivers, pick upgrades, hire staff and give race instructions. The board sets a target each season and can sack you; other teams may then offer you a job.',
  career:
    'Your driver starts at one of the slowest teams or as a junior. Plan each weekend, answer the press, negotiate contracts and train each winter.',
};

const TALENT_LABELS: Record<TalentLevel, string> = {
  prodigy: 'Prodigy',
  strong: 'Strong',
  solid: 'Solid',
};

const MODES: GameMode[] = ['watch', 'manager', 'career'];
const TALENTS: TalentLevel[] = ['prodigy', 'strong', 'solid'];

/** Pick a starting season and mode; reports the favourite team's colour for the page's livery. */
export function NewGameForm({ onFavourite }: { onFavourite?: (colour: string | null) => void }) {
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
  /** Blank lets the game pick a free number. */
  const [raceNumber, setRaceNumber] = useState('');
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
  const favourite = teams[0]?.colour ?? null;
  useEffect(() => {
    onFavourite?.(favourite);
  }, [onFavourite, favourite]);
  const chosenTeam = teams.some((t) => t.id === teamId) ? teamId : (teams[0]?.id ?? '');
  const chosenCareerTeam = careerTeam === 'junior' || careerTeams.some((t) => t.id === careerTeam) ? careerTeam : (careerTeams[0]?.id ?? 'junior');

  const careerAgeOk = Number.isInteger(driver.age) && driver.age >= CAREER_MIN_AGE && driver.age <= CAREER_MAX_AGE;
  const taken = useMemo(() => takenNumbers(preview), [preview]);
  const wantedNumber = raceNumber.trim() === '' ? undefined : Number(raceNumber);
  const numberProblem =
    wantedNumber === undefined
      ? null
      : !isAllowedNumber(wantedNumber, 'custom', year)
        ? wantedNumber === 17
          ? 'Number 17 is retired.'
          : `Race number must be a whole number from ${MIN_NUMBER} to ${MAX_NUMBER}.`
        : taken.has(wantedNumber)
          ? `Number ${wantedNumber} belongs to another driver in ${year}.`
          : null;
  const problems =
    mode !== 'career'
      ? []
      : [
          ...customDriverProblems(rookieSpec({ ...driver, talent, startTeamId: null })).filter((p) => !p.startsWith('Age')),
          ...(careerAgeOk ? [] : [`Age must be a whole number from ${CAREER_MIN_AGE} to ${CAREER_MAX_AGE}.`]),
        ];
  const reasons = [...problems, ...(mode === 'career' && numberProblem ? [numberProblem] : [])];
  const blocked = reasons.length > 0;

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
          number: wantedNumber,
        },
      };
    }
    return { mode: 'watch' };
  };

  const season = SEASONS[year];

  return (
    <form
      className="new-game"
      onSubmit={(event) => {
        event.preventDefault();
        if (blocked) return;
        void start({ startYear: year, seedText: seed, name: name.trim() || `${year} start` }, setup()).then(() => {
          if (useGame.getState().game) navigate(mode === 'watch' ? '/game' : '/game/hq');
        });
      }}
    >
      <fieldset className="choice-step">
        <legend>Starting season</legend>
        <div className="year-strip">
          {years.map((y) => (
            <label key={y}>
              <input type="radio" name="year" value={y} checked={year === y} onChange={() => setYear(y)} />
              {y}
            </label>
          ))}
        </div>
        {season && (
          <p className="dim">
            {season.teams.length} teams, {season.calendar.length} rounds,{' '}
            {season.calendar.filter((r) => r[2]).length} sprint weekends. Favourites:{' '}
            {teams.slice(0, 3).map((t) => t.shortName).join(', ')}.
          </p>
        )}
      </fieldset>

      <fieldset className="choice-step">
        <legend>How you play</legend>
        <div className="mode-choice">
          {MODES.map((m) => (
            <label key={m}>
              <input type="radio" name="mode" value={m} checked={mode === m} onChange={() => setMode(m)} />
              {MODE_LABELS[m]}
            </label>
          ))}
        </div>
        <p className="dim">
          {MODE_NOTES[mode]}{' '}
          {mode === 'career'
            ? 'When you retire your driver, you can carry on as a team principal or watch.'
            : 'The mode cannot be changed later.'}
        </p>
      </fieldset>

      <fieldset className="choice-step">
        <legend>Save</legend>
      <div className="toolbar">
        <label className="field">
          <span>Save name</span>
          <input value={name} placeholder={`${year} start`} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="field">
          <span>Seed (same seed, same story)</span>
          <input value={seed} onChange={(e) => setSeed(e.target.value)} required />
        </label>
      </div>
      </fieldset>

      {mode === 'manager' && (
        <fieldset className="choice-step">
        <legend>Your team</legend>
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
        </fieldset>
      )}

      {mode === 'career' && (
        <fieldset className="choice-step">
        <legend>Your driver</legend>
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
              <span>Nationality</span>
              <input
                value={driver.nationality}
                maxLength={3}
                aria-describedby="nationality-hint"
                onChange={(e) => setDriver({ ...driver, nationality: e.target.value })}
              />
              <span id="nationality-hint" className="field-hint">Three-letter code, such as GBR or BRA</span>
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
          <div className="number-pick">
            <label className="field">
              <span>Race number ({MIN_NUMBER}–{MAX_NUMBER}, blank for any free one)</span>
              <input
                type="number"
                inputMode="numeric"
                min={MIN_NUMBER}
                max={MAX_NUMBER}
                value={raceNumber}
                onChange={(e) => setRaceNumber(e.target.value)}
              />
            </label>
            {wantedNumber !== undefined && !numberProblem && (
              <RaceNumber
                game={preview}
                number={wantedNumber}
                teamId={chosenCareerTeam === 'junior' ? null : chosenCareerTeam}
                size="hero"
              />
            )}
          </div>
          {numberProblem && <p className="loss" role="alert">{numberProblem}</p>}
          <p className="faint">
            A number another driver races with in {year} is refused as you type. Number 1 is kept for the reigning champion.
          </p>
          <details className="taken-numbers">
            <summary>Show the {taken.size} numbers taken in {year}</summary>
            <p className="num">{[...taken].sort((a, b) => a - b).join('  ')}</p>
          </details>
        </fieldset>
      )}

      <div>
        <button
          className="primary big"
          type="submit"
          disabled={busy || blocked}
          aria-describedby={blocked ? 'start-blocked' : undefined}
        >
          {busy ? 'Building the grid…' : `Start in ${year}`}
        </button>
        {blocked && (
          <div id="start-blocked" className="start-blocked">
            <p>Before you can start:</p>
            <ul>
              {reasons.map((reason) => <li key={reason}>{reason}</li>)}
            </ul>
          </div>
        )}
      </div>
    </form>
  );
}
