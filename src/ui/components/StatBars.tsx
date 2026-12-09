export interface StatRow {
  label: string;
  value: number;
}

/** Labelled 0–99 bars; the best value in the set is drawn in the accent colour. */
export function StatBars({ rows, colour }: { rows: StatRow[]; colour?: string }) {
  const best = Math.max(...rows.map((r) => r.value));
  return (
    <div className="stack" style={{ gap: 'var(--s-2)' }}>
      {rows.map((row) => (
        <div className="bar-row" key={row.label}>
          <span className="dim">{row.label}</span>
          <span className="bar">
            <span
              style={{
                width: `${Math.max(0, Math.min(100, row.value))}%`,
                background: row.value === best ? 'var(--accent)' : colour ?? undefined,
              }}
            />
          </span>
          <span className="num r">{Math.round(row.value)}</span>
        </div>
      ))}
    </div>
  );
}
