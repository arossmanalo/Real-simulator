import { useState } from 'react';
import { Link } from 'react-router-dom';
import { NewGameForm } from '../components/NewGameForm';
import { useGame } from '../store';
import { LandingFrame } from './LandingPage';

export function NewGamePage() {
  const [colour, setColour] = useState<string | null>(null);
  const error = useGame((s) => s.error);
  return (
    <LandingFrame colour={colour}>
      <div className="page-head" style={{ marginBottom: 0 }}>
        <div>
          <h1>New game</h1>
          <p className="meta"><Link to="/">Back to your saves</Link></p>
        </div>
      </div>
      {error && <div className="notice" role="alert">{error}</div>}
      <NewGameForm onFavourite={setColour} />
    </LandingFrame>
  );
}
