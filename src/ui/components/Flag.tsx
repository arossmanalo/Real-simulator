import { COUNTRIES, countryName } from '../../data/countries';

/**
 * Every flag's URL by file path. The files stay separate assets, never inlined
 * into the script, so a browser only fetches the flags a page shows.
 */
const FLAG_URLS = import.meta.glob<string>('/node_modules/flag-icons/flags/4x3/*.svg', {
  eager: true,
  query: '?url&no-inline',
  import: 'default',
});

export function flagUrl(code: string): string | undefined {
  const iso = COUNTRIES[code]?.iso;
  return iso ? FLAG_URLS[`/node_modules/flag-icons/flags/4x3/${iso}.svg`] : undefined;
}

/**
 * A country's flag, named for screen readers unless the country's name is
 * already written beside it. An unknown code shows nothing.
 */
export function Flag({ code, labelled = true }: { code: string; labelled?: boolean }) {
  const src = flagUrl(code);
  if (!src) return null;
  return (
    <img
      className="flag"
      src={src}
      width={20}
      height={15}
      alt={labelled ? countryName(code) : ''}
      title={countryName(code)}
    />
  );
}
