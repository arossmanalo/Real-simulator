import { Link } from 'react-router-dom';
import {
  ALL_ROUND_SKILLS,
  setTrainingFocus,
  TRAINING_GAIN,
  TRAINING_HEADROOM,
} from '../../sim/careerMode';
import { NEUTRAL_REPUTATION, reputationLabel, reputationOf } from '../../sim/careerMedia';
import { careerEarningsK } from '../../sim/careerNegotiation';
import { activeContracts } from '../../sim/entrants';
import { ageInSeason, overall } from '../../sim/ratings';
import { driverStandings } from '../../sim/standings';
import { DRIVER_STAT_KEYS, type CareerState, type GameState, type TrainableStat } from '../../sim/types';
import { CareerObjectives } from '../components/CareerObjectives';
import { CareerOffers } from '../components/CareerOffers';
import { FeederPanel } from '../components/FeederPanel';
import { LegacyPanel } from '../components/LegacyPanel';
import { NewsFeed } from '../components/NewsFeed';
import { PressPanel } from '../components/PressPanel';
import { RaceCallFields } from '../components/RaceCallsPanel';
import { RaceNumberPanel } from '../components/RaceNumberPanel';
import { RetirementPanel } from '../components/RetirementPanel';
import { TeammatePanel } from '../components/TeammatePanel';
import { WeekendPlanPanel } from '../components/WeekendPlanPanel';
import { TeamLink } from '../components/links';
import { StatBars } from '../components/StatBars';
import { money, ordinal } from '../format';
import { DRIVER_STAT_LABELS, STATUS_LABELS } from '../labels';
import { useGame } from '../store';

const TRAINABLE: TrainableStat[] = DRIVER_STAT_KEYS.filter((k): k is TrainableStat => k !== 'experience');

export function CareerPage({ game, career }: { game: GameState; career: CareerState }) {
  const act = useGame((s) => s.act);
  const driver = game.drivers[career.driverId];
  if (!driver) return <div className="notice">Your driver is missing from this save.</div>;

  const contracts = activeContracts(game).filter((c) => c.driverId === driver.id);
  const seat = contracts.find((c) => c.role === 'race');
  const reserve = contracts.find((c) => c.role === 'reserve');
  const standings = driverStandings(game.results);
  const position = standings.findIndex((r) => r.id === driver.id) + 1;
  const points = standings.find((r) => r.id === driver.id)?.points ?? 0;
  const earningsK = careerEarningsK(game, driver.id);
  const reputation = reputationOf(game, career);
  const latest = game.news.filter((n) => n.driverIds.includes(driver.id)).slice(-6).reverse();
  const offers = (
    <section>
      <h2>Contract offers</h2>
      <CareerOffers game={game} career={career} />
    </section>
  );
  // An offer waiting for an answer is the most urgent thing here, so it goes first.
  const offersFirst = career.offers.length > 0;

  return (
    <div className="stack">
      <header className="page-head" style={{ marginBottom: 0 }}>
        <div>
          <h1>
            <Link to={`/game/drivers/${driver.id}`}>{driver.firstName} {driver.lastName}</Link>
          </h1>
          <p className="meta">
            Career ·{' '}
            {seat ? <>Race driver for <TeamLink game={game} id={seat.teamId} /></>
              : reserve ? <>Reserve for <TeamLink game={game} id={reserve.teamId} /></>
                : `${STATUS_LABELS[driver.status]}, no race seat this season`}
          </p>
        </div>
      </header>

      {offersFirst && offers}

      <section className="hq-group" aria-labelledby="group-season">
        <p className="group-title" id="group-season">{game.year} season</p>
        <div className="statline">
          <div><p className="label">Age</p><p className="value num">{ageInSeason(driver, game.year)}</p></div>
          <div><p className="label">Overall</p><p className="value num">{overall(driver)}</p></div>
          <div><p className="label">Ceiling</p><p className="value num">{driver.hidden.potential}</p></div>
          <div><p className="label">{game.year} position</p><p className="value num">{position > 0 && points > 0 ? ordinal(position) : '–'}</p></div>
          <div><p className="label">Points</p><p className="value num">{points}</p></div>
          <div><p className="label">Reputation</p><p className="value num">{reputation}</p></div>
          <div><p className="label">Career earnings</p><p className="value num">{earningsK > 0 ? money(earningsK) : '–'}</p></div>
        </div>

        {career.press && <PressPanel game={game} career={career} />}

        <p className="dim note">
          Reputation: {reputationLabel(reputation)}. It rises with wins, podiums and poles, falls with crashes, and
          raises what teams offer you. Each winter it drifts back towards {NEUTRAL_REPUTATION}.
        </p>

        <section>
          <h2>Team objectives</h2>
          <CareerObjectives game={game} career={career} />
        </section>

        {!offersFirst && offers}

        <section>
          <h2>Race weekend</h2>
          {seat ? (
            <WeekendPlanPanel game={game} career={career}>
              <RaceCallFields game={game} id={driver.id} />
            </WeekendPlanPanel>
          ) : (
            <p className="dim">No race seat right now, so there is nothing to plan.</p>
          )}
        </section>

        <section>
          <h2>Teammate</h2>
          <TeammatePanel game={game} career={career} />
        </section>

        {latest.length > 0 && (
          <section>
            <h2>Latest</h2>
            <NewsFeed game={game} items={latest} showWhen />
          </section>
        )}
      </section>

      <section className="hq-group" aria-labelledby="group-development">
        <p className="group-title" id="group-development">Your development</p>
        <RaceNumberPanel game={game} career={career} />

        <FeederPanel game={game} career={career} />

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
          <p className="dim note">
            Each winter the focus skill gains {TRAINING_GAIN} extra points on top of normal growth. Training
            cannot take a skill more than {TRAINING_HEADROOM} above your ceiling of {driver.hidden.potential}.
          </p>
          <div style={{ marginTop: 'var(--s-4)', maxWidth: 520 }}>
            <StatBars rows={DRIVER_STAT_KEYS.map((k) => ({ label: DRIVER_STAT_LABELS[k], value: driver.stats[k] }))} />
          </div>
        </section>
      </section>

      <section className="hq-group" aria-labelledby="group-legacy">
        <p className="group-title" id="group-legacy">Your legacy</p>
        <section>
          <h2>Milestones and teammates</h2>
          <LegacyPanel game={game} driver={driver} />
        </section>
        <section>
          <h2>Retirement</h2>
          <RetirementPanel game={game} career={career} />
        </section>
      </section>
    </div>
  );
}
