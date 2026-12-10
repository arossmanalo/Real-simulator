import { Link } from 'react-router-dom';
import {
  acceptCareerOffer,
  ALL_ROUND_SKILLS,
  declineCareerOffer,
  mustAnswerOffers,
  PROMOTION_FROM_ROUND,
  summerBreakRound,
  setTrainingFocus,
  TRAINING_GAIN,
  TRAINING_HEADROOM,
} from '../../sim/careerMode';
import { activeContracts } from '../../sim/entrants';
import { ageInSeason, overall } from '../../sim/ratings';
import { isSeasonComplete } from '../../sim/season';
import { driverStandings } from '../../sim/standings';
import { DRIVER_STAT_KEYS, type CareerState, type GameState, type TrainableStat } from '../../sim/types';
import { CareerObjectives } from '../components/CareerObjectives';
import { NewsFeed } from '../components/NewsFeed';
import { RaceCallsPanel } from '../components/RaceCallsPanel';
import { TeamLink } from '../components/links';
import { StatBars } from '../components/StatBars';
import { money, ordinal } from '../format';
import { DRIVER_STAT_LABELS, STATUS_LABELS } from '../labels';
import { useGame } from '../store';

const TRAINABLE: TrainableStat[] = DRIVER_STAT_KEYS.filter((k): k is TrainableStat => k !== 'experience');

