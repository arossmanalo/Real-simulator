import { useMemo, useState } from 'react';
import { activeContracts } from '../../sim/entrants';
import {
  acceptJobOffer,
  BUDGET_FLOOR_M,
  buyOutFeeM,
  declineJobOffers,
  hireStaff,
  MAX_NEXT_YEAR_FOCUS,
  offerContract,
  releaseForNextSeason,
  SACKING_CONFIDENCE,
  setDevelopmentFocus,
  setNextYearFocus,
  signingTargets,
  signingYear,
  staffHireCostM,
  staffHireGain,
  swapCandidates,
  swapDriverNow,
  type OfferResult,
  type StaffKind,
} from '../../sim/manager';
import { ageInSeason, overall } from '../../sim/ratings';
import { isRegulationReset } from '../../sim/rules';
import { isSeasonComplete } from '../../sim/season';
import { constructorStandings } from '../../sim/standings';
import { CAR_STAT_KEYS, type GameState, type ManagerState, type Team } from '../../sim/types';
import { NewsFeed } from '../components/NewsFeed';
import { NumberField } from '../components/NumberField';
import { RaceCallsPanel } from '../components/RaceCallsPanel';
import { DriverLink, TeamLink } from '../components/links';
import { money, ordinal } from '../format';
import { CAR_LABELS } from '../labels';
import { useGame } from '../store';

const UPGRADE_AREAS = CAR_STAT_KEYS.filter((k) => k !== 'pitCrew');

function Result({ result }: { result: OfferResult | null }) {
  if (!result) return null;
  return <p role="status" className={result.accepted ? '' : 'dim'}>{result.message}</p>;
}

