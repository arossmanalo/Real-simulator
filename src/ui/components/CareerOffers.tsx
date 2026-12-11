import { useState } from 'react';
import {
  acceptCareerOffer,
  declineCareerOffer,
  mustAnswerOffers,
  PROMOTION_FROM_ROUND,
  summerBreakRound,
} from '../../sim/careerMode';
import {
  MAX_TALKS,
  MAX_YEARS,
  MIN_YEARS,
  negotiateCareerOffer,
  type ContractAsk,
  type NegotiationResult,
} from '../../sim/careerNegotiation';
import { activeContracts } from '../../sim/entrants';
import { isSeasonComplete } from '../../sim/season';
import { constructorStandings } from '../../sim/standings';
import type { CareerOffer, CareerState, Contract, GameState } from '../../sim/types';
import { money, ordinal } from '../format';
import { liveryFor, liveryStyle } from '../livery';
import { useGame } from '../store';
import { ConfirmDialog } from './ConfirmDialog';
import { TeamLink } from './links';
import { TeamEmblem } from './TeamEmblem';

function seasons(n: number): string {
  return `${n} season${n === 1 ? '' : 's'}`;
}

function clauses(offer: CareerOffer): string {
  const parts = [offer.numberOne ? 'number-one status' : null, offer.releaseClause ? 'release clause' : null].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : '–';
}

function dealText(game: GameState, deal: Contract): string {
  const team = game.teams[deal.teamId]?.shortName ?? deal.teamId;
  const role = deal.role === 'race' ? 'race seat' : 'reserve';
  return `${team}, ${role} to the end of ${deal.endYear}, ${money(deal.salaryK)} a season`;
}

function offerText(game: GameState, offer: CareerOffer): string {
  const role = offer.role === 'race' ? 'race seat' : 'reserve';
  const from = offer.replaces !== undefined ? `from the next race, then ${seasons(offer.years)}` : `${seasons(offer.years)} from ${game.year + 1}`;
  const extras = clauses(offer);
  return `${role}, ${from}, ${money(offer.salaryK)} a season${extras === '–' ? '' : `, ${extras}`}`;
}

/** Where the offering team stands and what the move does to your pay. */
function stakesText(game: GameState, offer: CareerOffer, deal: Contract | undefined): string {
  const table = constructorStandings(game.results);
  const place = (teamId: string) => {
    const index = table.findIndex((row) => row.id === teamId);
    return index >= 0 ? ordinal(index + 1) : null;
  };
  const parts: string[] = [];
  const theirs = place(offer.teamId);
  if (theirs) {
    const team = game.teams[offer.teamId]?.shortName ?? offer.teamId;
    const yours = deal ? place(deal.teamId) : null;
    const yourTeam = deal ? game.teams[deal.teamId]?.shortName ?? deal.teamId : '';
    parts.push(`${team} are ${theirs} in the constructors' championship${yours ? ` (${yourTeam} ${yours})` : ''}`);
  }
  if (deal) {
    const change = offer.salaryK - deal.salaryK;
    parts.push(change === 0 ? 'the same pay as now' : `${change > 0 ? '+' : '−'}${money(Math.abs(change))} a season on your pay`);
  }
  return parts.length > 0 ? `${parts.join(', ')}.` : '';
}

interface Decision {
  index: number;
  take: boolean;
}

/** What signing, moving or declining an offer does, side by side with the deal it changes. */
function DecisionDialog({ game, career, decision, onClose }: {
  game: GameState;
  career: CareerState;
  decision: Decision | null;
  onClose: () => void;
}) {
  const act = useGame((s) => s.act);
  const offer = decision ? career.offers[decision.index] : undefined;
  const nextYear = game.year + 1;
  const team = offer ? game.teams[offer.teamId]?.shortName ?? offer.teamId : '';
  const now = offer?.replaces !== undefined;
  const replaced = offer?.replaces ? game.drivers[offer.replaces] : undefined;
  const current = activeContracts(game).find((c) => c.driverId === career.driverId);
  const raceSeat = current?.role === 'race';
  const nextDeal = game.contracts.find((c) => c.driverId === career.driverId && c.startYear <= nextYear && c.endYear >= nextYear);
  // A mid-season move only withdraws the other mid-season offers; a deal for next season withdraws them all.
  const withdrawn = career.offers.filter((o) => o !== offer && (!now || o.replaces !== undefined)).length;

  let title = '';
  let confirmLabel = '';
  const lines: string[] = [];
  if (offer && decision?.take) {
    title = now ? `Move to ${team} now?` : `Sign for ${team}?`;
    confirmLabel = now ? `Move to ${team}` : `Sign for ${team}`;
    lines.push(`Their offer: ${offerText(game, offer)}.`);
    const stakes = stakesText(game, offer, now ? current : nextDeal);
    if (stakes) lines.push(stakes);
    if (now) {
      if (current) {
        lines.push(`Your deal now: ${dealText(game, current)}. It ends when you move.`);
        if (replaced && raceSeat) lines.push(`${replaced.firstName} ${replaced.lastName} takes your old seat.`);
      } else {
        lines.push('You have no seat this season.');
      }
    } else {
      lines.push(nextDeal
        ? `Your deal for ${nextYear}: ${dealText(game, nextDeal)}. Signing replaces it.`
        : `You have no deal for ${nextYear} yet.`);
    }
    if (withdrawn > 0) {
      lines.push(`Your other ${withdrawn === 1 ? 'offer is' : `${withdrawn} offers are`} withdrawn when you ${now ? 'move' : 'sign'}.`);
    }
  } else if (offer) {
    title = `Turn down ${team}?`;
    confirmLabel = 'Turn it down';
    lines.push(`Their offer: ${offerText(game, offer)}.`);
    lines.push(now
      ? `${team} waits a few races before asking again.`
      : `${team} does not call again this season.`);
  }

  return (
    <ConfirmDialog
      open={offer !== undefined}
      title={title}
      confirmLabel={confirmLabel}
      cancelLabel="Think it over"
      danger={decision?.take === false}
      onConfirm={() => {
        if (!decision) return;
        onClose();
        void act((d) => (decision.take ? acceptCareerOffer(d, decision.index) : declineCareerOffer(d, decision.index)));
      }}
      onCancel={onClose}
    >
      {lines.map((line) => <p key={line}>{line}</p>)}
    </ConfirmDialog>
  );
}

