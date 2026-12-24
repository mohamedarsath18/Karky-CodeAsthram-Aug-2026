/**
 * Polyglot capability registry, language compatibility analyzer, and simultaneous
 * 3-target code compiler for CodeAsthram.
 *
 * Classifies workspace blocks into:
 * - Universal / Cross-compiled (Python, JavaScript, Java)
 * - Hard language-exclusive libraries (e.g., Python Data Science/ML runtime blocks)
 */

export const SUPPORTED_LANGUAGES = ['python', 'javascript', 'java'];

export const LANGUAGE_LABELS = {
  python: 'Python',
  javascript: 'JavaScript',
  java: 'Java',
};

const PYTHON_EXCLUSIVE_PREFIXES = [
  'pandas_',
  'dataframe_',
  'numpy_',
  'matplotlib_',
  'seaborn_',
  'sklearn_',
  'tensorflow_',
  'torch_',
  'cv2_',
  'transformers_',
  'requests_',
  'fastapi_',
  'pydantic_',
  'bs4_',
  'pillow_',
  'pil_',
  'sqlalchemy_',
  'unittest_',
  'pytest_',
  'argparse_',
  'threading_',
  'asyncio_',
  'subprocess_',
  'shell_',
  'ssh_',
  'docker_',
  'logging_',
  're_',
  'essentials_tuple_',
  'tuples_',
  'essentials_registry_',
];

const PYTHON_EXCLUSIVE_EXACT = new Set([
  'http_request_simple',
  'essentials_math_special',
  'essentials_scope_keyword',
  'essentials_dict_deep_merge',
  'essentials_dict_get_nested',
  'essentials_namedtuple_define',
  'essentials_dataclass_stub',
  'control_try_except_else_finally',
  'control_list_comp',
  'control_dict_comp',
  'control_dict_zip_comp',
  'control_set_comp',
  'control_gen_expr',
  'iterators_yield',
  'iterators_yield_from',
  'iterators_generator_function',
  'iterators_safe_next',
  'iterators_generator_expression',
]);

function inferLibraryBadge(blockType) {
  if (blockType.startsWith('pandas_') || blockType.startsWith('dataframe_')) return 'Pandas (Python)';
  if (blockType.startsWith('numpy_')) return 'NumPy (Python)';
  if (blockType.startsWith('matplotlib_') || blockType.startsWith('seaborn_')) return 'Charts (Python)';
  if (blockType.startsWith('sklearn_') || blockType.startsWith('tensorflow_') || blockType.startsWith('torch_') || blockType.startsWith('transformers_')) {
    return 'AI / ML (Python)';
  }
  if (blockType.startsWith('requests_') || blockType === 'http_request_simple') return 'HTTP Requests (Python)';
  if (blockType.startsWith('iterators_')) return 'Generators (Python)';
  if (blockType.startsWith('essentials_tuple_') || blockType.startsWith('tuples_') || blockType === 'essentials_namedtuple_define' || blockType === 'essentials_dataclass_stub') {
    return 'Tuples / Data Types (Python)';
  }
  if (blockType.startsWith('control_') && (blockType.endsWith('_comp') || blockType === 'control_gen_expr')) {
    return 'Comprehensions (Python)';
  }
  if (blockType === 'essentials_math_special') return 'Decimal / Fraction (Python)';
  return 'Python Feature';
}

/**
 * Returns language compatibility metadata for a given Blockly block type.
 */
export function getBlockLanguageCompatibility(blockType) {
  const type = String(blockType || '');
  if (
    PYTHON_EXCLUSIVE_EXACT.has(type) ||
    PYTHON_EXCLUSIVE_PREFIXES.some((prefix) => type.startsWith(prefix))
  ) {
    const label = inferLibraryBadge(type);
    return {
      tier: 'exclusive',
      supportedLanguages: ['python'],
      preferredLanguage: 'python',
      badgeLabel: label,
      reason: `${label} blocks run in Python and are skipped when running JavaScript or Java.`,
    };
  }

  return {
    tier: 'universal',
    supportedLanguages: SUPPORTED_LANGUAGES,
    preferredLanguage: null,
    badgeLabel: null,
    reason: null,
  };
}

