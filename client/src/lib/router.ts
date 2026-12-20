/** Minimal hash router: works on any static host without server rewrites. */
import { useSyncExternalStore } from 'react';

const read = () => window.location.hash.replace(/^#/, '') || '/';

export function useRoute() {
  return useSyncExternalStore((onChange) => {
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, read);
}

export const navigate = (path: string) => {
  window.location.hash = path;
};
