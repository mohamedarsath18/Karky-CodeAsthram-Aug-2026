import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { safeSetHtml } from '../../utils/sanitizeHtml';
import { getDifficultyColor, renderLangIcon } from '../../utils/uiHelpers';
import {
  CloseIcon,
  SearchIcon,
  ClockIcon,
  CodeIcon,
  HeroRunPlayIcon,
  GridIcon,
  ListIcon,
  CopyIcon,
  CheckIcon,
  TemplatesIcon,
  ArrowRightIcon,
  LangBadgeIcon,
} from '../icons/StudioIcons';
import {
  PYTHON_TEMPLATES,
  JAVASCRIPT_TEMPLATES,
  JAVA_TEMPLATES,
} from '../../templates';
import { highlightCode, usePrismGrammars } from '../../utils/prismHighlight';
import { useModalDialog } from '../../utils/useModalDialog';
import { ensureAllLanguageGenerators } from '../../modules/lazyModuleLoader';

function formatTopicLabel(tag = '') {
  return String(tag)
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function formatLanguageName(lang = 'python') {
  const key = String(lang || '').toLowerCase();
  if (key === 'javascript') return 'JavaScript';
  if (key === 'java') return 'Java';
  return 'Python';
}

// Generate code preview from XML safely in headless mode
function generatePreviewCode(workspaceXml, language = 'python') {
  try {
    if (!globalThis.Blockly || !workspaceXml) return '// No code preview available';

    const headlessWs = new globalThis.Blockly.Workspace();
    try {
      const dom = globalThis.Blockly.utils.xml.textToDom(workspaceXml);
      globalThis.Blockly.Xml.domToWorkspace(dom, headlessWs);

      let code = '';
      const lang = (language || 'python').toLowerCase();
      if (lang === 'javascript' && globalThis.JavaScript) {
        code = globalThis.JavaScript.workspaceToCode(headlessWs);
      } else if (lang === 'java' && globalThis.Java) {
        code = globalThis.Java.workspaceToCode(headlessWs);
      } else if (globalThis.Python) {
        code = globalThis.Python.workspaceToCode(headlessWs);
      }

      return code.trim() || `// Pre-built ${language} starter template`;
    } finally {
      headlessWs.dispose();
    }
  } catch {
    return `// ${language.toUpperCase()} Template Preview\n// Load this project to view all interactive blocks in the workspace.`;
  }
}

export default function TemplatesList({ onSelectTemplate, onClose, currentLanguage = 'python' }) {
  const [selectedLanguage, setSelectedLanguage] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState('All');
  const [selectedTag, setSelectedTag] = useState('All');
  const [viewMode, setViewMode] = useState('grid');
  const [previewTemplate, setPreviewTemplate] = useState(null);
  const [previewLang, setPreviewLang] = useState(currentLanguage || 'python');
  const [previewCode, setPreviewCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const previewCodeRef = useRef(null);
  const copyTimerRef = useRef(null);
  const prismReady = usePrismGrammars();
  const dialogRef = useModalDialog({
    isOpen: true,
    onClose,
    allowDismiss: true,
    onCancelIntercept: () => {
      if (previewTemplate) {
        setPreviewTemplate(null);
        setPreviewCode('');
        return true;
      }
      return false;
    },
  });

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!previewTemplate || !previewCodeRef.current) return;
    const lang = previewLang || previewTemplate.language || 'python';
    const highlighted = highlightCode(previewCode, lang);
    safeSetHtml(previewCodeRef.current, highlighted, {
      elements: ['span'],
      attributes: ['class'],
    });
  }, [previewTemplate, previewLang, previewCode, prismReady]);

  const allTemplates = useMemo(() => {
    return [
      ...PYTHON_TEMPLATES.map((t) => ({ ...t, language: 'python' })),
      ...JAVASCRIPT_TEMPLATES.map((t) => ({ ...t, language: 'javascript' })),
      ...JAVA_TEMPLATES.map((t) => ({ ...t, language: 'java' })),
    ];
  }, []);

  const allTags = useMemo(() => {
    const tagsSet = new Set();
    const baseList =
      selectedLanguage === 'all'
        ? allTemplates
        : allTemplates.filter((t) => t.language === selectedLanguage);
    baseList.forEach((t) => t.tags?.forEach((tag) => tagsSet.add(tag)));
    return ['All', ...Array.from(tagsSet).sort()];
  }, [allTemplates, selectedLanguage]);

  useEffect(() => {
    if (selectedTag !== 'All' && !allTags.includes(selectedTag)) {
      setSelectedTag('All');
    }
  }, [allTags, selectedTag]);

  const filteredTemplates = useMemo(() => {
    const needle = searchTerm.trim().toLowerCase();
    return allTemplates.filter((t) => {
      const matchesLang = selectedLanguage === 'all' || t.language === selectedLanguage;
      const matchesSearch =
        !needle ||
        t.title.toLowerCase().includes(needle) ||
        t.description.toLowerCase().includes(needle) ||
        t.tags?.some((tag) => tag.toLowerCase().includes(needle));
      const matchesDifficulty = selectedDifficulty === 'All' || t.difficulty === selectedDifficulty;
      const matchesTag = selectedTag === 'All' || t.tags?.includes(selectedTag);

      return matchesLang && matchesSearch && matchesDifficulty && matchesTag;
    });
  }, [allTemplates, selectedLanguage, searchTerm, selectedDifficulty, selectedTag]);

  const handleOpenPreview = async (template, e, targetPreviewLang = null) => {
    e?.stopPropagation();
    const nextLang = targetPreviewLang || currentLanguage || template.language || 'python';
    setPreviewTemplate(template);
    setPreviewLang(nextLang);
    setPreviewCode(`// Preparing ${nextLang.toUpperCase()} preview...`);
    try {
      await ensureAllLanguageGenerators({ proMode: true });
    } catch {
      // Fall back safely if preview loader fails
    }
    const nextCode = generatePreviewCode(template.workspaceXml, nextLang);
    setPreviewCode(nextCode);
  };

  const handleSwitchPreviewLang = async (nextLang) => {
    if (!previewTemplate || nextLang === previewLang) return;
    setPreviewLang(nextLang);
    try {
      await ensureAllLanguageGenerators({ proMode: true });
    } catch {
      // Fall back safely
    }
    setPreviewCode(generatePreviewCode(previewTemplate.workspaceXml, nextLang));
  };

  const handleClosePreview = () => {
    setPreviewTemplate(null);
    setPreviewCode('');
  };

  const handleCopyCode = () => {
    if (!previewCode) return;
    navigator.clipboard?.writeText(previewCode);
    setCopied(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
  };

  const handleLoad = async (template) => {
    setIsLoading(true);
    try {
      await onSelectTemplate(template);
    } catch (err) {
      console.error('Error loading template:', err);
    } finally {
      setIsLoading(false);
      handleClosePreview();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="templates-hub-title"
      className="native-modal-dialog templates-hub-modal"
    >
      {/* Clean Unified Top Header */}
      <header className="tpl-header">
        <div className="tpl-header-brand">
          <TemplatesIcon size={19} className="hub-title-icon" />
          <h1 id="templates-hub-title">Templates</h1>
          <span className="tpl-header-count">
            {filteredTemplates.length}
            {filteredTemplates.length !== allTemplates.length ? ` / ${allTemplates.length}` : ''}
          </span>
        </div>

        <div className="hub-lang-tabs" role="group" aria-label="Filter by language">
          <button
            type="button"
            className={`hub-lang-tab ${selectedLanguage === 'all' ? 'active' : ''}`}
            onClick={() => setSelectedLanguage('all')}
          >
            <span>All</span>
            <span className="hub-count-pill">{allTemplates.length}</span>
          </button>
          <button
            type="button"
            className={`hub-lang-tab ${selectedLanguage === 'python' ? 'active' : ''}`}
            onClick={() => setSelectedLanguage('python')}
          >
            <LangBadgeIcon language="python" size={14} className="tab-icon python" />
            <span>Python</span>
          </button>
          <button
            type="button"
            className={`hub-lang-tab ${selectedLanguage === 'javascript' ? 'active' : ''}`}
            onClick={() => setSelectedLanguage('javascript')}
          >
            <LangBadgeIcon language="javascript" size={14} className="tab-icon javascript" />
            <span>JavaScript</span>
          </button>
          <button
            type="button"
            className={`hub-lang-tab ${selectedLanguage === 'java' ? 'active' : ''}`}
            onClick={() => setSelectedLanguage('java')}
          >
            <LangBadgeIcon language="java" size={14} className="tab-icon java" />
            <span>Java</span>
          </button>
        </div>

        <div className="tpl-header-actions">
          <div className="hub-view-toggle">
            <button
              type="button"
              className={`hub-view-btn ${viewMode === 'grid' ? 'active' : ''}`}
              onClick={() => setViewMode('grid')}
              title="Grid View"
              aria-label="Grid View"
              aria-pressed={viewMode === 'grid'}
            >
              <GridIcon size={15} />
            </button>
            <button
              type="button"
              className={`hub-view-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
              title="List View"
              aria-label="List View"
              aria-pressed={viewMode === 'list'}
            >
              <ListIcon size={15} />
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="hub-close-btn"
            aria-label="Close templates"
          >
            <CloseIcon size={16} />
          </button>
        </div>
      </header>

      {/* Single Compact Search & Filter Bar */}
      <div className="tpl-filter-strip">
        <div className="hub-search-box tpl-search-box">
          <SearchIcon size={15} className="hub-search-icon" />
          <input
            type="text"
            placeholder="Search templates..."
            aria-label="Search templates"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="hub-search-input"
            autoFocus
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="hub-search-clear"
              aria-label="Clear search"
            >
              <CloseIcon size={14} />
            </button>
          )}
        </div>

        <div className="tpl-filter-controls">
          <div className="tpl-segmented-group" role="group" aria-label="Filter by difficulty">
            {['All', 'Beginner', 'Intermediate', 'Advanced'].map((diff) => (
              <button
                key={diff}
                type="button"
                className={`tpl-seg-btn ${selectedDifficulty === diff ? 'active' : ''}`}
                onClick={() => setSelectedDifficulty(diff)}
              >
                {diff}
              </button>
            ))}
          </div>

          {allTags.length > 2 && (
            <label className="tpl-topic-select-wrap">
              <span className="sr-only">Topic filter</span>
              <select
                className="tpl-topic-select"
                value={selectedTag}
                onChange={(e) => setSelectedTag(e.target.value)}
                aria-label="Filter by topic"
              >
                {allTags.map((tag) => (
                  <option key={tag} value={tag}>
                    {tag === 'All' ? 'All Topics' : formatTopicLabel(tag)}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="hub-content-container">
        {filteredTemplates.length === 0 ? (
          <div className="hub-empty-state">
            <div className="empty-icon-wrap">
              <SearchIcon size={24} />
            </div>
            <h3>No matching templates</h3>
            <p>Try clearing your search term or switching language or difficulty filters.</p>
            <button
              type="button"
              className="hub-reset-filters-btn"
              onClick={() => {
                setSearchTerm('');
                setSelectedDifficulty('All');
                setSelectedTag('All');
                setSelectedLanguage('all');
              }}
            >
              Reset Filters
            </button>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="hub-grid-layout tpl-grid">
            {filteredTemplates.map((template) => {
              const diffStyle = getDifficultyColor(template.difficulty);
              const primaryTopic = template.tags?.[0] ? formatTopicLabel(template.tags[0]) : 'Project';
              const langSwitchNote =
                template.language !== currentLanguage
                  ? `Switch to ${formatLanguageName(template.language)} & Open`
                  : 'Open in Studio';

              return (
                <article key={template.id} className="tpl-card">
                  <header className="tpl-card-meta">
                    <span className="tpl-card-lang">
                      {renderLangIcon(template.language)}
                      <span>{formatLanguageName(template.language)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tpl-card-topic">{primaryTopic}</span>
                    </span>
                    <span className="tpl-card-time">
                      <ClockIcon size={12} />
                      {template.estimatedTime}
                    </span>
                  </header>

                  <h3 className="hub-card-title">{template.title}</h3>
                  <p className="hub-card-desc">{template.description}</p>

                  <footer className="tpl-card-footer">
                    <span
                      className="tpl-level-dot-label"
                      style={{ color: diffStyle.text }}
                    >
                      <span
                        className="tpl-level-dot"
                        style={{ backgroundColor: diffStyle.text }}
                        aria-hidden="true"
                      />
                      {template.difficulty}
                    </span>

                    <div className="tpl-card-actions">
                      <button
                        type="button"
                        className="tpl-btn-ghost"
                        onClick={(e) => handleOpenPreview(template, e)}
                        title="Preview generated code"
                      >
                        <CodeIcon size={14} />
                        <span>Code</span>
                      </button>
                      <button
                        type="button"
                        className="tpl-btn-primary"
                        onClick={() => handleLoad(template)}
                        disabled={isLoading}
                        title={langSwitchNote}
                      >
                        <HeroRunPlayIcon size={12} />
                        <span>
                          {template.language !== currentLanguage
                            ? `Open ${formatLanguageName(template.language)}`
                            : 'Use'}
                        </span>
                      </button>
                    </div>
                  </footer>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="hub-list-layout">
            {filteredTemplates.map((template) => {
              const diffStyle = getDifficultyColor(template.difficulty);
              const primaryTopic = template.tags?.[0] ? formatTopicLabel(template.tags[0]) : 'Project';
              return (
                <article key={template.id} className="hub-list-item tpl-list-row">
                  <div className="hub-list-info">
                    <div className="hub-list-title-row">
                      <span className="hub-list-lang-icon">{renderLangIcon(template.language)}</span>
                      <h4 className="hub-list-title">{template.title}</h4>
                      <span className="tpl-list-pill">{primaryTopic}</span>
                      <span className="tpl-level-dot-label" style={{ color: diffStyle.text }}>
                        <span className="tpl-level-dot" style={{ backgroundColor: diffStyle.text }} aria-hidden="true" />
                        {template.difficulty}
                      </span>
                      <span className="hub-time-badge">{template.estimatedTime}</span>
                    </div>
                    <p className="hub-list-desc">{template.description}</p>
                  </div>

                  <div className="hub-list-actions">
                    <button
                      type="button"
                      className="tpl-btn-ghost"
                      onClick={(e) => handleOpenPreview(template, e)}
                    >
                      <CodeIcon size={14} />
                      <span>Code</span>
                    </button>
                    <button
                      type="button"
                      className="tpl-btn-primary"
                      onClick={() => handleLoad(template)}
                      disabled={isLoading}
                    >
                      <HeroRunPlayIcon size={12} />
                      <span>Use</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Live Code Preview Drawer Overlay */}
      <AnimatePresence>
        {previewTemplate && (
          <motion.div
            className="hub-preview-drawer"
            initial={{ x: '100%' }}
            animate={{ x: '0%' }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 30 }}
          >
            <div className="preview-drawer-header">
              <div>
                <div className="preview-lang-pill">
                  {renderLangIcon(previewLang)}
                  <span>{formatLanguageName(previewLang).toUpperCase()}</span>
                </div>
                <h3>{previewTemplate.title}</h3>
                <p>{previewTemplate.description}</p>
              </div>
              <button
                type="button"
                onClick={handleClosePreview}
                className="preview-close-btn"
                aria-label="Close preview"
              >
                <CloseIcon size={15} />
              </button>
            </div>

            <div className="preview-code-container">
              <div className="preview-code-header">
                <div className="hub-view-toggle" role="tablist" aria-label="Preview target language">
                  {['python', 'javascript', 'java'].map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      role="tab"
                      aria-selected={previewLang === lang}
                      className={`hub-view-btn ${previewLang === lang ? 'active' : ''}`}
                      onClick={() => handleSwitchPreviewLang(lang)}
                    >
                      {lang === 'javascript' ? 'JS' : lang === 'java' ? 'Java' : 'Python'}
                    </button>
                  ))}
                </div>
                <button type="button" onClick={handleCopyCode} className="preview-copy-btn">
                  {copied ? (
                    <>
                      <CheckIcon size={14} /> Copied
                    </>
                  ) : (
                    <>
                      <CopyIcon size={14} /> Copy
                    </>
                  )}
                </button>
              </div>
              <pre className="preview-code-block">
                <code ref={previewCodeRef} />
              </pre>
            </div>

            <div className="preview-drawer-footer">
              <button type="button" onClick={handleClosePreview} className="preview-cancel-btn">
                Back
              </button>
              <button
                type="button"
                onClick={() => handleLoad({ ...previewTemplate, language: previewLang })}
                className="preview-load-btn"
                disabled={isLoading}
              >
                <HeroRunPlayIcon size={13} />
                Open in {formatLanguageName(previewLang)}
                <ArrowRightIcon size={14} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </dialog>
  );
}
