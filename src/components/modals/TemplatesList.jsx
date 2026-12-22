import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { safeSetHtml } from '../../utils/sanitizeHtml';
import { getDifficultyColor, renderLangIcon } from '../../utils/uiHelpers';
import {
  CloseIcon,
  SearchIcon,
  ClockIcon,
  AwardIcon,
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
import { ensureLanguageModules } from '../../modules/lazyModuleLoader';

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
  } catch (err) {
    return `// ${language.toUpperCase()} Template Preview\n// Load this project to view all interactive blocks in the workspace.`;
  }
}

export default function TemplatesList({ onSelectTemplate, onClose, currentLanguage = 'python' }) {
  const [selectedLanguage, setSelectedLanguage] = useState(currentLanguage || 'all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState('All');
  const [selectedTag, setSelectedTag] = useState('All');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'
  const [previewTemplate, setPreviewTemplate] = useState(null);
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
    const lang = previewTemplate.language || 'python';
    const highlighted = highlightCode(previewCode, lang);
    safeSetHtml(previewCodeRef.current, highlighted, {
      elements: ['span'],
      attributes: ['class'],
    });
  }, [previewTemplate, previewCode, prismReady]);

  // Combine all templates with language tags
  const allTemplates = useMemo(() => {
    return [
      ...PYTHON_TEMPLATES.map(t => ({ ...t, language: 'python' })),
      ...JAVASCRIPT_TEMPLATES.map(t => ({ ...t, language: 'javascript' })),
      ...JAVA_TEMPLATES.map(t => ({ ...t, language: 'java' })),
    ];
  }, []);

  // Sync selected language when parent currentLanguage changes
  useEffect(() => {
    if (currentLanguage) {
      setSelectedLanguage(currentLanguage);
    }
  }, [currentLanguage]);

  // Extract all unique tags
  const allTags = useMemo(() => {
    const tagsSet = new Set();
    const baseList = selectedLanguage === 'all'
      ? allTemplates
      : allTemplates.filter(t => t.language === selectedLanguage);
    baseList.forEach(t => t.tags?.forEach(tag => tagsSet.add(tag)));
    return ['All', ...Array.from(tagsSet).sort()];
  }, [allTemplates, selectedLanguage]);

  // Filter templates
  const filteredTemplates = useMemo(() => {
    return allTemplates.filter(t => {
      const matchesLang = selectedLanguage === 'all' || t.language === selectedLanguage;
      const matchesSearch =
        t.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.tags?.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchesDifficulty = selectedDifficulty === 'All' || t.difficulty === selectedDifficulty;
      const matchesTag = selectedTag === 'All' || t.tags?.includes(selectedTag);

      return matchesLang && matchesSearch && matchesDifficulty && matchesTag;
    });
  }, [allTemplates, selectedLanguage, searchTerm, selectedDifficulty, selectedTag]);

  // Open Preview Drawer (lazy-loads language blocks/generators if needed)
  const handleOpenPreview = async (template, e) => {
    e?.stopPropagation();
    setPreviewTemplate(template);
    setPreviewCode(`// Preparing ${(template.language || 'python').toUpperCase()} preview...`);
    try {
      await ensureLanguageModules(template.language || 'python', { proMode: true });
    } catch {
      // Fall back safely if preview loader fails
    }
    const code = generatePreviewCode(template.workspaceXml, template.language);
    setPreviewCode(code);
  };

  // Close Preview Drawer
  const handleClosePreview = () => {
    setPreviewTemplate(null);
    setPreviewCode('');
  };

  // Copy Preview Code
  const handleCopyCode = () => {
    if (!previewCode) return;
    navigator.clipboard?.writeText(previewCode);
    setCopied(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
  };

  // Load Template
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
      {/* Header Section */}
      <div className="templates-hub-header">
        <div className="hub-title-group">
          <div className="hub-title-badge">
            <TemplatesIcon size={20} className="hub-title-icon" />
            <h1 id="templates-hub-title">Project Templates</h1>
          </div>
          <p className="hub-subtitle">
            Starter projects across Python, JavaScript, and Java.
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="hub-close-btn"
          aria-label="Close project templates"
        >
          <CloseIcon size={16} />
        </button>
      </div>

        {/* Navigation & Filter Bar */}
        <div className="hub-nav-bar">
          {/* Language Tabs */}
          <div className="hub-lang-tabs">
            <button
              className={`hub-lang-tab ${selectedLanguage === 'all' ? 'active' : ''}`}
              onClick={() => setSelectedLanguage('all')}
            >
              <TemplatesIcon size={15} className="tab-icon" />
              <span>All Projects</span>
              <span className="hub-count-pill">{allTemplates.length}</span>
            </button>
            <button
              className={`hub-lang-tab ${selectedLanguage === 'python' ? 'active' : ''}`}
              onClick={() => setSelectedLanguage('python')}
            >
              <LangBadgeIcon language="python" size={15} className="tab-icon python" />
              <span>Python</span>
              <span className="hub-count-pill">{PYTHON_TEMPLATES.length}</span>
            </button>
            <button
              className={`hub-lang-tab ${selectedLanguage === 'javascript' ? 'active' : ''}`}
              onClick={() => setSelectedLanguage('javascript')}
            >
              <LangBadgeIcon language="javascript" size={15} className="tab-icon javascript" />
              <span>JavaScript</span>
              <span className="hub-count-pill">{JAVASCRIPT_TEMPLATES.length}</span>
            </button>
            <button
              className={`hub-lang-tab ${selectedLanguage === 'java' ? 'active' : ''}`}
              onClick={() => setSelectedLanguage('java')}
            >
              <LangBadgeIcon language="java" size={15} className="tab-icon java" />
              <span>Java</span>
              <span className="hub-count-pill">{JAVA_TEMPLATES.length}</span>
            </button>
          </div>

          {/* Search & Layout Controls */}
          <div className="hub-search-controls">
            <div className="hub-search-box">
              <SearchIcon size={15} className="hub-search-icon" />
              <input
                type="text"
                placeholder="Search templates or tags..."
                aria-label="Search templates or tags"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="hub-search-input"
                autoFocus
              />
              {searchTerm && (
                <button onClick={() => setSearchTerm('')} className="hub-search-clear">
                  <CloseIcon size={14} />
                </button>
              )}
            </div>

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
          </div>
        </div>

        {/* Sub-Filters: Difficulty & Topic Tags */}
        <div className="hub-filter-chips-row">
          <div className="hub-chip-group">
            <span className="hub-filter-label">Difficulty:</span>
            {['All', 'Beginner', 'Intermediate', 'Advanced'].map((diff) => (
              <button
                key={diff}
                className={`hub-filter-chip ${selectedDifficulty === diff ? 'active' : ''}`}
                onClick={() => setSelectedDifficulty(diff)}
              >
                {diff}
              </button>
            ))}
          </div>

          {allTags.length > 2 && (
            <div className="hub-chip-group tags-scroll">
              <span className="hub-filter-label">Topic:</span>
              {allTags.slice(0, 10).map((tag) => (
                <button
                  key={tag}
                  className={`hub-filter-chip ${selectedTag === tag ? 'active' : ''}`}
                  onClick={() => setSelectedTag(tag)}
                >
                  {tag}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Main Content Area */}
        <div className="hub-content-container">
          {filteredTemplates.length === 0 ? (
            <div className="hub-empty-state">
              <div className="empty-icon-wrap">
                <SearchIcon size={24} />
              </div>
              <h3>No projects match your filters</h3>
              <p>Try adjusting your search query, language selection, or difficulty level.</p>
              <button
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
            <div className="hub-grid-layout">
              {filteredTemplates.map((template) => {
                const diffStyle = getDifficultyColor(template.difficulty);
                return (
                  <motion.div
                    key={template.id}
                    className="hub-project-card"
                    whileHover={{ y: -3, transition: { duration: 0.15 } }}
                  >
                    <div className="hub-card-top">
                      <div className="hub-card-badges">
                        <span
                          className="hub-diff-badge"
                          style={{
                            backgroundColor: diffStyle.bg,
                            borderColor: diffStyle.border,
                            color: diffStyle.text,
                          }}
                        >
                          <AwardIcon size={13} className="badge-inline-icon" />
                          {template.difficulty}
                        </span>
                        <span className="hub-time-badge">
                          <ClockIcon size={13} className="badge-inline-icon" />
                          {template.estimatedTime}
                        </span>
                        <span className="hub-lang-tag">
                          {renderLangIcon(template.language)}
                          <span>{template.language}</span>
                        </span>
                      </div>
                      <h3 className="hub-card-title">{template.title}</h3>
                      <p className="hub-card-desc">{template.description}</p>
                    </div>

                    <div className="hub-card-bottom">
                      <div className="hub-card-tags">
                        {template.tags?.slice(0, 3).map((tag) => (
                          <span key={tag} className="hub-tag-pill">
                            #{tag}
                          </span>
                        ))}
                      </div>

                      <div className="hub-card-actions">
                        <button
                          className="hub-preview-btn"
                          onClick={(e) => handleOpenPreview(template, e)}
                          title="Preview generated code"
                        >
                          <CodeIcon size={14} />
                          Preview
                        </button>
                        <button
                          className="hub-load-btn"
                          onClick={() => handleLoad(template)}
                          disabled={isLoading}
                          title={template.language !== currentLanguage ? `Loads template and switches workspace to ${template.language.toUpperCase()}` : 'Loads template into workspace'}
                        >
                          <HeroRunPlayIcon size={13} />
                          {template.language !== currentLanguage ? `Load (${template.language.toUpperCase()})` : 'Load Template'}
                        </button>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          ) : (
            <div className="hub-list-layout">
              {filteredTemplates.map((template) => {
                const diffStyle = getDifficultyColor(template.difficulty);
                return (
                  <div key={template.id} className="hub-list-item">
                    <div className="hub-list-info">
                      <div className="hub-list-title-row">
                        <span className="hub-list-lang-icon">{renderLangIcon(template.language)}</span>
                        <h4 className="hub-list-title">{template.title}</h4>
                        <span
                          className="hub-diff-badge"
                          style={{
                            backgroundColor: diffStyle.bg,
                            borderColor: diffStyle.border,
                            color: diffStyle.text,
                          }}
                        >
                          {template.difficulty}
                        </span>
                        <span className="hub-time-badge">{template.estimatedTime}</span>
                      </div>
                      <p className="hub-list-desc">{template.description}</p>
                      <div className="hub-card-tags">
                        {template.tags?.map((tag) => (
                          <span key={tag} className="hub-tag-pill">
                            #{tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="hub-list-actions">
                      <button
                        className="hub-preview-btn"
                        onClick={(e) => handleOpenPreview(template, e)}
                      >
                        <CodeIcon size={14} />
                        Preview
                      </button>
                      <button
                        className="hub-load-btn"
                        onClick={() => handleLoad(template)}
                        disabled={isLoading}
                        title={template.language !== currentLanguage ? `Loads template and switches workspace to ${template.language.toUpperCase()}` : 'Loads template into workspace'}
                      >
                        <HeroRunPlayIcon size={13} />
                        {template.language !== currentLanguage ? `Load (${template.language.toUpperCase()})` : 'Load'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer Stats */}
        <div className="hub-footer">
          <span className="hub-footer-count">
            Showing <strong>{filteredTemplates.length}</strong> of{' '}
            <strong>{allTemplates.length}</strong> project templates
          </span>
          <button onClick={onClose} className="hub-footer-close">
            <CloseIcon size={14} />
            Close
          </button>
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
                    {renderLangIcon(previewTemplate.language)}
                    <span>{previewTemplate.language.toUpperCase()} PROJECT</span>
                  </div>
                  <h3>{previewTemplate.title}</h3>
                  <p>{previewTemplate.description}</p>
                </div>
                <button onClick={handleClosePreview} className="preview-close-btn" aria-label="Close preview">
                  <CloseIcon size={15} />
                </button>
              </div>

              <div className="preview-code-container">
                <div className="preview-code-header">
                  <span className="preview-code-tab">
                    <CodeIcon size={15} /> Generated Source Code
                  </span>
                  <button onClick={handleCopyCode} className="preview-copy-btn">
                    {copied ? (
                      <>
                        <CheckIcon size={14} /> Copied
                      </>
                    ) : (
                      <>
                        <CopyIcon size={14} /> Copy Code
                      </>
                    )}
                  </button>
                </div>
                <pre className="preview-code-block">
                  <code ref={previewCodeRef} />
                </pre>
              </div>

              <div className="preview-drawer-footer">
                <button onClick={handleClosePreview} className="preview-cancel-btn">
                  Cancel
                </button>
                <button
                  onClick={() => handleLoad(previewTemplate)}
                  className="preview-load-btn"
                  disabled={isLoading}
                >
                  <HeroRunPlayIcon size={13} />
                  {previewTemplate.language !== currentLanguage ? `Switch to ${previewTemplate.language.toUpperCase()} & Load` : 'Load into Workspace'}
                  <ArrowRightIcon size={14} />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
    </dialog>
  );
}
