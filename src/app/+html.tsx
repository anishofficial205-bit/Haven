import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

/**
 * On a computer or tablet the link opens the app inside a phone mockup
 * (public/phone.html). Phones, and the app inside the mockup, carry on as normal.
 * Two extras for demos: ?reset starts fresh for the next person, and ?tomorrow jumps to
 * the next day, so Home asks about the scenario they just finished.
 */
const SHOW_IN_PHONE = `if (new URLSearchParams(location.search).has('tomorrow')) {
  try {
    const data = JSON.parse(localStorage.getItem('prototype_data') || '{}');
    for (const row of data.scenario_progress || []) if (row.completed_at) row.completed_at = new Date(new Date(row.completed_at) - 864e5).toISOString();
    localStorage.setItem('prototype_data', JSON.stringify(data));
    const checkIn = JSON.parse(localStorage.getItem('check-in') || '{}');
    localStorage.setItem('check-in', JSON.stringify({ asked: checkIn.asked || [] }));
  } catch {}
  history.replaceState(null, '', location.pathname);
}
if (new URLSearchParams(location.search).has('reset')) { localStorage.clear(); history.replaceState(null, '', location.pathname); }
if (window.top === window.self && matchMedia('(min-width: 600px) and (min-height: 500px)').matches) location.replace('/phone.html#' + location.pathname + location.search);`;

/** Keeps a copy of the app for when there is no internet (written by scripts/offline.mjs). */
const WORK_OFFLINE = `if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('/sw.js').catch(() => {});`;

/**
 * The page shell for the web version. The extra tags let the app open full
 * screen, with a black status bar and its own icon, when saved to an iPhone's
 * home screen.
 */
export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <script dangerouslySetInnerHTML={{ __html: SHOW_IN_PHONE }} />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="Consent App" />
        <meta name="theme-color" content="#050506" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <script dangerouslySetInnerHTML={{ __html: WORK_OFFLINE }} />
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: 'html, body { background-color: #050506; }' }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
