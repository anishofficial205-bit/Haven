import { useEffect, type ReactNode } from 'react';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

/** The name public/phone.html gives the frame the app runs in. */
const inMockup = typeof window !== 'undefined' && window.name === 'phone-mockup' && window.top !== window.self;

/** Room for the mockup's status bar and home indicator, as on a real iPhone. */
const INSETS = { top: 54, bottom: 24, left: 0, right: 0 };

/** Wraps the app when it runs inside the phone mockup, so it behaves like a phone there. */
export function PhoneMockup({ children }: { children: ReactNode }) {
  useEffect(() => (inMockup ? feelLikeTouch() : undefined), []);
  if (!inMockup) return children;
  return <SafeAreaInsetsContext.Provider value={INSETS}>{children}</SafeAreaInsetsContext.Provider>;
}

function scrollerFor(target: Element, axis: 'x' | 'y') {
  for (let node: Element | null = target; node; node = node.parentElement) {
    const overflow = getComputedStyle(node)[axis === 'x' ? 'overflowX' : 'overflowY'];
    const room = axis === 'x' ? node.scrollWidth - node.clientWidth : node.scrollHeight - node.clientHeight;
    if (room > 1 && (overflow === 'auto' || overflow === 'scroll')) return node;
  }
  return null;
}

/** With a mouse: hide scrollbars, and let pages and sideways rows be dragged like on a touch screen. */
function feelLikeTouch() {
  const style = document.createElement('style');
  style.textContent =
    '*{scrollbar-width:none}*::-webkit-scrollbar{display:none}body{user-select:none;-webkit-user-select:none}input,textarea{user-select:text;-webkit-user-select:text}';
  document.head.append(style);

  let start: { x: number; y: number; target: Element } | null = null;
  let drag: { node: Element; axis: 'x' | 'y'; from: number } | null = null;
  let dragged = false;

  const down = (event: MouseEvent) => {
    dragged = false;
    drag = null;
    const target = event.target as Element;
    start = event.button === 0 && !target.closest('input, textarea') ? { x: event.clientX, y: event.clientY, target } : null;
  };
  const move = (event: MouseEvent) => {
    if (!start) return;
    if (event.buttons === 0) {
      start = drag = null;
      return;
    }
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (!drag) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
      const axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      const node = scrollerFor(start.target, axis);
      if (!node) {
        // Nothing to scroll that way: leave the drag to the page (the Confess cards).
        start = null;
        return;
      }
      drag = { node, axis, from: axis === 'x' ? node.scrollLeft : node.scrollTop };
      dragged = true;
    }
    if (drag.axis === 'x') drag.node.scrollLeft = drag.from - dx;
    else drag.node.scrollTop = drag.from - dy;
  };
  const up = () => {
    start = drag = null;
  };
  // Letting go after a drag is not a tap.
  const click = (event: MouseEvent) => {
    if (!dragged) return;
    dragged = false;
    event.preventDefault();
    event.stopPropagation();
  };
  const noGhost = (event: DragEvent) => event.preventDefault();

  document.addEventListener('mousedown', down, true);
  document.addEventListener('mousemove', move, true);
  document.addEventListener('mouseup', up, true);
  document.addEventListener('click', click, true);
  document.addEventListener('dragstart', noGhost, true);
  return () => {
    style.remove();
    document.removeEventListener('mousedown', down, true);
    document.removeEventListener('mousemove', move, true);
    document.removeEventListener('mouseup', up, true);
    document.removeEventListener('click', click, true);
    document.removeEventListener('dragstart', noGhost, true);
  };
}
