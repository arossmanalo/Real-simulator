import { useState, type ReactNode } from 'react';
import type { CareerOffer, GameState } from '../../sim/types';
import { ConfirmDialog } from './ConfirmDialog';

/**
 * A mid-season call-up the player can still take. It can only be taken
 * between weekends, and it lapses once the next weekend is run, so starting
 * that weekend is where it is won or lost.
 */
export function waitingCallUp(game: GameState | null): CareerOffer | undefined {
  if (!game || game.mode !== 'career' || game.weekend) return undefined;
  return game.career?.offers.find((o) => o.replaces !== undefined);
}

export function callUpTeam(game: GameState, offer: CareerOffer): string {
  return game.teams[offer.teamId]?.shortName ?? offer.teamId;
}

/**
 * Wraps the actions that start the next weekend: while a call-up is
 * waiting they ask first, because racing on turns it down.
 */
export function useRaceOnGuard(game: GameState | null): { guard: (action: () => void) => void; dialog: ReactNode } {
  const [pending, setPending] = useState<{ run: () => void } | null>(null);
  const offer = waitingCallUp(game);
  const team = game && offer ? callUpTeam(game, offer) : '';

  const guard = (action: () => void) => {
    if (offer) setPending({ run: action });
    else action();
  };

  const dialog = (
    <ConfirmDialog
      open={pending !== null && offer !== undefined}
      title={`Race on and turn down ${team}?`}
      confirmLabel="Race on"
      cancelLabel="Keep the offer"
      danger
      onConfirm={() => {
        const run = pending?.run;
        setPending(null);
        run?.();
      }}
      onCancel={() => setPending(null)}
    >
      <p>{team} want you in their car from the next race. You can only move between weekends, so starting this one turns them down.</p>
      <p>They wait a few races before asking again. To take the seat, answer the offer in My career first.</p>
    </ConfirmDialog>
  );

  return { guard, dialog };
}
