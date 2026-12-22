import { useEffect, useState } from 'react';
import Prism from 'prismjs/components/prism-core.js';
import { escapeHtml } from './sanitizeHtml.js';

if (typeof globalThis !== 'undefined' && !globalThis.Prism) {
  globalThis.Prism = Prism;
}

let grammarsPromise = null;
let grammarsLoaded = false;

/**
 * Loads Prism language grammars in strict dependency order (`clike` before `javascript`/`java`)
 * after `globalThis.Prism` is guaranteed to exist.
 */
export function ensurePrismGrammars() {
  if (typeof globalThis !== 'undefined') {
    globalThis.Prism = Prism;
  }
  if (!grammarsPromise) {
    grammarsPromise = import('prismjs/components/prism-clike.js')
      .then(() =>
        Promise.all([
          import('prismjs/components/prism-javascript.js'),
          import('prismjs/components/prism-python.js'),
          import('prismjs/components/prism-java.js'),
        ])
      )
      .then(() => {
        grammarsLoaded = true;
      });
  }
  return grammarsPromise;
}

export function usePrismGrammars() {
  const [ready, setReady] = useState(grammarsLoaded);
  useEffect(() => {
    if (ready) return;
    let mounted = true;
    ensurePrismGrammars().then(() => {
      if (mounted) setReady(true);
    });
    return () => {
      mounted = false;
    };
  }, [ready]);
  return ready;
}

export function highlightCode(code, language = 'python') {
  const text = typeof code === 'string' ? code : String(code ?? '');
  const lang = (language || 'python').toLowerCase();
  const grammar = Prism.languages?.[lang] || Prism.languages?.python;
  if (!grammar) {
    return escapeHtml(text);
  }
  return Prism.highlight(text, grammar, lang);
}
