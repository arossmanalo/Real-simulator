import { COUNTRY_OPTIONS } from '../../data/countries';

/** A labelled list of countries; the value is the country's three-letter code. */
export function CountrySelect({ value, onChange }: { value: string; onChange: (code: string) => void }) {
  return (
    <label className="field">
      <span>Nationality</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} required>
        <option value="" disabled>Choose a country</option>
        {COUNTRY_OPTIONS.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
      </select>
    </label>
  );
}
