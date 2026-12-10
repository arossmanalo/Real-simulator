/**
 * Picks the logo file for a team in a season. `<team id>-<year>.<ext>` is used
 * from that season on, until a later year's file takes over; a plain
 * `<team id>.<ext>` covers seasons before every dated file.
 */
export function pickLogo(files: Record<string, string>, teamId: string, year: number): string | null {
  let plain: string | null = null;
  let best: { from: number; url: string } | null = null;
  for (const [path, url] of Object.entries(files)) {
    const file = path.split('/').pop() ?? '';
    const stem = file.slice(0, file.lastIndexOf('.'));
    if (stem === teamId) {
      plain = url;
      continue;
    }
    const match = /^(.+)-(\d{4})$/.exec(stem);
    if (!match || match[1] !== teamId) continue;
    const from = Number(match[2]);
    if (from <= year && (!best || from > best.from)) best = { from, url };
  }
  return best?.url ?? plain;
}
