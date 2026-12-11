import { answerPress, PRESS, pressQuestionText } from '../../sim/careerMedia';
import type { CareerState, GameState } from '../../sim/types';
import { useGame } from '../store';

/** The press question waiting after a race, with the answers the driver can give. */
export function PressPanel({ game, career }: { game: GameState; career: CareerState }) {
  const act = useGame((s) => s.act);
  const busy = useGame((s) => s.busy);
  const press = career.press;
  if (!press) return null;
  const round = game.calendar.find((r) => r.round === press.round);

  return (
    <div className="press" role="group" aria-labelledby="press-question">
      <p className="label">The press, after the {round?.name ?? 'last race'}</p>
      <p className="press-question" id="press-question">{pressQuestionText(game, press)}</p>
      <div className="press-answers">
        {PRESS[press.topic].answers.map((answer, i) => (
          <button key={answer.text} disabled={busy} onClick={() => void act((draft) => answerPress(draft, i))}>
            {answer.text}
          </button>
        ))}
      </div>
      <p className="faint note">
        Your answer can move team confidence, your reputation and your teammate's view of you. Leave it and the question
        lapses after a couple of races.
      </p>
    </div>
  );
}
