import { useEffect, useRef } from 'react';
import { PROMOTION_FROM_ROUND } from '../../sim/careerMode';
import { DROP_CONFIDENCE, EXTENSION_CONFIDENCE } from '../../sim/careerObjectives';
import { SACKING_CONFIDENCE } from '../../sim/manager';
import { CAR_LABELS } from '../labels';

const TERMS: { term: string; text: string }[] = [
  {
    term: 'Overall',
    text: 'A weighted mix of a driver’s ratings. Pace counts most, then racecraft, consistency and qualifying.',
  },
  {
    term: 'Ceiling',
    text: 'How far a driver’s ratings can grow. Young drivers grow towards it until their peak age, then decline at their own rate.',
  },
  {
    term: 'Car ratings',
    text: `${Object.values(CAR_LABELS).join(', ')}. Each circuit weighs them differently, so the order changes from a power track to a street circuit. Power comes from the engine supplier.`,
  },
  {
    term: 'Regulation reset',
    text: 'In 2017, 2022 and 2026, then every five years, cars are partly rebuilt around each team’s strength. Teams that move work to the new car early start it better.',
  },
  {
    term: 'Team confidence',
    text: `Career mode. It moves every weekend with your results against the team’s objectives. From ${EXTENSION_CONFIDENCE} the team offers to extend your deal; below ${DROP_CONFIDENCE} it may drop you mid-season.`,
  },
  {
    term: 'Board confidence',
    text: `Team manager mode. The board judges your finish against its target at the end of each season; below ${SACKING_CONFIDENCE} after your first season you are sacked.`,
  },
  {
    term: 'Call-up',
    text: `From round ${PROMOTION_FROM_ROUND}, a better team whose driver is struggling may offer you their seat for the next race. You answer between weekends.`,
  },
  {
    term: 'Number-one status',
    text: 'Priority on strategy and new parts over your teammate, and the team orders them to let you by. A release clause lets a better team buy you out.',
  },
  {
    term: 'Team orders',
    text: 'From half distance the team may tell one driver to let the other by: the number-one driver, or else whoever has more points. Obeying keeps the team on side; ignoring keeps the place but costs team confidence and your teammate\'s goodwill.',
  },
  {
    term: 'Reputation',
    text: 'How the paddock rates you. Wins, podiums and poles raise it, crashes lower it, and it raises what teams offer. Your answers to the press move it too.',
  },
];

const KEYS: { keys: string; text: string }[] = [
  { keys: 'N', text: 'Go to the next race weekend' },
  { keys: 'Space', text: 'Play or pause a replay' },
  { keys: '← →', text: 'Previous or next lap in a replay' },
  { keys: '?', text: 'Open this sheet' },
];

/** The words the game uses and its keyboard shortcuts, in a sheet opened from the rail or with "?". */
export function HelpSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);

  return (
    <dialog ref={dialog} className="help-sheet" aria-labelledby="help-title" onClose={onClose}>
      <div className="sheet-head">
        <h2 id="help-title">How Paddock works</h2>
        <button onClick={onClose}>Close</button>
      </div>
      <dl className="glossary">
        {TERMS.map(({ term, text }) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
      <h3>Keyboard</h3>
      <dl className="glossary keys">
        {KEYS.map(({ keys, text }) => (
          <div key={keys}>
            <dt><kbd>{keys}</kbd></dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
    </dialog>
  );
}
