import React, { useMemo, useRef } from 'react';
import './MemoryBoard.css';

function splitTopLevelList(innerText) {
  const items = [];
  let current = '';
  let depth = 0;
  let quote = null;

  for (let i = 0; i < innerText.length; i += 1) {
    const ch = innerText[i];
    if (quote) {
      current += ch;
      if (ch === quote && innerText[i - 1] !== '\\') quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
      continue;
    }
    if (ch === '[' || ch === '(' || ch === '{') depth += 1;
    else if (ch === ']' || ch === ')' || ch === '}') depth = Math.max(0, depth - 1);
    else if (ch === ',' && depth === 0) {
      const cleaned = current.trim().replace(/^['"]|['"]$/g, '');
      if (cleaned !== '') items.push(cleaned);
      current = '';
      continue;
    }
    current += ch;
  }
  const tail = current.trim().replace(/^['"]|['"]$/g, '');
  if (tail !== '') items.push(tail);
  return items;
}

function parseMemoryValue(rawVal) {
  const str = String(rawVal ?? '');
  if (str === 'None' || str === 'null' || str === 'undefined') {
    return { kind: 'null', display: str };
  }
  if (str === 'True' || str === 'true' || str === 'False' || str === 'false') {
    return { kind: 'bool', display: str, isTrue: str.toLowerCase() === 'true' };
  }
  const num = Number(str);
  if (str !== '' && Number.isFinite(num)) {
    return { kind: 'number', display: str, num };
  }
  if (str.startsWith('[') && str.endsWith(']')) {
    const inner = str.slice(1, -1).trim();
    if (!inner) {
      return { kind: 'list', display: '[]', items: [], total: 0 };
    }
    try {
      const parsed = JSON.parse(str);
      if (Array.isArray(parsed)) {
        return { kind: 'list', display: str, items: parsed.slice(0, 12), total: parsed.length };
      }
    } catch {
      const fallbackItems = splitTopLevelList(inner);
      if (fallbackItems.length > 0) {
        return {
          kind: 'list',
          display: str,
          items: fallbackItems.slice(0, 12),
          total: fallbackItems.length,
        };
      }
    }
  }
  const unquoted = str.replace(/^['"]|['"]$/g, '');
  return {
    kind: 'string',
    display: unquoted || '""',
    chars: unquoted.slice(0, 10).split(''),
    truncated: unquoted.length > 10,
  };
}

/**
 * Interactive visual memory rack displaying live program variables as tactile
 * number gauges, indexed character slots, list cells, and boolean pills.
 */
export default function MemoryBoard({ variables = {}, previousVariables = null }) {
  const entries = useMemo(() => Object.entries(variables || {}), [variables]);
  const prevRef = useRef(previousVariables || {});

  if (entries.length === 0) {
    return null;
  }

  const maxAbs = entries.reduce((acc, [, v]) => {
    const n = Math.abs(Number(v));
    return Number.isFinite(n) ? Math.max(acc, n) : acc;
  }, 10);

  return (
    <section className="memory-board" aria-label="Visual memory variables">
      <header className="memory-board-header">
        <span className="memory-board-title">Live Memory Rack</span>
        <span className="memory-board-count">{entries.length} vars</span>
      </header>
      <div className="memory-card-grid">
        {entries.map(([name, val]) => {
          const parsed = parseMemoryValue(val);
          const changed =
            previousVariables != null
              ? String(previousVariables[name]) !== String(val)
              : String(prevRef.current[name]) !== String(val);

          return (
            <div key={name} className={`memory-card kind-${parsed.kind} ${changed ? 'is-changed' : ''}`}>
              <div className="memory-card-top">
                <span className="memory-var-name">{name}</span>
                <span className="memory-var-type">{parsed.kind}</span>
              </div>

              {parsed.kind === 'number' && (
                <div className="memory-num-wrap">
                  <span className="memory-num-val">{parsed.display}</span>
                  <div className="memory-num-track" aria-hidden="true">
                    <div
                      className="memory-num-fill"
                      style={{ width: `${Math.min(100, Math.max(6, (Math.abs(parsed.num) / (maxAbs || 1)) * 100))}%` }}
                    />
                  </div>
                </div>
              )}

              {parsed.kind === 'null' && (
                <span className="memory-bool-pill is-false">
                  {parsed.display}
                </span>
              )}

              {parsed.kind === 'bool' && (
                <span className={`memory-bool-pill ${parsed.isTrue ? 'is-true' : 'is-false'}`}>
                  {parsed.display}
                </span>
              )}

              {parsed.kind === 'list' && (
                <div className="memory-slots-row">
                  {parsed.items.map((item, idx) => (
                    <span key={idx} className="memory-slot-chip" title={`Index ${idx}`}>
                      <small>{idx}</small>
                      <b>{String(item)}</b>
                    </span>
                  ))}
                  {parsed.total > parsed.items.length && (
                    <span className="memory-more-chip">+{parsed.total - parsed.items.length}</span>
                  )}
                </div>
              )}

              {parsed.kind === 'string' && (
                <div className="memory-slots-row">
                  {parsed.chars.map((ch, idx) => (
                    <span key={idx} className="memory-char-box" title={`[${idx}]`}>
                      <small>{idx}</small>
                      <b>{ch === ' ' ? '␣' : ch}</b>
                    </span>
                  ))}
                  {parsed.truncated && <span className="memory-more-chip">…</span>}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
