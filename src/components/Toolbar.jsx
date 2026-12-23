import React, { useCallback, useRef, useState } from 'react';
import Tooltip from './Tooltip';
import {
  AwardIcon,
  CodeIcon,
  DownloadIcon,
  FolderIcon,
  HeroRunPlayIcon,
  HidePanelIcon,
  HomeIcon,
  LangBadgeIcon,
  SearchIcon,
  SidebarToggleIcon,
  TemplatesIcon,
  TutorialsIcon,
} from './icons/StudioIcons';
import { CodeAsthramLogo, KarkyAcademyLogo } from './icons/BrandLogos';
import { FEATURE_FLAGS } from '../config';
import { useToolbarRoving } from '../utils/useToolbarRoving';
import './Toolbar.css';

const STUDIO_LANGUAGES = [
  { id: 'python', name: 'Python', short: 'Python' },
  { id: 'javascript', name: 'JavaScript', short: 'JS' },
  { id: 'java', name: 'Java', short: 'Java' },
];

export default function Toolbar({
  onRun,
  onStopExecution,
  isExecuting = false,
  saveStatus = 'saved',
  runtimeCapability = null,
  onToggleCollapse,
  isCollapsed,
  onToggleToolbox,
  isToolboxCollapsed = false,
  isChallengeActive = false,
  isTutorialActive = false,
  onGoHome,
  onToggleTutorials,
  onToggleGuidedTutorials,
  onToggleTemplates,
  onOpenLibrary,
  onOpenCommandPalette,
  currentLanguage = 'python',
  onLanguageChange,
}) {
  const heroToolbarRef = useRef(null);
  const langGroupRef = useRef(null);

  const [tooltip, setTooltip] = useState({
    visible: false,
    text: '',
    position: { top: 0, left: 0 },
  });

  useToolbarRoving(heroToolbarRef, 'button:not([disabled])', [isCollapsed]);
  useToolbarRoving(langGroupRef, 'button[role="radio"]:not([disabled])', [currentLanguage]);

  const showTooltipFor = useCallback((el, text) => {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setTooltip({
      visible: true,
      text,
      position: {
        top: rect.bottom + 10,
        left: rect.left + rect.width / 2,
      },
    });
  }, []);

  const hideTooltip = useCallback(() => {
    setTooltip((prev) => (prev.visible ? { ...prev, visible: false } : prev));
  }, []);

  const handleToggleCollapseClick = useCallback(() => {
    hideTooltip();
    onToggleCollapse?.();
  }, [hideTooltip, onToggleCollapse]);

  const codeBtnTip = isCollapsed ? 'Open Code & Console (Ctrl+B)' : 'Hide Code & Console (Ctrl+B)';
  const inGuidedLab = isChallengeActive || isTutorialActive;
  const visibleLanguages = isChallengeActive
    ? STUDIO_LANGUAGES.filter((l) => l.id !== 'java')
    : STUDIO_LANGUAGES;

  return (
    <>
      <header className="toolbar" aria-label="Studio workspace header">
        {/* Left Island: Home / Sidebar Toggle + Brand & Partner Logos */}
        <div className="toolbar-island toolbar-brand-island">
          {inGuidedLab ? (
            <button
              type="button"
              className="toolbar-home-btn"
              onClick={() => {
                hideTooltip();
                onGoHome?.();
              }}
              onMouseEnter={(e) => showTooltipFor(e.currentTarget, 'Return Home to Free Studio')}
              onMouseLeave={hideTooltip}
              aria-label="Go Home to Free Studio"
            >
              <HomeIcon size={15} />
              <span className="toolbar-home-label">Home</span>
            </button>
          ) : (
            typeof onToggleToolbox === 'function' && (
              <button
                type="button"
                className="toolbox-collapse-toggle"
                onClick={() => {
                  hideTooltip();
                  onToggleToolbox();
                }}
                onMouseEnter={(e) =>
                  showTooltipFor(
                    e.currentTarget,
                    isToolboxCollapsed ? 'Show Block Toolbox (Ctrl+\\)' : 'Hide Block Toolbox (Ctrl+\\)'
                  )
                }
                onMouseLeave={hideTooltip}
                aria-label={isToolboxCollapsed ? 'Expand Block Toolbox (Ctrl+\\)' : 'Collapse Block Toolbox (Ctrl+\\)'}
                aria-expanded={!isToolboxCollapsed}
                aria-pressed={!isToolboxCollapsed}
              >
                <SidebarToggleIcon size={16} />
              </button>
            )
          )}
          <a
            href="https://tarcin.in"
            target="_blank"
            rel="noopener noreferrer"
            className="toolbar-brand-link"
            onMouseEnter={(e) => showTooltipFor(e.currentTarget, 'Visit Tarcin Robotics (tarcin.in)')}
            onMouseLeave={hideTooltip}
            aria-label="CodeAsthram by Tarcin (opens in new tab)"
          >
            <CodeAsthramLogo />
          </a>
          <div className="toolbar-partner-badge">
            <span className="partner-divider" aria-hidden="true" />
            <a
              href="https://academy.karky.in/about.html"
              target="_blank"
              rel="noopener noreferrer"
              className="partner-chip-link"
              onMouseEnter={(e) => showTooltipFor(e.currentTarget, 'Visit Karky Academy')}
              onMouseLeave={hideTooltip}
              aria-label="Karky Academy About Page (opens in new tab)"
            >
              <KarkyAcademyLogo />
            </a>
          </div>
        </div>

        {/* Center Island: Language Pill Switcher */}
        <div
          ref={langGroupRef}
          className="toolbar-island toolbar-lang-island"
          role="radiogroup"
          aria-label="Target programming language"
        >
          {visibleLanguages.map((lang) => {
            const active = lang.id === currentLanguage;
            return (
              <button
                key={lang.id}
                type="button"
                role="radio"
                aria-checked={active}
                className={`lang-pill-btn lang-pill-${lang.id} ${active ? 'active' : ''}`}
                onClick={() => lang.id !== currentLanguage && onLanguageChange?.(lang.id)}
                title={`Switch studio to ${lang.name}`}
              >
                <LangBadgeIcon language={lang.id} size={17} />
                <span className="lang-pill-label-full">{lang.name}</span>
                <span className="lang-pill-label-short">{lang.short}</span>
              </button>
            );
          })}
          {!isChallengeActive && (
            <span
              className={`toolbar-autosave-pill ${saveStatus === 'saving' ? 'is-saving' : 'is-saved'}`}
              title={saveStatus === 'saving' ? 'Saving workspace locally...' : 'Workspace safely saved in browser'}
            >
              <span className="autosave-text-full">{saveStatus === 'saving' ? 'Saving…' : 'Saved'}</span>
              <span aria-hidden="true">{saveStatus === 'saving' ? ' …' : ' ✓'}</span>
            </span>
          )}
        </div>

        {/* Right Hero Island: Labeled Studio Learning & Run Pills */}
        <div
          ref={heroToolbarRef}
          className="toolbar-island toolbar-hero-island"
          role="toolbar"
          focusgroup="toolbar wrap"
          aria-label="Templates, tutorials, and execution"
          aria-controls="workspace-main"
        >
          <div className="capsule-button-group" role="group" aria-label="Learning and inspector">
            <button
              type="button"
              className="hero-pill-btn hero-pill-search"
              onClick={() => {
                hideTooltip();
                onOpenCommandPalette?.();
              }}
              onMouseEnter={(e) => showTooltipFor(e.currentTarget, 'Quick Search & Commands (Ctrl+K)')}
              onMouseLeave={hideTooltip}
              onFocus={(e) => showTooltipFor(e.currentTarget, 'Quick Search & Commands (Ctrl+K)')}
              onBlur={hideTooltip}
              aria-label="Open Studio Command Palette"
            >
              <SearchIcon size={16} />
            </button>

            <button
              type="button"
              className="hero-pill-btn hero-pill-templates"
              onClick={() => {
                hideTooltip();
                onToggleTemplates?.();
              }}
              onMouseEnter={(e) => showTooltipFor(e.currentTarget, 'Browse ready-made project templates')}
              onMouseLeave={hideTooltip}
              onFocus={(e) => showTooltipFor(e.currentTarget, 'Browse ready-made project templates')}
              onBlur={hideTooltip}
              aria-label="Browse Project Templates"
            >
              <TemplatesIcon size={17} />
              <span className="hero-pill-label">Templates</span>
            </button>

            {FEATURE_FLAGS.feature_tutorials && (
              <>
                <button
                  type="button"
                  className="hero-pill-btn hero-pill-playlab"
                  aria-pressed={isChallengeActive}
                  onClick={() => {
                    hideTooltip();
                    onToggleTutorials?.();
                  }}
                  onMouseEnter={(e) =>
                    showTooltipFor(
                      e.currentTarget,
                      isChallengeActive
                        ? 'Switch Play Lab Mission or Pack (Python / JS)'
                        : 'Play Lab Puzzles (Python & JavaScript)'
                    )
                  }
                  onMouseLeave={hideTooltip}
                  onFocus={(e) =>
                    showTooltipFor(
                      e.currentTarget,
                      isChallengeActive
                        ? 'Switch Play Lab Mission or Pack (Python / JS)'
                        : 'Play Lab Puzzles (Python & JavaScript)'
                    )
                  }
                  onBlur={hideTooltip}
                  aria-label={isChallengeActive ? 'Switch Play Lab Level' : 'Open Play Lab Missions (Python / JS)'}
                >
                  <AwardIcon size={16} />
                  <span className="hero-pill-label">Play Lab</span>
                </button>

                <button
                  type="button"
                  className="hero-pill-btn hero-pill-tutorials"
                  aria-pressed={isTutorialActive}
                  onClick={() => {
                    hideTooltip();
                    (onToggleGuidedTutorials || onToggleTutorials)?.();
                  }}
                  onMouseEnter={(e) => showTooltipFor(e.currentTarget, 'Step-by-Step Guided Tutorials')}
                  onMouseLeave={hideTooltip}
                  onFocus={(e) => showTooltipFor(e.currentTarget, 'Step-by-Step Guided Tutorials')}
                  onBlur={hideTooltip}
                  aria-label="Open Guided Tutorials"
                >
                  <TutorialsIcon size={17} />
                  <span className="hero-pill-label">Tutorials</span>
                </button>
              </>
            )}

            {typeof onOpenLibrary === 'function' && (
              <button
                type="button"
                className="hero-pill-btn hero-pill-library"
                onClick={() => {
                  hideTooltip();
                  onOpenLibrary();
                }}
                onMouseEnter={(e) => showTooltipFor(e.currentTarget, 'My Saved Projects, Snapshots & Share Links')}
                onMouseLeave={hideTooltip}
                onFocus={(e) => showTooltipFor(e.currentTarget, 'My Saved Projects, Snapshots & Share Links')}
                onBlur={hideTooltip}
                aria-label="Open My Library"
              >
                <FolderIcon size={16} />
                <span className="hero-pill-label">Library</span>
              </button>
            )}

            <button
              type="button"
              className="hero-pill-btn hero-pill-code"
              aria-pressed={!isCollapsed}
              onClick={handleToggleCollapseClick}
              onMouseEnter={(e) => showTooltipFor(e.currentTarget, codeBtnTip)}
              onMouseLeave={hideTooltip}
              onFocus={(e) => showTooltipFor(e.currentTarget, codeBtnTip)}
              onBlur={hideTooltip}
              aria-label="Toggle Code and Output Panel"
            >
              {isCollapsed ? <CodeIcon size={17} /> : <HidePanelIcon size={17} />}
              <span className="hero-pill-label">Code</span>
            </button>
          </div>

          <span className="capsule-divider" role="separator" aria-orientation="vertical" />

          {isExecuting ? (
            <button
              type="button"
              className="hero-run-cta is-stop"
              onClick={() => {
                hideTooltip();
                onStopExecution?.();
              }}
              onMouseEnter={(e) => showTooltipFor(e.currentTarget, 'Stop Running Program')}
              onMouseLeave={hideTooltip}
              aria-label="Stop Running Code"
            >
              <span className="stop-square-icon" aria-hidden="true" />
              <span>Stop</span>
            </button>
          ) : !isChallengeActive && runtimeCapability?.tier === 'local-ide' ? (
            <button
              type="button"
              className="hero-run-cta is-local-ide"
              onClick={() => {
                hideTooltip();
                onRun?.();
              }}
              onMouseEnter={(e) => showTooltipFor(e.currentTarget, runtimeCapability.reason)}
              onMouseLeave={hideTooltip}
              onFocus={(e) => showTooltipFor(e.currentTarget, runtimeCapability.reason)}
              onBlur={hideTooltip}
              aria-label="Download Project for Local IDE"
            >
              <DownloadIcon size={15} />
              <span>Local IDE</span>
            </button>
          ) : (
            <button
              type="button"
              className="hero-run-cta"
              onClick={() => {
                hideTooltip();
                onRun?.();
              }}
              onMouseEnter={(e) =>
                showTooltipFor(
                  e.currentTarget,
                  isChallengeActive
                    ? 'Check Mission Solution (Ctrl+Enter)'
                    : 'Run Workspace Code (Ctrl+Enter)'
                )
              }
              onMouseLeave={hideTooltip}
              onFocus={(e) =>
                showTooltipFor(
                  e.currentTarget,
                  isChallengeActive
                    ? 'Check Mission Solution (Ctrl+Enter)'
                    : 'Run Workspace Code (Ctrl+Enter)'
                )
              }
              onBlur={hideTooltip}
              aria-label={isChallengeActive ? 'Check Mission Solution' : 'Run Workspace Code'}
            >
              <HeroRunPlayIcon size={14} />
              <span>{isChallengeActive ? 'Check' : 'Run'}</span>
            </button>
          )}
        </div>
      </header>

      <Tooltip text={tooltip.text} visible={tooltip.visible} position={tooltip.position} />
    </>
  );
}