export function CareerPage({ game, career }: { game: GameState; career: CareerState }) {
  const act = useGame((s) => s.act);
  const busy = useGame((s) => s.busy);
  const driver = game.drivers[career.driverId];
  if (!driver) return <div className="notice">Your driver is missing from this save.</div>;

  const contracts = activeContracts(game).filter((c) => c.driverId === driver.id);
  const seat = contracts.find((c) => c.role === 'race');
  const reserve = contracts.find((c) => c.role === 'reserve');
  const nextYear = game.year + 1;
  const nextDeal = game.contracts.find((c) => c.driverId === driver.id && c.startYear <= nextYear && c.endYear >= nextYear);
  const standings = driverStandings(game.results);
  const position = standings.findIndex((r) => r.id === driver.id) + 1;
  const points = standings.find((r) => r.id === driver.id)?.points ?? 0;
  const done = isSeasonComplete(game);
  const latest = game.news.filter((n) => n.driverIds.includes(driver.id)).slice(-6).reverse();

  return (
    <div className="stack">
      <header className="page-head" style={{ marginBottom: 0 }}>
        <div>
          <p className="label">Career · {STATUS_LABELS[driver.status]}</p>
          <h1>
            <Link to={`/game/drivers/${driver.id}`}>{driver.firstName} {driver.lastName}</Link>
          </h1>
          <p className="dim">
            {seat ? <>Race driver for <TeamLink game={game} id={seat.teamId} /></> : reserve ? <>Reserve for <TeamLink game={game} id={reserve.teamId} /></> : 'No race seat this season'}
          </p>
        </div>
      </header>

      <div className="statline">
        <div><p className="label">Age</p><p className="value num">{ageInSeason(driver, game.year)}</p></div>
        <div><p className="label">Overall</p><p className="value num">{overall(driver)}</p></div>
        <div><p className="label">Ceiling</p><p className="value num">{driver.hidden.potential}</p></div>
        <div><p className="label">{game.year} position</p><p className="value num">{position > 0 && points > 0 ? ordinal(position) : '–'}</p></div>
        <div><p className="label">Points</p><p className="value num">{points}</p></div>
      </div>

      <section>
        <h2>Team objectives</h2>
        <CareerObjectives game={game} career={career} />
      </section>

      <section>
        <h2>Contract offers</h2>
        {career.offers.length === 0 ? (
          <p className="dim" style={{ maxWidth: '70ch' }}>
            {!done && `From round ${PROMOTION_FROM_ROUND}, a better team whose driver is struggling may call you up mid-season if you are outperforming them; with a race seat, you need to be beating your teammate to be noticed. From the summer break (after round ${summerBreakRound(game)}), teams with a seat open for next season start making offers, and may withdraw them if your form drops.`}
            {done && nextDeal && `No offers on the table. You stay with ${game.teams[nextDeal.teamId]?.name ?? nextDeal.teamId} in ${nextYear}.`}
            {done && !nextDeal && `No offers on the table. You will be without a seat in ${nextYear}; teams can still call during the season if a seat opens.`}
            {!done && nextDeal && ` You are signed for ${nextYear} with ${game.teams[nextDeal.teamId]?.name ?? nextDeal.teamId}.`}
          </p>
        ) : (
          <>
            <div className="table-wrap">
              <table className="timing">
                <thead><tr><th>Team</th><th>Role</th><th>Starts</th><th>Covers</th><th className="r">Salary</th><th /></tr></thead>
                <tbody>
                  {career.offers.map((o, i) => {
                    const now = o.replaces !== undefined;
                    const replaced = o.replaces ? game.drivers[o.replaces] : undefined;
                    return (
                      <tr key={`${o.teamId}-${o.role}-${o.replaces ?? 'next'}`}>
                        <td><TeamLink game={game} id={o.teamId} /></td>
                        <td>
                          {o.role === 'race' ? 'Race seat' : 'Reserve'}
                          {replaced && <span className="dim">, replacing {replaced.firstName} {replaced.lastName}</span>}
                        </td>
                        <td>{now ? 'Next race' : nextYear}</td>
                        <td>{now ? `Rest of ${game.year} + ${o.years} season${o.years === 1 ? '' : 's'}` : `${o.years} season${o.years === 1 ? '' : 's'}`}</td>
                        <td className="r">{money(o.salaryK)}</td>
                        <td className="r">
                          <button
                            className="primary"
                            disabled={busy || (now && game.weekend !== null)}
                            onClick={() => void act((d) => acceptCareerOffer(d, i))}
                          >
                            {now ? 'Move now' : 'Sign'}
                          </button>{' '}
                          <button className="ghost" disabled={busy} onClick={() => void act((d) => declineCareerOffer(d, i))}>
                            Decline
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="faint" style={{ fontSize: 'var(--text-sm)', marginTop: 'var(--s-2)' }}>
              {career.offers.some((o) => o.replaces !== undefined)
                ? 'A mid-season offer lapses after the next race, and that team waits a few races before asking again. Moving ends your current deal; the driver you replace takes your old seat.'
                : mustAnswerOffers(game)
                  ? `You have no deal for ${nextYear}. Sign one of these or decline them all to start the next season; with none signed you sit out ${nextYear} without a seat.`
                  : `Signing replaces any deal you have for ${nextYear}. A team you decline does not call again this season.`}
            </p>
          </>
        )}
      </section>

      {latest.length > 0 && (
        <section>
          <h2>Latest</h2>
          <NewsFeed game={game} items={latest} showWhen />
        </section>
      )}

      <section>
        <h2>Race instructions</h2>
        <RaceCallsPanel game={game} driverIds={seat ? [driver.id] : []} />
      </section>

      <section>
        <h2>Winter training</h2>
        <label className="field" style={{ maxWidth: 360 }}>
          <span>Focus</span>
          <select
            value={career.trainingFocus ?? ''}
            onChange={(e) => {
              const focus = TRAINABLE.find((k) => k === e.target.value) ?? null;
              void act((d) => setTrainingFocus(d, focus));
            }}
          >
            <option value="">All-round (+1 on your {ALL_ROUND_SKILLS} weakest skills)</option>
            {TRAINABLE.map((k) => (
              <option key={k} value={k}>{DRIVER_STAT_LABELS[k]} (now {Math.round(driver.stats[k])})</option>
            ))}
          </select>
        </label>
        <p className="dim" style={{ fontSize: 'var(--text-sm)', marginTop: 'var(--s-2)', maxWidth: '70ch' }}>
          Each winter the focus skill gains {TRAINING_GAIN} extra points on top of normal growth. Training
          cannot take a skill more than {TRAINING_HEADROOM} above your ceiling of {driver.hidden.potential}.
        </p>
        <div style={{ marginTop: 'var(--s-4)', maxWidth: 520 }}>
          <StatBars rows={DRIVER_STAT_KEYS.map((k) => ({ label: DRIVER_STAT_LABELS[k], value: driver.stats[k] }))} />
        </div>
      </section>
    </div>
  );
}