/**
 * Inspects a workspace (without mutating anything) and produces per-language
 * compatibility summaries and block-level warnings.
 */
export function analyzeWorkspaceCompatibility(workspace) {
  const result = {
    python: { compatible: true, unsupportedBlocks: [], summary: '' },
    javascript: { compatible: true, unsupportedBlocks: [], summary: '' },
    java: { compatible: true, unsupportedBlocks: [], summary: '' },
  };
  if (!workspace || typeof workspace.getAllBlocks !== 'function') return result;

  const blocks = workspace.getAllBlocks(false) || [];
  for (const block of blocks) {
    const compat = getBlockLanguageCompatibility(block?.type);
    if (compat.tier !== 'exclusive') continue;
    for (const lang of SUPPORTED_LANGUAGES) {
      if (!compat.supportedLanguages.includes(lang)) {
        result[lang].compatible = false;
        result[lang].unsupportedBlocks.push({
          blockId: block.id,
          type: block.type,
          preferredLanguage: compat.preferredLanguage,
          badgeLabel: compat.badgeLabel,
          reason: compat.reason,
        });
      }
    }
  }

  for (const lang of SUPPORTED_LANGUAGES) {
    const issues = result[lang].unsupportedBlocks;
    if (issues.length > 0) {
      const preferred = LANGUAGE_LABELS[issues[0].preferredLanguage] || 'Python';
      const labels = [...new Set(issues.map((i) => i.badgeLabel))].slice(0, 2).join(', ');
      result[lang].summary = `${issues.length} ${labels} block${issues.length === 1 ? '' : 's'} require ${preferred} — JavaScript/Java preview skips ${issues.length === 1 ? 'it' : 'them'} safely.`;
    }
  }

  return result;
}

/**
 * Synchronizes non-destructive Blockly warning badges on incompatible blocks
 * when viewing/targeting another language, and clears them when switching back.
 */
export function syncWorkspaceCompatibilityWarnings(workspace, activeLanguage = 'python') {
  if (!workspace || typeof workspace.getAllBlocks !== 'function') return;
  const blocks = workspace.getAllBlocks(false) || [];
  for (const block of blocks) {
    if (typeof block?.setWarningText !== 'function') continue;
    const compat = getBlockLanguageCompatibility(block.type);
    if (compat.tier === 'exclusive' && !compat.supportedLanguages.includes(activeLanguage)) {
      block.setWarningText(compat.reason, 'polyglot-compat');
    } else {
      block.setWarningText(null, 'polyglot-compat');
    }
  }
}

function generateSingleLanguageCode(workspace, language) {
  if (!workspace) return '';
  try {
    switch (language) {
      case 'python':
        return globalThis.Python?.workspaceToCode?.(workspace) || '';
      case 'javascript':
        return globalThis.JavaScript?.workspaceToCode?.(workspace) || '';
      case 'java':
        return globalThis.Java?.workspaceToCode?.(workspace) || '';
      default:
        return '';
    }
  } catch (err) {
    console.error(`[Polyglot] Code generation error for ${language}:`, err);
    const commentPrefix = language === 'python' ? '#' : '//';
    return `${commentPrefix} Error generating ${language} code: ${err?.message || err}`;
  }
}

/**
 * Generates live source code for Python, JavaScript, and Java simultaneously
 * from the same Blockly workspace, alongside compatibility diagnostics.
 */
export function generateAllLanguages(workspace) {
  return {
    codes: {
      python: generateSingleLanguageCode(workspace, 'python'),
      javascript: generateSingleLanguageCode(workspace, 'javascript'),
      java: generateSingleLanguageCode(workspace, 'java'),
    },
    compatibility: analyzeWorkspaceCompatibility(workspace),
  };
}