function NegotiationForm({ offer, index, onDone }: { offer: CareerOffer; index: number; onDone: (r: NegotiationResult | null) => void }) {
  const act = useGame((s) => s.act);
  const busy = useGame((s) => s.busy);
  const [ask, setAsk] = useState<ContractAsk>({
    salaryK: offer.salaryK,
    years: offer.years,
    numberOne: offer.numberOne ?? false,
    releaseClause: offer.releaseClause ?? false,
  });
  // Salary is typed in millions, the unit the rest of the page shows, and kept in whole $k.
  const [salaryText, setSalaryText] = useState((offer.salaryK / 1000).toFixed(1));
  const talksLeft = MAX_TALKS - (offer.talks ?? 0);
  return (
    <form
      className="negotiation"
      onSubmit={(e) => {
        e.preventDefault();
        void act((d) => negotiateCareerOffer(d, index, ask)).then(onDone);
      }}
    >
      <label className="field">
        <span>Salary per season ($M)</span>
        <input
          type="number"
          inputMode="decimal"
          min={0.1}
          step={0.1}
          value={salaryText}
          onChange={(e) => {
            setSalaryText(e.target.value);
            setAsk({ ...ask, salaryK: Math.max(1, Math.round((Number(e.target.value) || 0) * 1000)) });
          }}
        />
      </label>
      <label className="field">
        <span>Length</span>
        <select value={ask.years} onChange={(e) => setAsk({ ...ask, years: Number(e.target.value) })}>
          {Array.from({ length: MAX_YEARS - MIN_YEARS + 1 }, (_, i) => MIN_YEARS + i).map((n) => (
            <option key={n} value={n}>{seasons(n)}</option>
          ))}
        </select>
      </label>
      <label className="check">
        <input type="checkbox" checked={ask.numberOne} onChange={(e) => setAsk({ ...ask, numberOne: e.target.checked })} />
        <span>Number-one status: priority on strategy and new parts</span>
      </label>
      <label className="check">
        <input type="checkbox" checked={ask.releaseClause} onChange={(e) => setAsk({ ...ask, releaseClause: e.target.checked })} />
        <span>Release clause: a better team can buy you out</span>
      </label>
      <div>
        <button className="primary" type="submit" disabled={busy}>Send counter-offer</button>
        <span className="faint" style={{ marginLeft: 'var(--s-3)', fontSize: 'var(--text-sm)' }}>
          {talksLeft} round{talksLeft === 1 ? '' : 's'} of talks left before the team stops listening
        </span>
      </div>
    </form>
  );
}

