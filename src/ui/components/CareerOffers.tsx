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
import { isSeasonComplete } from '../../sim/season';
import type { CareerOffer, CareerState, GameState } from '../../sim/types';
import { money } from '../format';
import { useGame } from '../store';
import { TeamLink } from './links';

function seasons(n: number): string {
  return `${n} season${n === 1 ? '' : 's'}`;
}

function clauses(offer: CareerOffer): string {
  const parts = [offer.numberOne ? 'number-one status' : null, offer.releaseClause ? 'release clause' : null].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : '–';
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
        <span>Salary per season ($k)</span>
        <input
          type="number"
          min={1}
          step={1}
          value={ask.salaryK}
          onChange={(e) => setAsk({ ...ask, salaryK: Math.max(1, Math.round(Number(e.target.value) || 0)) })}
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
  const act = useGame((s) => s.act);
  const busy = useGame((s) => s.busy);
  const [talking, setTalking] = useState<number | null>(null);
  const [result, setResult] = useState<NegotiationResult | null>(null);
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
      <div className="table-wrap">
        <table className="timing">
          <thead>
            <tr><th>Team</th><th>Role</th><th>Starts</th><th>Covers</th><th className="r">Salary</th><th>Clauses</th><th /></tr>
          </thead>
          <tbody>
            {career.offers.map((o, i) => {
              const now = o.replaces !== undefined;
              const replaced = o.replaces ? game.drivers[o.replaces] : undefined;
              const key = `${o.teamId}-${o.role}-${o.replaces ?? 'next'}`;
              return (
                <tr key={key}>
                  <td><TeamLink game={game} id={o.teamId} /></td>
                  <td>
                    {o.role === 'race' ? 'Race seat' : 'Reserve'}
                    {replaced && <span className="dim">, replacing {replaced.firstName} {replaced.lastName}</span>}
                  </td>
                  <td>{now ? 'Next race' : nextYear}</td>
                  <td>{now ? `Rest of ${game.year} + ${seasons(o.years)}` : seasons(o.years)}</td>
                  <td className="r num">{money(o.salaryK)}</td>
                  <td className="dim">{clauses(o)}</td>
                  <td className="r nowrap">
                    <button
                      className="primary"
                      disabled={busy || (now && game.weekend !== null)}
                      onClick={() => void act((d) => acceptCareerOffer(d, i)).then(() => setTalking(null))}
                    >
                      {now ? 'Move now' : 'Sign'}
                    </button>{' '}
                    <button
                      disabled={busy}
                      aria-expanded={talking === i}
                      onClick={() => {
                        setResult(null);
                        setTalking(talking === i ? null : i);
                      }}
                    >
                      Negotiate
                    </button>{' '}
                    <button className="ghost" disabled={busy} onClick={() => void act((d) => declineCareerOffer(d, i)).then(() => setTalking(null))}>
                      Decline
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {result && <p role="status" className={result.outcome === 'walked' ? 'loss' : ''} style={{ marginTop: 'var(--s-2)' }}>{result.message}</p>}
      {talking !== null && career.offers[talking] && (
        <NegotiationForm
          key={`${talking}-${career.offers[talking]?.talks ?? 0}`}
          offer={career.offers[talking]}
          index={talking}
          onDone={(r) => {
            setResult(r);
            if (r?.outcome === 'walked') setTalking(null);
          }}
        />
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
