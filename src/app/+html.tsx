import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

/**
 * On a computer or tablet the link opens the app inside a phone mockup
 * (public/phone.html). Phones, and the app inside the mockup, carry on as normal.
 */
const SHOW_IN_PHONE = `if (window.top === window.self && matchMedia('(min-width: 600px) and (min-height: 500px)').matches) location.replace('/phone.html#' + location.pathname + location.search);`;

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
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: 'html, body { background-color: #050506; }' }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
