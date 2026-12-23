import type { ReactNode } from 'react';

/** Only the web version can sit inside the phone mockup (see PhoneMockup.web.tsx). */
export function PhoneMockup({ children }: { children: ReactNode }) {
  return children;
}
