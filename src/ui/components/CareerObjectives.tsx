import {
  DROP_CONFIDENCE,
  EXTENSION_CONFIDENCE,
  objectiveProgress,
  RELEASE_CONFIDENCE,
  RENEWAL_CONFIDENCE,
  type ObjectiveProgress,
  type ObjectiveStatus,
} from '../../sim/careerObjectives';
import type { CareerState, GameState } from '../../sim/types';
import { ordinal } from '../format';
import { TeamLink } from './links';

const STATUS_TEXT: Record<ObjectiveStatus, string> = {
  met: 'Met',
  onTrack: 'On track',
  behind: 'Behind',
  missed: 'Missed',
};

function percent(share: number): string {
  return `${Math.round(share * 100)}%`;
}

function describe(p: ObjectiveProgress): { goal: string; target: string; now: string } {
  const { kind, target } = p.objective;
  if (kind === 'teammate') return { goal: 'Beat your teammate', target: `${percent(target)} of races`, now: p.races > 0 ? percent(p.value) : '–' };
  if (kind === 'points') return { goal: 'Score points', target: `${target} point${target === 1 ? '' : 's'}`, now: `${p.value}` };
  if (kind === 'q3') return { goal: 'Reach Q3', target: `${target} race${target === 1 ? '' : 's'}`, now: `${p.value}` };
  return { goal: 'Finish races', target: `${target} race${target === 1 ? '' : 's'}`, now: `${p.value}` };
}

export function confidenceStanding(confidence: number): { text: string; className: string } {
  if (confidence >= EXTENSION_CONFIDENCE) return { text: 'the team wants to extend your deal', className: 'gain' };
  if (confidence >= RENEWAL_CONFIDENCE) return { text: 'your seat is safe', className: '' };
  if (confidence >= RELEASE_CONFIDENCE) return { text: 'the team will not renew an expiring deal', className: 'loss' };
  if (confidence >= DROP_CONFIDENCE) return { text: 'the team may end your deal at the end of the season', className: 'loss' };
  return { text: 'the team is looking to replace you', className: 'loss' };
}

/** The current team's objectives for the career driver and its confidence in them. */
export function CareerObjectives({ game, career }: { game: GameState; career: CareerState }) {
  const targets = career.targets;
  if (!targets || targets.year !== game.year) {
    return (
      <p className="dim" style={{ maxWidth: '70ch' }}>
        Without a race seat there are no team objectives. A team sets them when you join, from where it expects to finish.
      </p>
    );
  }
  const confidence = career.confidence ?? 0;
  const { text, className } = confidenceStanding(confidence);
  const progress = objectiveProgress(game, targets, career.driverId);
  return (
    <>
      <p style={{ maxWidth: '70ch' }}>
        <TeamLink game={game} id={targets.teamId} /> expect to finish {ordinal(targets.expectedPosition)}. Team confidence{' '}
        <strong className={`num ${className}`}>{confidence}</strong>
        <span className="dim"> / 100: {text}.</span>
      </p>
      <div className="table-wrap" style={{ marginTop: 'var(--s-3)' }}>
        <table className="timing">
          <thead><tr><th>Objective</th><th>Target</th><th className="r">Now</th><th>Status</th></tr></thead>
          <tbody>
            {progress.map((p) => {
              const { goal, target, now } = describe(p);
              const statusClass = p.status === 'met' ? 'gain' : p.status === 'behind' || p.status === 'missed' ? 'loss' : 'dim';
              return (
                <tr key={p.objective.kind}>
                  <td>{goal}</td>
                  <td>{target}</td>
                  <td className="r num">{now}</td>
                  <td className={statusClass}>{STATUS_TEXT[p.status]}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="faint" style={{ fontSize: 'var(--text-sm)', marginTop: 'var(--s-2)', maxWidth: '70ch' }}>
        Results move confidence after every race: beating your teammate counts most when you were not expected to.
        At the end of the season each objective met adds to it and each one missed takes from it.
      </p>
    </>
  );
}
