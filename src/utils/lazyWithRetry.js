import { lazy } from 'react';

const CHUNK_ERR_RX =
  /Failed to fetch dynamically imported module|Importing a module script failed|ChunkLoadError|Loading chunk .* failed|404/i;

/**
 * Wraps React.lazy dynamic imports with single-retry + stale-chunk detection so
 * deploying a new build on Vercel never leaves open student tabs broken with 404 errors.
 */
export function lazyWithRetry(importer, componentName = 'Component') {
  return lazy(async () => {
    try {
      return await importer();
    } catch (firstErr) {
      await new Promise((r) => setTimeout(r, 250));
      try {
        return await importer();
      } catch (err) {
        const msg = String(err?.message || firstErr?.message || '');
        if (typeof window !== 'undefined' && CHUNK_ERR_RX.test(msg)) {
          window.dispatchEvent(
            new CustomEvent('codeasthram:stale-chunk', {
              detail: { component: componentName, message: msg },
            })
          );
        }
        throw err;
      }
    }
  });
}

export default lazyWithRetry;