/** Offers on the table for the career driver, with signing, declining and talks. */
export function CareerOffers({ game, career }: { game: GameState; career: CareerState }) {
  const busy = useGame((s) => s.busy);
  const [talking, setTalking] = useState<number | null>(null);
  const [result, setResult] = useState<NegotiationResult | null>(null);
  const [decision, setDecision] = useState<Decision | null>(null);
  const nextYear = game.year + 1;
  const done = isSeasonComplete(game);
  const nextDeal = game.contracts.find((c) => c.driverId === career.driverId && c.startYear <= nextYear && c.endYear >= nextYear);
  const teamOf = (id: string) => game.teams[id]?.name ?? id;

  if (career.offers.length === 0) {
    return (
      <>
        {result && <p role="status" className="dim">{result.message}</p>}
        <p className="dim" style={{ maxWidth: '70ch' }}>
          {!done && `From round ${PROMOTION_FROM_ROUND}, a better team whose driver is struggling may call you up mid-season if you are outperforming them; with a race seat, you need to be beating your teammate to be noticed. From the summer break (after round ${summerBreakRound(game)}), teams with a seat open for next season start making offers, and may withdraw them if your form drops.`}
          {done && nextDeal && `No offers on the table. You stay with ${teamOf(nextDeal.teamId)} in ${nextYear}.`}
          {done && !nextDeal && `No offers on the table. You will be without a seat in ${nextYear}; teams can still call during the season if a seat opens.`}
          {!done && nextDeal && ` You are signed for ${nextYear} with ${teamOf(nextDeal.teamId)}.`}
        </p>
      </>
    );
  }

  return (
    <>
      <ul className="offers">
        {career.offers.map((o, i) => {
          const now = o.replaces !== undefined;
          const replaced = o.replaces ? game.drivers[o.replaces] : undefined;
          const key = `${o.teamId}-${o.role}-${o.replaces ?? 'next'}`;
          const midWeekend = now && game.weekend !== null;
          const extras = clauses(o);
          // What this offer would replace: the current deal for a call-up, next year's deal otherwise.
          const replacedDeal = now ? activeContracts(game).find((c) => c.driverId === career.driverId) : nextDeal;
          return (
            <li key={key} className="offer" style={liveryStyle(liveryFor(game.teams[o.teamId]?.colour))}>
              <div className="offer-head">
                <TeamEmblem game={game} teamId={o.teamId} />
                <h3><TeamLink game={game} id={o.teamId} /></h3>
              </div>
              <dl className="offer-terms">
                <div>
                  <dt>Role</dt>
                  <dd>
                    {o.role === 'race' ? 'Race seat' : 'Reserve'}
                    {replaced && `, replacing ${replaced.firstName} ${replaced.lastName}`}
                  </dd>
                </div>
                <div><dt>Starts</dt><dd>{now ? 'Next race' : nextYear}</dd></div>
                <div><dt>Covers</dt><dd>{now ? `Rest of ${game.year} + ${seasons(o.years)}` : seasons(o.years)}</dd></div>
                <div><dt>Salary</dt><dd className="num">{money(o.salaryK)} a season</dd></div>
                {extras !== '–' && <div><dt>Clauses</dt><dd>{extras}</dd></div>}
                <div className="offer-now">
                  <dt>Now</dt>
                  <dd>
                    {replacedDeal
                      ? `${dealText(game, replacedDeal)}${replacedDeal.salaryK === o.salaryK
                        ? ''
                        : ` (${o.salaryK > replacedDeal.salaryK ? '+' : '−'}${money(Math.abs(o.salaryK - replacedDeal.salaryK))})`}`
                      : now ? `No seat in ${game.year}` : `No deal for ${nextYear}`}
                  </dd>
                </div>
              </dl>
              <div className="button-row">
                <button
                  className="primary"
                  disabled={busy || midWeekend}
                  aria-describedby={midWeekend ? `${key}-why` : undefined}
                  onClick={() => {
                    setTalking(null);
                    setDecision({ index: i, take: true });
                  }}
                >
                  {now ? 'Move now' : 'Sign'}
                </button>
                <button
                  disabled={busy}
                  aria-expanded={talking === i}
                  onClick={() => {
                    setResult(null);
                    setTalking(talking === i ? null : i);
                  }}
                >
                  Negotiate
                </button>
                <button
                  className="ghost"
                  disabled={busy}
                  onClick={() => {
                    setTalking(null);
                    setDecision({ index: i, take: false });
                  }}
                >
                  Turn down
                </button>
              </div>
              {midWeekend && (
                <p id={`${key}-why`} className="dim">
                  You can only move between weekends, so this offer lapses when the current weekend ends.
                </p>
              )}
              {talking === i && result && (
                <p role="status" className={result.outcome === 'walked' ? 'loss' : ''}>{result.message}</p>
              )}
              {talking === i && (
                <NegotiationForm
                  key={`${i}-${o.talks ?? 0}`}
                  offer={o}
                  index={i}
                  onDone={(r) => {
                    setResult(r);
                    if (r?.outcome === 'walked') setTalking(null);
                  }}
                />
              )}
            </li>
          );
        })}
      </ul>
      <DecisionDialog game={game} career={career} decision={decision} onClose={() => setDecision(null)} />
      {talking === null && result && (
        <p role="status" className={result.outcome === 'walked' ? 'loss' : ''} style={{ marginTop: 'var(--s-2)' }}>{result.message}</p>
      )}
      <p className="faint" style={{ fontSize: 'var(--text-sm)', marginTop: 'var(--s-2)', maxWidth: '70ch' }}>
        {career.offers.some((o) => o.replaces !== undefined)
          ? 'A mid-season offer lapses after the next race, and that team waits a few races before asking again. Moving ends your current deal; the driver you replace takes your old seat.'
          : mustAnswerOffers(game)
            ? `You have no deal for ${nextYear}. Sign one of these or decline them all to start the next season; with none signed you sit out ${nextYear} without a seat.`
            : `Signing replaces any deal you have for ${nextYear}. A team you decline does not call again this season.`}{' '}
        Teams stretch further for a highly rated driver and when rival teams are offering too.
      </p>
    </>
  );
}
