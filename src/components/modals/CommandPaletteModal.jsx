import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useModalDialog } from '../../utils/useModalDialog';
import { buildCommandPaletteItems, filterCommandPaletteItems } from '../../utils/commandPaletteIndex';
import { listSavedProjects } from '../../utils/workspaceStorage';
import {
  SearchIcon,
  CloseIcon,
  SparklesIcon,
  RunIcon,
  TemplatesIcon,
  TutorialsIcon,
  FolderIcon,
  LangBadgeIcon,
  EnterKeyIcon,
  AwardIcon,
} from '../icons/StudioIcons';
import './CommandPaletteModal.css';

function renderItemBadge(item) {
  switch (item.category) {
    case 'Language':
      return <LangBadgeIcon language={item.language} size={16} />;
    case 'Template':
      return <TemplatesIcon size={16} />;
    case 'Tutorial':
      return <TutorialsIcon size={16} />;
    case 'Project':
      return <FolderIcon size={16} />;
    case 'Play Lab':
      return <AwardIcon size={16} />;
    case 'Action':
      return <RunIcon size={16} />;
    case 'Block':
    default:
      return <SparklesIcon size={16} />;
  }
}

export default function CommandPaletteModal({
  isOpen,
  onClose,
  currentLanguage = 'python',
  isChallengeActive = false,
  templates = [],
  tutorials = [],
  projects = [],
  onExecuteItem,
}) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);
  const dialogRef = useModalDialog({ isOpen, onClose, allowDismiss: true });

  const [lazyTemplates, setLazyTemplates] = useState(templates);
  const [lazyTutorials, setLazyTutorials] = useState(tutorials);
  const [lazyChallenges, setLazyChallenges] = useState([]);
  const [savedProjects, setSavedProjects] = useState(projects);

  useEffect(() => {
    let active = true;
    if (!isOpen) return undefined;
    if (projects.length === 0) {
      setSavedProjects(listSavedProjects());
    }
    if (lazyChallenges.length === 0) {
      import('../../games/packs/puzzlePacks').then((mod) => {
        if (!active) return;
        setLazyChallenges(mod.getAllChallenges?.() || []);
      }).catch(() => {});
    }
    if (lazyTemplates.length === 0) {
      import('../../templates').then((mod) => {
        if (!active) return;
        setLazyTemplates([
          ...(mod.PYTHON_TEMPLATES || []).map((t) => ({ ...t, language: 'python' })),
          ...(mod.JAVASCRIPT_TEMPLATES || []).map((t) => ({ ...t, language: 'javascript' })),
          ...(mod.JAVA_TEMPLATES || []).map((t) => ({ ...t, language: 'java' })),
        ]);
      }).catch(() => {});
    }
    if (lazyTutorials.length === 0) {
      import('../../tutorials').then((mod) => {
        if (!active) return;
        setLazyTutorials([
          ...(mod.PYTHON_TUTORIALS || []).map((t) => ({ ...t, language: 'python' })),
          ...(mod.JAVASCRIPT_TUTORIALS || []).map((t) => ({ ...t, language: 'javascript' })),
          ...(mod.JAVA_TUTORIALS || []).map((t) => ({ ...t, language: 'java' })),
        ]);
      }).catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [isOpen, lazyTemplates.length, lazyTutorials.length]);

  const allItems = useMemo(
    () =>
      buildCommandPaletteItems({
        currentLanguage,
        isChallengeActive,
        templates: templates.length > 0 ? templates : lazyTemplates,
        tutorials: tutorials.length > 0 ? tutorials : lazyTutorials,
        projects: projects.length > 0 ? projects : savedProjects,
        challenges: lazyChallenges,
      }),
    [currentLanguage, isChallengeActive, templates, lazyTemplates, tutorials, lazyTutorials, projects, savedProjects, lazyChallenges]
  );

  const results = useMemo(() => filterCommandPaletteItems(allItems, query), [allItems, query]);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActiveIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [isOpen]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!isOpen) return null;

  const handleSelect = (item) => {
    if (!item) return;
    onClose?.();
    onExecuteItem?.(item);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (results.length ? (prev + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (results.length ? (prev - 1 + results.length) % results.length : 0));
    } else if (e.key === 'Enter' && results[activeIndex]) {
      e.preventDefault();
      handleSelect(results[activeIndex]);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="command-palette-title"
      className="native-modal-dialog command-palette-dialog"
    >
      <div className="command-palette-header">
        <SearchIcon size={17} />
        <h1 id="command-palette-title" className="sr-only">
          Studio Command Palette
        </h1>
        <input
          ref={inputRef}
          type="search"
          className="command-palette-input"
          placeholder="Search blocks, templates, tutorials, or studio commands..."
          aria-label="Search commands, blocks, templates, and tutorials"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <kbd className="command-kbd">Esc</kbd>
        <button
          type="button"
          className="command-close-btn"
          onClick={onClose}
          aria-label="Close command palette"
        >
          <CloseIcon size={15} />
        </button>
      </div>

      <div className="command-palette-results" role="listbox" aria-label="Matching studio commands">
        {results.length === 0 ? (
          <div className="command-palette-empty">
            No matching blocks or commands for "{query}".
          </div>
        ) : (
          results.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              role="option"
              aria-selected={idx === activeIndex}
              className={`command-palette-item ${idx === activeIndex ? 'active' : ''}`}
              onMouseEnter={() => setActiveIndex(idx)}
              onClick={() => handleSelect(item)}
            >
              <span className="command-item-icon" aria-hidden="true">
                {renderItemBadge(item)}
              </span>
              <span className="command-item-copy">
                <span className="command-item-label">{item.label}</span>
                <span className="command-item-sub">{item.subtitle}</span>
              </span>
              <span className="command-item-cat">{item.category}</span>
            </button>
          ))
        )}
      </div>

      <div className="command-palette-footer">
        <span>
          <EnterKeyIcon size={13} /> Open / Insert
        </span>
        <span>↑↓ Navigate</span>
        <span>Ctrl+K Toggle</span>
      </div>
    </dialog>
  );
}