function JobOffers({ game, manager }: { game: GameState; manager: ManagerState }) {
  const act = useGame((s) => s.act);
  if (manager.offers.length === 0) return null;
  return (
    <section>
      <h2>Job offers</h2>
      <div className="table-wrap">
        <table className="timing">
          <thead><tr><th>Team</th><th className="r">Reputation</th><th /></tr></thead>
          <tbody>
            {manager.offers.map((id) => (
              <tr key={id}>
                <td><TeamLink game={game} id={id} /></td>
                <td className="r">{game.teams[id]?.reputation ?? '–'}</td>
                <td className="r">
                  <button className="primary" onClick={() => void act((d) => acceptJobOffer(d, id))}>Take the job</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button className="ghost" style={{ marginTop: 'var(--s-2)' }} onClick={() => void act((d) => declineJobOffers(d))}>
        Turn them all down
      </button>
    </section>
  );
}

function Board({ game, manager, team }: { game: GameState; manager: ManagerState; team: Team }) {
  const order = constructorStandings(game.results).map((r) => r.id);
  const now = order.indexOf(team.id) + 1;
  const firstSeason = game.year === manager.sinceYear;
  return (
    <section>
      <h2>The board</h2>
      <div className="statline">
        <div><p className="label">Target</p><p className="value num">{manager.expectedPosition ? ordinal(manager.expectedPosition) : '–'}</p></div>
        <div><p className="label">Now</p><p className="value num">{now > 0 ? ordinal(now) : '–'}</p></div>
        <div><p className="label">Board confidence</p><p className="value num">{Math.round(manager.confidence)}</p></div>
        <div><p className="label">Your reputation</p><p className="value num">{Math.round(manager.reputation)}</p></div>
      </div>
      <p className="dim" style={{ fontSize: 'var(--text-sm)', marginTop: 'var(--s-2)', maxWidth: '70ch' }}>
        Confidence moves by about 10 for each place you finish above or below the target.
        {firstSeason
          ? ' The board will not sack you after your first season.'
          : ` Below ${SACKING_CONFIDENCE} at the end of a season, you are sacked.`}
      </p>
    </section>
  );
}

function Development({ game, manager, team }: { game: GameState; manager: ManagerState; team: Team }) {
  const act = useGame((s) => s.act);
  const resetNext = isRegulationReset(game.year + 1);
  return (
    <section>
      <h2>Car development</h2>
      <div className="toolbar">
        <label className="field">
          <span>Upgrade focus</span>
          <select
            value={manager.devFocus ?? ''}
            onChange={(e) => {
              const area = UPGRADE_AREAS.find((k) => k === e.target.value) ?? null;
              void act((d) => setDevelopmentFocus(d, area));
            }}
          >
            <option value="">Engineers decide (weakest areas, coming tracks)</option>
            {UPGRADE_AREAS.map((k) => (
              <option key={k} value={k}>{CAR_LABELS[k]} (now {Math.round(team.car[k])})</option>
            ))}
          </select>
        </label>
        {resetNext && (
          <label className="field">
            <span>Effort on the {game.year + 1} car</span>
            <select
              value={Math.round(team.nextYearFocus * 10) / 10}
              onChange={(e) => {
                const share = Number(e.target.value);
                void act((d) => setNextYearFocus(d, share));
              }}
            >
              {[0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7].filter((v) => v <= MAX_NEXT_YEAR_FOCUS).map((v) => (
                <option key={v} value={v}>{Math.round(v * 100)}%</option>
              ))}
            </select>
          </label>
        )}
      </div>
      <p className="dim" style={{ fontSize: 'var(--text-sm)', marginTop: 'var(--s-2)', maxWidth: '70ch' }}>
        {resetNext
          ? `New rules arrive in ${game.year + 1}. Effort moved to next year's car slows this year's upgrades but raises the odds of nailing the new concept.`
          : 'Upgrades arrive between races. A focused area improves faster, but returns shrink as it nears the limit.'}
      </p>
    </section>
  );
}

function Staff({ team }: { team: Team }) {
  const act = useGame((s) => s.act);
  const [result, setResult] = useState<OfferResult | null>(null);
  const kinds: { kind: StaffKind; label: string; note: string }[] = [
    { kind: 'technical', label: 'Technical', note: 'speeds up car development' },
    { kind: 'operations', label: 'Operations', note: 'strategy and pit work' },
  ];
  return (
    <section>
      <h2>Budget and staff</h2>
      <p>Budget <strong>${team.budgetM.toFixed(1)}M</strong> <span className="dim">(cannot go below ${BUDGET_FLOOR_M}M)</span></p>
      <div className="table-wrap" style={{ marginTop: 'var(--s-2)' }}>
        <table className="timing">
          <thead><tr><th>Department</th><th className="r">Rating</th><th>Effect</th><th /></tr></thead>
          <tbody>
            {kinds.map(({ kind, label, note }) => (
              <tr key={kind}>
                <td>{label}</td>
                <td className="r">{Math.round(team.staff[kind])}</td>
                <td className="dim">{note}</td>
                <td className="r">
                  <button onClick={() => void act((d) => hireStaff(d, kind)).then(setResult)}>
                    Hire: +{staffHireGain(team, kind)} for ${staffHireCostM(team, kind)}M
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Result result={result} />
    </section>
  );
}

function NextSeasonSeats({ game, team }: { game: GameState; team: Team }) {
  const act = useGame((s) => s.act);
  const [result, setResult] = useState<OfferResult | null>(null);
  const year = signingYear(game);
  const seats = game.contracts.filter((c) => c.teamId === team.id && c.role === 'race' && c.startYear <= year && c.endYear >= year);
  return (
    <div>
      <h3>Signed for {year}</h3>
      {seats.length === 0 && <p className="dim">Nobody yet. Sign two drivers below, or the team fills the seats itself in the winter.</p>}
      <div className="stack" style={{ gap: 'var(--s-2)' }}>
        {seats.map((c) => (
          <div key={c.id}>
            <DriverLink game={game} id={c.driverId} /> <span className="dim">until {c.endYear}, {money(c.salaryK)} a year</span>{' '}
            <button className="ghost danger" onClick={() => void act((d) => releaseForNextSeason(d, c.id)).then(setResult)}>
              Release from {year} (${buyOutFeeM(c, year)}M)
            </button>
          </div>
        ))}
      </div>
      <Result result={result} />
    </div>
  );
}

function SwapNow({ game, team }: { game: GameState; team: Team }) {
  const act = useGame((s) => s.act);
  const current = activeContracts(game, 'race').filter((c) => c.teamId === team.id).map((c) => c.driverId);
  const candidates = useMemo(() => swapCandidates(game), [game]);
  const [incoming, setIncoming] = useState('');
  const [outgoing, setOutgoing] = useState('');
  const [result, setResult] = useState<OfferResult | null>(null);
  if (isSeasonComplete(game)) return null;
  const inId = candidates.some((d) => d.id === incoming) ? incoming : (candidates[0]?.id ?? '');
  const outId = current.includes(outgoing) ? outgoing : (current[0] ?? '');
  return (
    <div>
      <h3>Change a driver now</h3>
      <p className="dim" style={{ fontSize: 'var(--text-sm)' }}>A reserve or free agent takes the seat for the rest of {game.year}.</p>
      <div className="toolbar" style={{ alignItems: 'end' }}>
        <label className="field">
          <span>Bring in</span>
          <select value={inId} onChange={(e) => setIncoming(e.target.value)}>
            {candidates.slice(0, 30).map((d) => (
              <option key={d.id} value={d.id}>{d.firstName} {d.lastName} ({overall(d)})</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Replacing</span>
          <select value={outId} onChange={(e) => setOutgoing(e.target.value)}>
            {current.map((id) => {
              const d = game.drivers[id];
              return <option key={id} value={id}>{d ? `${d.firstName} ${d.lastName}` : id}</option>;
            })}
          </select>
        </label>
        <button disabled={!inId || !outId || game.weekend !== null} onClick={() => void act((d) => swapDriverNow(d, inId, outId)).then(setResult)}>
          Make the change
        </button>
      </div>
      {game.weekend && <p className="faint" style={{ fontSize: 'var(--text-sm)' }}>Finish the current weekend first.</p>}
      <Result result={result} />
    </div>
  );
}

function Signings({ game }: { game: GameState }) {
  const act = useGame((s) => s.act);
  const targets = useMemo(() => signingTargets(game).slice(0, 40), [game]);
  const [chosen, setChosen] = useState<string | null>(null);
  const [years, setYears] = useState(2);
  const [salaryM, setSalaryM] = useState(0);
  const [result, setResult] = useState<OfferResult | null>(null);
  const year = signingYear(game);
  const target = targets.find((t) => t.driver.id === chosen);

  return (
    <div>
      <h3>Sign a driver for {year}</h3>
      {target && (
        <form
          className="toolbar"
          style={{ alignItems: 'end', marginBottom: 'var(--s-3)' }}
          onSubmit={(e) => {
            e.preventDefault();
            const id = target.driver.id;
            void act((d) => offerContract(d, id, years, Math.round(salaryM * 1000))).then(setResult);
          }}
        >
          <div style={{ minWidth: 160 }}>
            <DriverLink game={game} id={target.driver.id} />
            <div className="faint" style={{ fontSize: 'var(--text-sm)' }}>
              asks {money(target.askingK)}
              {target.buyOutM > 0 && `, buy-out $${target.buyOutM}M`}
            </div>
          </div>
          <NumberField label="Years" value={years} onChange={(v) => setYears(Math.max(1, Math.min(5, Math.round(v))))} />
          <NumberField label="Salary ($M a year)" step={0.5} value={salaryM} onChange={(v) => setSalaryM(Math.max(0, v))} />
          <button className="primary" type="submit">Make the offer</button>
          <span className="faint" style={{ fontSize: 'var(--text-sm)', alignSelf: 'center' }}>
            Pay above the asking salary is paid up front from the budget.
          </span>
          <button type="button" className="ghost" onClick={() => setChosen(null)}>Cancel</button>
        </form>
      )}
      <Result result={result} />
      <div className="table-wrap">
        <table className="timing">
          <thead>
            <tr><th>Driver</th><th className="r">Age</th><th className="r">Ovr</th><th className="r">Value</th><th>{year} contract</th><th className="r">Asks</th><th /></tr>
          </thead>
          <tbody>
            {targets.map((t) => (
              <tr key={t.driver.id}>
                <td><DriverLink game={game} id={t.driver.id} /></td>
                <td className="r">{ageInSeason(t.driver, year)}</td>
                <td className="r">{overall(t.driver)}</td>
                <td className="r">{t.value}</td>
                <td>
                  {t.contractedTo ? (
                    <><TeamLink game={game} id={t.contractedTo} /> <span className="dim">buy-out ${t.buyOutM}M</span></>
                  ) : (
                    <span className="dim">out of contract</span>
                  )}
                </td>
                <td className="r">{money(t.askingK)}</td>
                <td className="r">
                  <button
                    className="ghost"
                    onClick={() => {
                      setChosen(t.driver.id);
                      setSalaryM(Math.round(t.askingK / 100) / 10);
                      setResult(null);
                    }}
                  >
                    Offer
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function TeamHqPage({ game, manager }: { game: GameState; manager: ManagerState }) {
  const team = manager.teamId ? game.teams[manager.teamId] : undefined;
  const raceDrivers = team ? activeContracts(game, 'race').filter((c) => c.teamId === team.id).map((c) => c.driverId) : [];
  const latest = game.news
    .filter((n) => n.text.includes(manager.name) || (team !== undefined && n.teamIds.includes(team.id)))
    .slice(-6)
    .reverse();

  return (
    <div className="stack">
      <header className="page-head" style={{ marginBottom: 0 }}>
        <div>
          <h1>{team ? team.name : 'Out of work'}</h1>
          <p className="meta">Team manager · {manager.name}</p>
        </div>
      </header>

      {!team && (
        <div className="notice">
          You are not running a team. Offers arrive over the winter; the better your record, the more teams call.
          Keep simulating to see who comes knocking.
        </div>
      )}
      <JobOffers game={game} manager={manager} />

      {(team || latest.length > 0) && (
        <section className="hq-group" aria-labelledby="group-season">
          <p className="group-title" id="group-season">{game.year} season</p>
          {team && (
            <>
              <Board game={game} manager={manager} team={team} />
              <section>
                <h2>Race instructions</h2>
                <RaceCallsPanel game={game} driverIds={raceDrivers} />
              </section>
              <section className="stack" style={{ gap: 'var(--s-4)' }}>
                <h2>Drivers</h2>
                <SwapNow game={game} team={team} />
                <NextSeasonSeats game={game} team={team} />
                <Signings game={game} />
              </section>
            </>
          )}
          {latest.length > 0 && (
            <section>
              <h2>Latest</h2>
              <NewsFeed game={game} items={latest} showWhen />
            </section>
          )}
        </section>
      )}

      {team && (
        <section className="hq-group" aria-labelledby="group-development">
          <p className="group-title" id="group-development">Development</p>
          <Development game={game} manager={manager} team={team} />
          <Staff team={team} />
        </section>
      )}
    </div>
  );
}
