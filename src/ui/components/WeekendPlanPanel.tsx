import { DEFAULT_WEEKEND_PLAN, PRACTICE_FOCUSES, QUALIFYING_APPROACH_KEYS, setWeekendPlan } from '../../sim/careerTeam';
import { PREP_SESSIONS_COUNTED } from '../../sim/weekend/weekendPlan';
import type { CareerState, GameState, PracticeFocus, QualifyingApproach, WeekendPrep } from '../../sim/types';
import type { ReactNode } from 'react';
import { useGame } from '../store';

const FOCUS_LABELS: Record<PracticeFocus, string> = {
  balanced: 'Balanced',
  qualifying: 'Qualifying setup',
  race: 'Race setup',
  tyres: 'Tyre data',
};

const FOCUS_HINTS: Record<PracticeFocus, string> = {
  balanced: 'No gain and no cost.',
  qualifying: 'Quicker in qualifying, slower in the race.',
  race: 'Quicker in the race, slower in qualifying.',
  tyres: 'Less tyre wear in the race, slower in qualifying.',
};

const APPROACH_LABELS: Record<QualifyingApproach, string> = {
  safe: 'Safe',
  normal: 'Normal',
  risky: 'Risky',
};

const APPROACH_HINTS: Record<QualifyingApproach, string> = {
  safe: 'Steadier laps, a fraction slower. Pays off in the wet.',
  normal: 'Best of two runs in each part of qualifying.',
  risky: 'One lap on the limit. Quicker, but a mistake on it sticks.',
};

const PREP_NAMES: Record<keyof WeekendPrep, string> = { qualifying: 'qualifying setup', race: 'race setup', tyres: 'tyre data' };
const PREP_KEYS: (keyof WeekendPrep)[] = ['qualifying', 'race', 'tyres'];

function prepText(prep: WeekendPrep | undefined): string {
  const parts = PREP_KEYS.flatMap((focus) => {
    const n = prep?.[focus] ?? 0;
    return n > 0 ? [`${n} ${n === 1 ? 'session' : 'sessions'} on ${PREP_NAMES[focus]}`] : [];
  });
  return parts.length > 0 ? `So far this weekend: ${parts.join(', ')}.` : 'No practice work banked this weekend yet.';
}

/** The career driver's practice focus and qualifying approach; both stay set until changed. */
export function WeekendPlanPanel({ game, career, children }: { game: GameState; career: CareerState; children?: ReactNode }) {
  const act = useGame((s) => s.act);
  const busy = useGame((s) => s.busy);
  const plan = career.weekendPlan ?? DEFAULT_WEEKEND_PLAN;
  const prep = game.weekend?.prep?.[career.driverId];

  return (
    <div className="stack" style={{ gap: 'var(--s-3)' }}>
      <div className="plan-grid">
        <label className="field">
          <span>Practice focus</span>
          <select
            value={plan.practice}
            disabled={busy}
            onChange={(e) => {
              const practice = PRACTICE_FOCUSES.find((f) => f === e.target.value) ?? 'balanced';
              void act((draft) => setWeekendPlan(draft, { ...plan, practice }));
            }}
          >
            {PRACTICE_FOCUSES.map((f) => <option key={f} value={f}>{FOCUS_LABELS[f]}</option>)}
          </select>
          <span className="field-hint">{FOCUS_HINTS[plan.practice]}</span>
        </label>
        <label className="field">
          <span>Qualifying lap</span>
          <select
            value={plan.qualifying}
            disabled={busy}
            onChange={(e) => {
              const qualifying = QUALIFYING_APPROACH_KEYS.find((a) => a === e.target.value) ?? 'normal';
              void act((draft) => setWeekendPlan(draft, { ...plan, qualifying }));
            }}
          >
            {QUALIFYING_APPROACH_KEYS.map((a) => <option key={a} value={a}>{APPROACH_LABELS[a]}</option>)}
          </select>
          <span className="field-hint">{APPROACH_HINTS[plan.qualifying]}</span>
        </label>
        {children}
      </div>
      <p className="faint" style={{ fontSize: 'var(--text-sm)' }}>
        These stay set for every weekend until you change them. Each practice session you run counts, up to{' '}
        {PREP_SESSIONS_COUNTED}; a skipped one earns nothing.
        {game.weekend ? ` ${prepText(prep)}` : ''}
      </p>
    </div>
  );
}
