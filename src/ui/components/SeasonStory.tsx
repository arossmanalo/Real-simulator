import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { objectiveProgress } from '../../sim/careerObjectives';
import { activeContracts } from '../../sim/entrants';
import { constructorStandings, driverStandings } from '../../sim/standings';
import type { Contract, GameState, NewsItem } from '../../sim/types';
import { ordinal } from '../format';
import { confidenceStanding } from './CareerObjectives';
import { NewsFeed } from './NewsFeed';
import { DriverLink, TeamLink } from './links';

const MARKET_KINDS: NewsItem['kind'][] = ['contract', 'transfer', 'drop', 'retirement', 'rookie'];

function dealFor(game: GameState, driverId: string, year: number): Contract | undefined {
  const deals = game.contracts.filter((c) => c.driverId === driverId && c.startYear <= year && c.endYear >= year);
  return deals.find((c) => c.role === 'race') ?? deals[0];
}

function dealText(game: GameState, deal: Contract | undefined, year: number): string {
  if (!deal) return `No seat for ${year} yet`;
  const team = game.teams[deal.teamId]?.shortName ?? deal.teamId;
  const role = deal.role === 'race' ? 'race seat' : 'reserve';
  return `${team}, ${role}${deal.endYear > year ? ` to the end of ${deal.endYear}` : ` for ${year}`}`;
}

/** The player's own season at its end: where they finished, what the team asked, and what comes next. */
export function SeasonVerdict({ game }: { game: GameState }) {
  if (game.mode === 'career' && game.career) {
    const career = game.career;
    const id = career.driverId;
    const table = driverStandings(game.results);
    const index = table.findIndex((row) => row.id === id);
    const points = table[index]?.points ?? 0;
    const finishes = game.results.flatMap((w) => w.race.entries.filter((e) => e.driverId === id));
    const wins = finishes.filter((e) => e.status === 'finished' && e.position === 1).length;
    const podiums = finishes.filter((e) => e.status === 'finished' && e.position <= 3).length;
    const targets = career.targets && career.targets.year === game.year ? career.targets : null;
    const progress = targets ? objectiveProgress(game, targets, id) : [];
    const met = progress.filter((p) => p.status === 'met').length;
    const confidence = career.confidence;
    return (
      <section className="verdict" aria-labelledby="verdict-title">
        <h2 id="verdict-title">Your {game.year}</h2>
        <div className="statline">
          <div><p className="label">Finished</p><p className="value num">{index >= 0 && points > 0 ? ordinal(index + 1) : '–'}</p></div>
          <div><p className="label">Points</p><p className="value num">{points}</p></div>
          <div><p className="label">Podiums</p><p className="value num">{podiums}</p></div>
          <div><p className="label">Wins</p><p className="value num">{wins}</p></div>
          {progress.length > 0 && (
            <div><p className="label">Objectives met</p><p className="value num">{met}/{progress.length}</p></div>
          )}
        </div>
        {confidence !== undefined && targets && !career.retirement && (
          <p>Team confidence ends at {Math.round(confidence)}: {confidenceStanding(confidence).text}.</p>
        )}
        {career.retirement ? (
          <p>
            Your last season. You retire this winter
            {career.retirement === 'manager' ? ' and move into the team principal\'s office' : ' and watch the sport carry on'}.
            {' '}<Link to="/game/hq">Change your mind in My career</Link> before you start {game.year + 1}.
          </p>
        ) : (
          <p>
            {game.year + 1}: {dealText(game, dealFor(game, id, game.year + 1), game.year + 1)}.
            {career.offers.length > 0 && (
              <>
                {' '}
                <Link to="/game/hq">
                  {career.offers.length} offer{career.offers.length === 1 ? '' : 's'} waiting in My career
                </Link>
                .
              </>
            )}
          </p>
        )}
      </section>
    );
  }

  if (game.mode === 'manager' && game.manager) {
    const manager = game.manager;
    const team = manager.teamId;
    if (!team) return null;
    const place = constructorStandings(game.results).findIndex((row) => row.id === team) + 1;
    const target = manager.expectedPosition;
    return (
      <section className="verdict" aria-labelledby="verdict-title">
        <h2 id="verdict-title">Your {game.year}</h2>
        <div className="statline">
          <div><p className="label">Finished</p><p className="value num">{place > 0 ? ordinal(place) : '–'}</p></div>
          <div><p className="label">Board target</p><p className="value num">{target ? ordinal(target) : '–'}</p></div>
          <div><p className="label">Board confidence</p><p className="value num">{Math.round(manager.confidence)}</p></div>
        </div>
        {target && place > 0 && (
          <p>
            {place <= target
              ? `The board asked for ${ordinal(target)} and you delivered.`
              : `The board asked for ${ordinal(target)}; you finished ${place - target} place${place - target === 1 ? '' : 's'} short.`}
          </p>
        )}
      </section>
    );
  }
  return null;
}

