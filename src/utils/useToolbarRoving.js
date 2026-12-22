import { useEffect } from 'react';

/**
 * Installs horizontal roving-tabindex keyboard navigation (ArrowLeft/ArrowRight/Home/End)
 * for composite `role="toolbar"` or `role="radiogroup"` containers when native `focusGroup`
 * is unsupported.
 */
export function useToolbarRoving(containerRef, selector, deps = []) {
  useEffect(() => {
    const el = containerRef.current;
    if (!el || 'focusGroup' in HTMLElement.prototype) return undefined;

    const getItems = () => Array.from(el.querySelectorAll(selector));
    const initialItems = getItems();
    initialItems.forEach((item, idx) => {
      item.tabIndex = idx === 0 ? 0 : -1;
    });

    const handleFocusIn = (e) => {
      const items = getItems();
      if (!items.includes(e.target)) return;
      items.forEach((item) => {
        item.tabIndex = item === e.target ? 0 : -1;
      });
    };

    const handleKeyDown = (e) => {
      const items = getItems();
      const idx = items.indexOf(document.activeElement);
      if (idx === -1) return;

      const isRtl = getComputedStyle(el).direction === 'rtl';
      let nextIdx = -1;
      if (e.key === 'ArrowRight') {
        nextIdx = (idx + (isRtl ? -1 : 1) + items.length) % items.length;
      } else if (e.key === 'ArrowLeft') {
        nextIdx = (idx + (isRtl ? 1 : -1) + items.length) % items.length;
      } else if (e.key === 'Home') {
        nextIdx = 0;
      } else if (e.key === 'End') {
        nextIdx = items.length - 1;
      }

      if (nextIdx !== -1) {
        e.preventDefault();
        items.forEach((item, i) => {
          item.tabIndex = i === nextIdx ? 0 : -1;
        });
        items[nextIdx]?.focus();
      }
    };

    el.addEventListener('focusin', handleFocusIn);
    el.addEventListener('keydown', handleKeyDown);
    return () => {
      el.removeEventListener('focusin', handleFocusIn);
      el.removeEventListener('keydown', handleKeyDown);
    };
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
}
