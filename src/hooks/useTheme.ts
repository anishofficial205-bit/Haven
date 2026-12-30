import { createContext, use } from 'react';

import { useSettings } from '@/lib/settings';
import { highContrast, palettes, type Palette, type SchemeName } from '@/theme';

/** The design is dark only. */
export function useSchemeName(): SchemeName {
  return 'dark';
}

/** Lets one part of the page use other colours: the bright sign-up screens do. */
export const PaletteContext = createContext<Palette | null>(null);

/** The app's colours, with the high-contrast overrides if switched on in Settings. */
export function useTheme(): Palette {
  const settings = useSettings();
  const override = use(PaletteContext);
  if (override) return override;
  return settings.highContrast ? { ...palettes.dark, ...highContrast } : palettes.dark;
}

/** Same as useTheme. Kept so components that draw the page itself read clearly. */
export const usePageTheme = useTheme;
