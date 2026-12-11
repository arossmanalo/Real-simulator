import { useState, type ReactNode } from 'react';

export interface Sort<K extends string> {
  key: K;
  /** Highest first, the usual way to read a ratings table. */
  descending: boolean;
}

/** Sort state for a table: pressing the sorted column again flips its direction. */
export function useSort<K extends string>(initial: K): [Sort<K>, (key: K) => void] {
  const [sort, setSort] = useState<Sort<K>>({ key: initial, descending: true });
  const pick = (key: K) =>
    setSort((now) => (now.key === key ? { key, descending: !now.descending } : { key, descending: true }));
  return [sort, pick];
}

/** Orders rows by a numeric value under the current sort; ties keep their order. */
export function sortRows<T, K extends string>(rows: T[], sort: Sort<K>, value: (row: T, key: K) => number): T[] {
  const sign = sort.descending ? -1 : 1;
  return [...rows].sort((a, b) => sign * (value(a, sort.key) - value(b, sort.key)));
}

/** A column header that sorts the table, announcing its order to screen readers. */
export function SortTh<K extends string>({
  sortKey,
  sort,
  onSort,
  children,
  title,
  className = 'r',
}: {
  sortKey: K;
  sort: Sort<K>;
  onSort: (key: K) => void;
  children: ReactNode;
  title?: string;
  className?: string;
}) {
  const active = sort.key === sortKey;
  return (
    <th className={className} aria-sort={active ? (sort.descending ? 'descending' : 'ascending') : 'none'}>
      <button className="sort" title={title} onClick={() => onSort(sortKey)}>
        {children}
        <span className="sort-mark" aria-hidden="true">{active ? (sort.descending ? '▼' : '▲') : ''}</span>
      </button>
    </th>
  );
}
