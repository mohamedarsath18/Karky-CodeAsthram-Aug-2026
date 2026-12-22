import {
  UNIVERSAL_MODULES,
  PYTHON_MODULES,
  JAVA_MODULES,
  JAVASCRIPT_MODULES,
  STAGE_PLAYGROUND_MODULES,
  CORE_UNIVERSAL_MODULE_NAMES,
  CORE_LANGUAGE_MODULE_NAMES,
} from './suites.js';

const slugify = (str) => str.toLowerCase().replace(/\s+/g, '_').replace(/[&/]/g, 'and');

const getLanguageSpecificModules = (language) => {
  switch (language) {
    case 'python':
      return PYTHON_MODULES;
    case 'java':
      return JAVA_MODULES;
    case 'javascript':
      return JAVASCRIPT_MODULES;
    default:
      return PYTHON_MODULES;
  }
};

const renderModules = (modules) => {
  return modules.flatMap((module) => {
    const moduleSlug = slugify(module.name);
    const themeKey = module.themeKey;
    const categoryStyle = `${themeKey}_${moduleSlug}_category`;
    const blockStyle = `${themeKey}_${moduleSlug}_blocks`;

    return [
      {
        kind: 'category',
        name: module.name,
        categorystyle: categoryStyle,
        'css-container': `module-${moduleSlug}`,
        contents: (module.blocks || []).map((b) => ({
          kind: 'block',
          type: b.type,
          blockstyle: blockStyle,
        })),
      },
      { kind: 'sep' },
    ];
  });
};

export const getToolboxConfig = (currentLanguage = 'python', options = {}) => {
  const proMode = Boolean(options?.proMode);
  const allLangModules = getLanguageSpecificModules(currentLanguage);

  if (!proMode) {
    const universalCore =
      currentLanguage === 'python'
        ? UNIVERSAL_MODULES.filter((m) => CORE_UNIVERSAL_MODULE_NAMES.has(m.name))
        : [];
    const allowedLangNames = CORE_LANGUAGE_MODULE_NAMES[currentLanguage] || new Set();
    const langCore = allLangModules.filter((m) => allowedLangNames.has(m.name));

    return {
      kind: 'categoryToolbox',
      contents: [
        {
          kind: 'search',
          name: 'Search',
          'css-label': 'toolbox-search-label',
        },
        { kind: 'sep' },
        {
          kind: 'category',
          name: 'Variables',
          custom: 'VARIABLE',
          categorystyle: 'variables_category',
        },
        {
          kind: 'sep',
          'css-container': 'section-divider-universal',
          'css-label': 'Core Building Blocks',
        },
        ...renderModules(universalCore),
        ...renderModules(langCore),
        {
          kind: 'sep',
          'css-container': 'section-divider-language',
          'css-label': 'Interactive Stage',
        },
        ...renderModules(STAGE_PLAYGROUND_MODULES),
      ],
    };
  }

  return {
    kind: 'categoryToolbox',
    contents: [
      {
        kind: 'search',
        name: 'Search',
        'css-label': 'toolbox-search-label',
      },
      { kind: 'sep' },
      {
        kind: 'category',
        name: 'Variables',
        custom: 'VARIABLE',
        categorystyle: 'variables_category',
      },
      {
        kind: 'sep',
        'css-container': 'section-divider-universal',
        'css-label': 'Universal Fundamentals',
      },
      ...renderModules(UNIVERSAL_MODULES),
      ...renderModules(STAGE_PLAYGROUND_MODULES),
      ...(allLangModules.length > 0
        ? [
            {
              kind: 'sep',
              'css-container': 'section-divider-language',
              'css-label': `${currentLanguage.charAt(0).toUpperCase() + currentLanguage.slice(1)} & Pro Libraries`,
            },
            ...renderModules(allLangModules),
          ]
        : []),
    ],
  };
};

export const MASTER_TOOLBOX_CONFIG = getToolboxConfig();
