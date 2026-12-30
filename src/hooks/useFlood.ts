import { useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { useCallback } from 'react';

let showing = 0;

function update() {
  setStatusBarStyle(showing > 0 ? 'dark' : 'light');
  // The phone mockup draws its own clock (public/phone.html), so tell it too.
  if (typeof window !== 'undefined' && window.name === 'phone-mockup') {
    window.parent.postMessage({ statusBar: showing > 0 ? 'dark' : 'light' }, window.location.origin);
  }
}

// A fresh load starts on the app's own black.
if (typeof document !== 'undefined') update();

/** Dark clock and battery while a brightly coloured screen is in front. */
export function useDarkStatusBar() {
  useFocusEffect(
    useCallback(() => {
      showing += 1;
      update();
      return () => {
        showing -= 1;
        update();
      };
    }, []),
  );
}
