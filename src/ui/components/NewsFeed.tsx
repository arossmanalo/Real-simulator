import type { GameState, NewsItem } from '../../sim/types';

export const KIND_LABEL: Record<NewsItem['kind'], string> = {
  race: 'Race',
  upgrade: 'Upgrade',
  contract: 'Contract',
  transfer: 'Transfer',
  drop: 'Dropped',
  retirement: 'Retires',
  rookie: 'Talent',
  regulation: 'Rules',
  team: 'Team',
  godMode: 'God mode',
};

export function newsWhen(game: GameState, item: NewsItem): string {
  const roundsInYear =
    item.year === game.year
      ? game.calendar.length
      : (game.history.find((h) => h.year === item.year)?.winners.length ?? Infinity);
  if (item.round > roundsInYear) return `${item.year} winter`;
  if (item.round === 0) return `${item.year} pre-season`;
  return `${item.year}, after R${item.round}`;
}

export function NewsFeed({ game, items, showWhen = false }: { game: GameState; items: NewsItem[]; showWhen?: boolean }) {
  if (items.length === 0) return <p className="faint">Nothing has happened yet.</p>;
  return (
    <ul className="feed">
      {items.map((item) => (
        <li key={item.id}>
          <span className={`kind ${item.kind}`}>{KIND_LABEL[item.kind]}</span>
          <span>
            {item.text}
            {showWhen && <span className="faint"> · {newsWhen(game, item)}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}
