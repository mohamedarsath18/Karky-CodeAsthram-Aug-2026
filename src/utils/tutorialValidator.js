import {
  UNIVERSAL_MODULES,
  PYTHON_MODULES,
  JAVA_MODULES,
  JAVASCRIPT_MODULES,
} from '../toolbox/suites.js';

function getLanguageModules(language) {
  switch (language) {
    case 'javascript':
      return JAVASCRIPT_MODULES;
    case 'java':
      return JAVA_MODULES;
    case 'python':
    default:
      return PYTHON_MODULES;
  }
}

export function extractTargetBlockType(stage) {
  const actions = stage?.actions;
  if (!Array.isArray(actions)) return null;
  for (let i = actions.length - 1; i >= 0; i--) {
    const act = actions[i];
    if (act?.type === 'addBlock' && typeof act.blockXml === 'string') {
      const match = act.blockXml.match(/type=["']([^"']+)["']/);
      if (match?.[1]) return match[1];
    }
  }
  return null;
}

export function findCategoryForBlockType(blockType, language = 'python') {
  if (!blockType) return null;
  if (blockType === 'variables_get' || blockType === 'variables_set') {
    return 'Variables';
  }
  const modules = [...UNIVERSAL_MODULES, ...getLanguageModules(language)];
  for (const mod of modules) {
    if ((mod.blocks || []).some((b) => b?.type === blockType)) {
      return mod.name;
    }
  }
  // Common native/short Blockly block fallbacks cleanly mapped to their active categories
  if (blockType === 'text' || blockType === 'text_literal') return 'Text';
  if (blockType === 'math_number' || blockType === 'math_arithmetic') return 'Math';
  if (blockType === 'controls_if' || blockType === 'logic_compare') return 'Logic & Conditions';
  if (blockType === 'essentials_var_set' || blockType === 'essentials_var_get' || blockType === 'essentials_cast') {
    return language === 'python' ? 'Variables' : 'Types & Casting';
  }
  return null;
}

export function checkWorkspaceStageCompletion(workspace, stage, language = 'python') {
  const targetBlockType = extractTargetBlockType(stage);
  const categoryName = findCategoryForBlockType(targetBlockType, language);
  if (!workspace || !targetBlockType) {
    return { ready: false, targetBlockType, categoryName, presentCount: 0 };
  }
  const blocks = workspace.getAllBlocks?.(false) || [];
  const presentCount = blocks.filter((b) => b.type === targetBlockType).length;
  return {
    ready: presentCount > 0,
    targetBlockType,
    categoryName,
    presentCount,
  };
}
