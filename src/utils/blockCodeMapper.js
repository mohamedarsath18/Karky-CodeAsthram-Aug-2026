// src/utils/blockCodeMapper.js

/**
 * Matches a clicked line of generated Python, JavaScript, or Java code back to
 * the most likely Blockly block in the workspace without mutating code generators.
 */
export function findMatchingBlockForCodeLine(workspace, lineText) {
  if (!workspace || typeof lineText !== 'string') return null;
  const trimmed = lineText.trim();
  if (!trimmed || trimmed === '{' || trimmed === '}' || trimmed.startsWith('import ')) {
    return null;
  }

  const blocks = workspace.getAllBlocks(false);
  if (!blocks || blocks.length === 0) return null;

  // Extract string literals, identifiers, and numeric tokens from the clicked line
  const stringMatches = [...trimmed.matchAll(/["']([^"']{2,})["']/g)].map((m) => m[1].toLowerCase());
  const wordTokens = [...trimmed.matchAll(/\b[A-Za-z_][A-Za-z0-9_]{1,}\b/g)]
    .map((m) => m[0].toLowerCase())
    .filter(
      (w) =>
        ![
          'var',
          'let',
          'const',
          'int',
          'double',
          'string',
          'boolean',
          'public',
          'static',
          'void',
          'system',
          'out',
          'console',
          'log',
          'return',
        ].includes(w)
    );
  const numberTokens = [...trimmed.matchAll(/\b\d+(?:\.\d+)?\b/g)].map((m) => m[0]);

  const keywordTypeHints = [
    { match: /^(for|while)\b/, types: ['controls_for', 'controls_whileUntil', 'controls_repeat_ext', 'controls_forEach', 'control_for_indexed'] },
    { match: /^(if|elif|else)\b/, types: ['if_block', 'controls_if', 'control_match'] },
    { match: /^(def|function)\b/, types: ['essentials_function_def', 'procedures_defnoreturn', 'procedures_defreturn'] },
    { match: /^(print|console\.log|system\.out\.print)/i, types: ['text_print', 'text_print_fstring'] },
    { match: /^class\b/, types: ['class_definition', 'oop_class_def'] },
  ];

  let bestBlock = null;
  let bestScore = 0;

  for (const block of blocks) {
    let score = 0;
    const typeLower = (block.type || '').toLowerCase();

    for (const hint of keywordTypeHints) {
      if (hint.match.test(trimmed) && hint.types.some((t) => typeLower.includes(t))) {
        score += 4;
      }
    }

    // Collect readable field values from this block (ignore shadow blocks unless leaf values match)
    const fieldTexts = [];
    for (const input of block.inputList || []) {
      for (const field of input.fieldRow || []) {
        const text = typeof field.getText === 'function' ? String(field.getText() || '') : '';
        if (text) fieldTexts.push(text.toLowerCase());
      }
    }

    for (const str of stringMatches) {
      if (fieldTexts.some((ft) => ft.includes(str))) {
        score += 10;
      }
    }

    for (const tok of wordTokens) {
      if (fieldTexts.some((ft) => ft === tok || ft.includes(tok))) {
        score += 5;
      } else if (typeLower.includes(tok)) {
        score += 2;
      }
    }

    for (const num of numberTokens) {
      if (fieldTexts.some((ft) => ft === num)) {
        score += 3;
      }
    }

    // Prefer non-shadow parent blocks when tied
    if (score > 0 && !block.isShadow()) {
      score += 1;
    }

    if (score > bestScore) {
      bestScore = score;
      bestBlock = block;
    }
  }

  return bestScore >= 4 ? bestBlock : null;
}

/**
 * Collects readable field texts from a block and its immediate connected value/input children
 * (so e.g. `text_print` with connected `text` block gathers `"Orbit Ready"`).
 */
function gatherBlockAndChildFieldTexts(block) {
  const texts = [];
  if (!block) return texts;
  const visited = new Set();

  const walkInputs = (node, depth) => {
    if (!node || visited.has(node.id) || depth > 2) return;
    visited.add(node.id);
    for (const input of node.inputList || []) {
      for (const field of input.fieldRow || []) {
        const val = typeof field.getText === 'function' ? String(field.getText() || '') : '';
        if (val.trim()) texts.push(val.trim().toLowerCase());
      }
      const target = input.connection?.targetBlock?.();
      if (target) walkInputs(target, depth + 1);
    }
  };

  walkInputs(block, 0);
  return texts;
}

/**
 * Matches a selected Blockly block back to the most likely 1-based line in generated code.
 * Returns `{ lineNumber, lineText, score }` or null when no strong match exists.
 */
export function findCodeLineForBlock(block, codeText) {
  if (!block || typeof codeText !== 'string' || !codeText.trim()) return null;

  const lines = codeText.split('\n');
  const typeLower = (block.type || '').toLowerCase();
  const fieldTexts = gatherBlockAndChildFieldTexts(block);

  const keywordLineHints = [
    { types: ['text_print', 'text_print_fstring', 'js_console_log'], pattern: /^(?:print\s*\(|console\.log\s*\(|System\.out\.print)/i },
    { types: ['controls_for', 'controls_while', 'controls_repeat', 'control_for_'], pattern: /^(?:for|while)\b/i },
    { types: ['if_block', 'controls_if', 'control_match'], pattern: /^(?:if|elif|else|switch|match)\b/i },
    { types: ['essentials_function_def', 'procedures_def'], pattern: /^(?:def|function|public\s+static)\b/i },
    { types: ['essentials_var_set', 'variables_set', 'java_var_declare'], pattern: /^[A-Za-z_][A-Za-z0-9_]*\s*=|^(?:let|const|var|int|double|String|boolean)\b/ },
    { types: ['class_definition', 'oop_class'], pattern: /^class\b/i },
  ];

  let bestLine = null;
  let bestScore = 0;

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const trimmedLower = trimmed.toLowerCase();
    let score = 0;

    for (const hint of keywordLineHints) {
      if (hint.types.some((t) => typeLower.includes(t)) && hint.pattern.test(trimmed)) {
        score += 4;
      }
    }

    for (const ft of fieldTexts) {
      if (!ft || ft.length < 1) continue;
      if (trimmedLower.includes(`"${ft}"`) || trimmedLower.includes(`'${ft}'`)) {
        score += 12;
      } else if (trimmedLower.includes(ft) && ft.length >= 2) {
        score += 5;
      } else if (/^\d+(?:\.\d+)?$/.test(ft) && new RegExp(`\\b${ft.replace('.', '\\.')}\\b`).test(trimmed)) {
        score += 3;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestLine = { lineNumber: i + 1, lineText: raw, score };
    }
  }

  return bestScore >= 4 ? bestLine : null;
}
