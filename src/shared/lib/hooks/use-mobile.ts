import { useCallback, useSyncExternalStore } from 'react';

const serverSnapshot = () => false;

export function useMediaQuery(query: string) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const media = window.matchMedia(query);
      media.addEventListener('change', onChange);
      return () => media.removeEventListener('change', onChange);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, serverSnapshot);
}

/** Совпадает с брейкпоинтом md Tailwind. */
export function useIsMobile() {
  return useMediaQuery('(max-width: 767px)');
}
