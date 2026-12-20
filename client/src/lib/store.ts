import { useSyncExternalStore } from 'react';
import { getSession, subscribeSession } from '../services/session';

export const useSession = () => useSyncExternalStore(subscribeSession, getSession);

/** The player and team that player/team endpoints act on. */
interface Selection {
  playerId: string;
  teamId: string;
}

let selection: Selection = { playerId: '', teamId: '' };
const listeners = new Set<() => void>();

export function select(patch: Partial<Selection>) {
  selection = { ...selection, ...patch };
  listeners.forEach((listener) => listener());
}

export const useSelection = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => selection,
  );
