import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { NewsItem } from '../../sim/types';
import { KIND_LABEL, NewsFeed } from '../components/NewsFeed';
import { useOpenGame } from '../store';

type Filter = 'all' | 'market' | NewsItem['kind'];

const MARKET_KINDS: NewsItem['kind'][] = ['contract', 'transfer', 'drop', 'retirement', 'rookie'];
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'Everything' },
  { id: 'market', label: 'Driver market' },
  { id: 'race', label: KIND_LABEL.race },
  { id: 'upgrade', label: 'Upgrades' },
  { id: 'team', label: 'Teams and rules' },
  { id: 'godMode', label: KIND_LABEL.godMode },
];
const PAGE = 150;

function matches(item: NewsItem, filter: Filter): boolean {
  if (filter === 'all') return true;
  if (filter === 'market') return MARKET_KINDS.includes(item.kind);
  if (filter === 'team') return item.kind === 'team' || item.kind === 'regulation';
  return item.kind === filter;
}

export function NewsPage() {
  const game = useOpenGame();
  // Links can open a filter (the winter recap opens the driver market); otherwise everything.
  const [params] = useSearchParams();
  const asked = FILTERS.find((f) => f.id === params.get('filter'))?.id;
  const [filter, setFilter] = useState<Filter>(asked ?? 'all');
  const [shown, setShown] = useState(PAGE);
  const items = game.news.filter((n) => matches(n, filter)).reverse();

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Paddock news</h1>
          <p className="meta">Newest first</p>
        </div>
        <div className="segmented" role="group" aria-label="Filter news">
          {FILTERS.map((f) => (
            <button key={f.id} aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>{f.label}</button>
          ))}
        </div>
      </div>
      <NewsFeed game={game} items={items.slice(0, shown)} showWhen />
      {items.length > shown && (
        <button style={{ marginTop: 'var(--s-4)' }} onClick={() => setShown(shown + PAGE)}>
          Show older news ({items.length - shown} more)
        </button>
      )}
    </>
  );
}
