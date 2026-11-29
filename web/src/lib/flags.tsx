import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

// The site has its own feature flags. They live in localStorage and are toggled from the nav.
interface Flags {
  pixelated: boolean;
  setPixelated: (on: boolean) => void;
}

const FlagContext = createContext<Flags>({ pixelated: true, setPixelated: () => {} });

export function FlagProvider({ children }: { children: ReactNode }) {
  const [pixelated, setPixelated] = useState(() => {
    try {
      return localStorage.getItem('iw:render_mode') !== 'hd';
    } catch {
      return true;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem('iw:render_mode', pixelated ? '8bit' : 'hd');
    } catch {
      /* storage can be blocked; the flag still works for this visit */
    }
    document.documentElement.dataset.render = pixelated ? '8bit' : 'hd';
  }, [pixelated]);
  return <FlagContext.Provider value={{ pixelated, setPixelated }}>{children}</FlagContext.Provider>;
}

export const useFlags = () => useContext(FlagContext);