/** What the winter just did, shown on home until the first weekend of the new season runs. */
export function WinterRecap({ game }: { game: GameState }) {
  const last = game.history[game.history.length - 1];
  if (!last || last.year !== game.year - 1 || game.results.length > 0 || game.weekend) return null;
  const winter = game.news.filter((n) => n.year === last.year && n.round > last.winners.length);
  const market = winter.filter((n) => MARKET_KINDS.includes(n.kind));

  let heading = `The ${last.year}–${game.year} winter`;
  let mine: NewsItem[] = [];
  let summary: ReactNode = null;
  if (game.mode === 'career' && game.career) {
    const id = game.career.driverId;
    const deal = dealFor(game, id, game.year);
    const teammate = deal?.role === 'race'
      ? activeContracts(game, 'race').find((c) => c.teamId === deal.teamId && c.driverId !== id)
      : undefined;
    const number = game.drivers[id]?.number;
    heading = `Your ${game.year}`;
    mine = winter.filter((n) => n.driverIds.includes(id));
    summary = (
      <p>
        {deal ? <><TeamLink game={game} id={deal.teamId} />, {deal.role === 'race' ? 'race seat' : 'reserve'}</> : 'No seat'}
        {deal && deal.endYear > game.year ? ` to the end of ${deal.endYear}` : ''}
        {teammate && <>, alongside <DriverLink game={game} id={teammate.driverId} /></>}
        {number !== undefined && deal?.role === 'race' ? `, car ${number}` : ''}.
      </p>
    );
  } else if (game.mode === 'watch') {
    const count = (kind: NewsItem['kind']) => market.filter((n) => n.kind === kind).length;
    const parts = [
      [count('transfer'), 'transfer', 'transfers'],
      [count('contract'), 'new contract', 'new contracts'],
      [count('retirement'), 'retirement', 'retirements'],
      [count('rookie'), 'rookie', 'rookies'],
    ] as const;
    const said = parts.filter(([n]) => n > 0).map(([n, one, many]) => `${n} ${n === 1 ? one : many}`);
    summary = <p>{said.length > 0 ? `Over the winter: ${said.join(', ')}.` : 'A quiet winter: nobody moved.'}</p>;
  } else if (game.mode === 'manager' && game.manager?.teamId) {
    const team = game.manager.teamId;
    const drivers = activeContracts(game, 'race').filter((c) => c.teamId === team);
    heading = `${game.teams[team]?.shortName ?? team} for ${game.year}`;
    mine = winter.filter((n) => n.teamIds.includes(team));
    summary = (
      <p>
        Race drivers:{' '}
        {drivers.map((c, i) => (
          <span key={c.driverId}>{i > 0 && ' and '}<DriverLink game={game} id={c.driverId} /></span>
        ))}
        {drivers.length === 0 && 'none signed'}.
      </p>
    );
  }

  return (
    <section className="winter" aria-labelledby="winter-title">
      <div className="section-title">
        <h2 id="winter-title">{heading}</h2>
        <Link to="/game/news?filter=market">Driver market ({market.length})</Link>
      </div>
      {summary}
      {mine.length > 0 && <NewsFeed game={game} items={mine.slice(-6).reverse()} />}
    </section>
  );
}
